"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Loader2, Wallet } from "lucide-react";
import { Hash } from "./Hash";
import { SourceLink } from "./SourceLink";
import { useQorex } from "./QorexProvider";
import { VerdictStamp } from "./VerdictStamp";
import { explorerTx, formatQor } from "@/lib/format";
import { INSTALL_URL, payFee, registerKeyTx, signText } from "@/lib/qorex";
import { walletError } from "@/lib/verdict-logic";
import { cn } from "@/lib/utils";

interface Draft {
  draftId: string;
  text: string;
  feeUqor: string;
  feeTo: string;
  memo: string;
  verdict: "VALID" | "INVALID";
  signer: { qor: string; evm: string };
}
interface Done {
  evmTxHash: string;
  feeTxHash: string | null;
  onchainId: string | null;
  blockNumber: number | null;
  verdict: "VALID" | "INVALID";
}
type Phase = "start" | "drafting" | "review" | "signing" | "signed" | "paying" | "relaying" | "done";
interface Problem {
  title: string;
  detail: string;
  slug: string;
}


type StepState = "done" | "active" | "todo";

function Step({ n, title, state, children }: { n: 1 | 2 | 3 | 4; title: string; state: StepState; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[28px_1fr] gap-3 py-4" aria-current={state === "active" ? "step" : undefined}>
      <span className={cn("mt-0.5 flex size-6 items-center justify-center rounded-full border font-mono text-[12px]", state === "done" && "border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]", state === "active" && "border-foreground", state === "todo" && "border-hairline-strong text-muted-foreground")}>
        {state === "done" ? <Check className="size-3.5" strokeWidth={2.5} aria-label="done" /> : n}
      </span>
      <div className={cn("min-w-0", state === "todo" && "text-muted-foreground")}>
        <p className="text-[15px] font-medium">{title}</p>
        {children}
      </div>
    </li>
  );
}

async function post<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; problem: Problem }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok) return { ok: true, data: json as T };
    return { ok: false, problem: { slug: String(json.type ?? "").split("/").pop() ?? "error", title: String(json.title ?? "Something went wrong"), detail: String(json.detail ?? "Try again in a moment.") } };
  } catch {
    return { ok: false, problem: { slug: "network", title: "Could not reach Qorescope", detail: "Check your connection and try again." } };
  }
}

/**
 * Publish a verdict: connect QoreX, sign the exact text, pay the fee in a hybrid transaction, and the contract verifies
 * the post-quantum signature on chain. Each step names what happens and what it costs; nothing is charged before the
 * signature has been checked against the key registered on chain.
 */
export function VerdictComposer({ rollupId, batch, receiptValid }: { rollupId: string; batch: number; receiptValid: boolean }) {
  const q = useQorex();
  const [phase, setPhase] = useState<Phase>("start");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [feeTx, setFeeTx] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [registering, setRegistering] = useState(false);

  const reset = () => {
    setPhase("start");
    setDraft(null);
    setFeeTx(null);
    setDone(null);
    setProblem(null);
  };

  async function prepare() {
    setProblem(null);
    const address = q.address ?? (await q.connect());
    if (!address) return;
    setPhase("drafting");
    const r = await post<Draft>("/api/v1/verdicts/draft", { rollupId, batch, address });
    if (!r.ok) {
      setProblem(r.problem);
      setPhase("start");
      return;
    }
    setDraft(r.data);
    setPhase("review");
  }

  /** For an account with no post-quantum key yet: one small QoreX transaction registers it, then the draft is retried. */
  async function registerKey() {
    if (!q.address) return;
    setRegistering(true);
    try {
      await registerKeyTx(q.address);
      // The chain needs a block or two before the key is readable.
      for (let i = 0; i < 8; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        const k = await fetch(`https://api-testnet.qore.host/qorechain/pqc/v1/account/${q.address}`).then((r) => r.json()).catch(() => null);
        if (k?.account) break;
      }
      setProblem(null);
      await prepare();
    } catch (e) {
      setProblem({ slug: "wallet", title: walletError(e).kind === "rejected" ? "You declined in QoreX" : "The key could not be registered", detail: walletError(e).message });
    } finally {
      setRegistering(false);
    }
  }

  async function sign() {
    if (!draft || !q.address) return;
    setProblem(null);
    setPhase("signing");
    try {
      const signature = await signText(q.address, draft.text);
      const r = await post<{ status: string }>(`/api/v1/verdicts/${draft.draftId}/signature`, { signature });
      if (!r.ok) {
        setProblem(r.problem);
        setPhase(r.problem.slug === "draft-expired" ? "start" : "review");
        return;
      }
      setPhase("signed");
    } catch (e) {
      setProblem({ slug: "wallet", title: walletError(e).kind === "rejected" ? "You declined in QoreX" : "QoreX could not sign", detail: walletError(e).message });
      setPhase("review");
    }
  }

  async function relay(hash: string) {
    if (!draft) return;
    setPhase("relaying");
    const r = await post<{ evmTxHash: string; feeTxHash: string | null; onchainId: string | null; blockNumber: number | null; verdict: "VALID" | "INVALID" }>(`/api/v1/verdicts/${draft.draftId}/fee`, { txHash: hash });
    if (!r.ok) {
      setProblem(r.problem);
      // A refusal or expiry is final; anything else keeps the payment and lets the same call be repeated.
      setPhase(["refused", "draft-expired", "fee-reused", "fee-wrong-amount", "fee-memo-mismatch", "fee-wrong-payment", "fee-failed", "fee-too-old"].includes(r.problem.slug) ? "start" : "signed");
      return;
    }
    setDone({ evmTxHash: r.data.evmTxHash, feeTxHash: r.data.feeTxHash, onchainId: r.data.onchainId, blockNumber: r.data.blockNumber, verdict: r.data.verdict });
    setPhase("done");
  }

  async function pay() {
    if (!draft || !q.address) return;
    setProblem(null);
    if (feeTx) return relay(feeTx); // already paid: do not charge twice
    setPhase("paying");
    try {
      const res = await payFee({ from: q.address, to: draft.feeTo, uqor: draft.feeUqor, memo: draft.memo });
      setFeeTx(res.txHash);
      if (res.shield === "downgraded") setProblem({ slug: "downgraded", title: "QoreX sent this without the post-quantum layer", detail: "The payment went through, but the wallet reported that it was not hybrid-signed. Please report this." });
      await relay(res.txHash);
    } catch (e) {
      setProblem({ slug: "wallet", title: walletError(e).kind === "rejected" ? "You declined in QoreX" : "The payment could not be sent", detail: walletError(e).message });
      setPhase("signed");
    }
  }

  const connected = q.status === "connected" && q.address;
  const fee = draft ? formatQor(draft.feeUqor) : "0.25";
  const stepState = (n: 1 | 2 | 3 | 4): StepState => {
    const at = phase === "done" ? 4 : ["signed", "paying", "relaying"].includes(phase) ? 3 : ["review", "signing", "drafting"].includes(phase) ? 2 : connected ? 2 : 1;
    if (phase === "done") return "done";
    if (n < at) return "done";
    return n === at ? "active" : "todo";
  };

  const btn = "mt-2.5 inline-flex h-11 items-center justify-center gap-2 rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90 disabled:opacity-60";

  return (
    <section aria-labelledby="publish-h" className="mt-6 rounded-[10px] border border-hairline bg-surface p-5">
      <h2 id="publish-h" className="text-[17px] font-medium">
        Publish a signed verdict
      </h2>
      <p className="mt-1 max-w-[62ch] text-[13.5px] leading-6 text-muted-foreground">
        Say {receiptValid ? "VALID" : "INVALID"} about this batch, signed with your post-quantum key in QoreX. The Attestations contract checks your signature on chain with <span className="font-mono text-[12.5px]">pqcVerify</span> before it records anything. It costs {fee} QOR, which pays the gas.
      </p>

      {problem && (
        <div role="alert" className="mt-4 border-l-2 border-[var(--risk)] pl-3">
          <p className="text-[14.5px] font-medium text-[var(--risk)]">{problem.title}</p>
          <p className="mt-1 text-[13.5px] leading-6">{problem.detail}</p>
          {problem.slug === "key-not-registered" && connected && (
            <button type="button" onClick={() => void registerKey()} disabled={registering} className="mt-3 inline-flex h-11 items-center gap-2 rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90 disabled:opacity-60">
              {registering ? <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Registering your key…</> : "Register my key with one small QoreX transaction"}
            </button>
          )}
        </div>
      )}

      <ol className="mt-3 divide-y divide-hairline border-y border-hairline">
        <Step n={1} title="Connect QoreX" state={stepState(1)}>
          {connected ? (
            <p className="mt-1 text-[13.5px]">
              Connected as <Hash value={q.address!} head={12} tail={6} />
            </p>
          ) : (
            <>
              <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">Connecting only shares your public address. QoreX must be set to the testnet.</p>
              {q.error && q.error.kind !== "rejected" && <p className="mt-1.5 text-[13px] leading-5 text-[var(--risk)]">{q.error.message}</p>}
              {q.error?.kind === "rejected" && <p className="mt-1.5 text-[13px] text-muted-foreground">{q.error.message}</p>}
              {q.hasWallet ? (
                <button type="button" className={btn} onClick={() => void q.connect()} disabled={q.status === "connecting"}>
                  <Wallet className="size-4" strokeWidth={1.75} aria-hidden /> {q.status === "connecting" ? "Check QoreX…" : "Connect QoreX"}
                </button>
              ) : (
                <a className={btn} href={INSTALL_URL} target="_blank" rel="noreferrer noopener">
                  Get QoreX for Chrome
                </a>
              )}
            </>
          )}
        </Step>

        <Step n={2} title="Review and sign" state={stepState(2)}>
          {phase === "review" || phase === "signing" ? (
            <>
              <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">You are signing exactly this text. The contract rebuilds it byte for byte.</p>
              <pre aria-label="Verdict text to sign" className="mt-2 overflow-x-auto border-l-2 border-hairline-strong pl-3 font-mono text-[12px] leading-5" tabIndex={0}>{draft?.text}</pre>
              <button type="button" className={btn} onClick={() => void sign()} disabled={phase === "signing"}>
                {phase === "signing" ? <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Waiting for QoreX…</> : "Sign in QoreX"}
              </button>
            </>
          ) : stepState(2) === "done" ? (
            <p className="mt-1 text-[13.5px] text-muted-foreground">Signed. The signature verified against your key registered on chain.</p>
          ) : (
            <>
              <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">Qorescope re-checks the receipt live, checks that your key can be accepted, and prepares the text. Nothing is charged yet.</p>
              <button type="button" className={btn} onClick={() => void prepare()} disabled={phase === "drafting" || q.status === "connecting"}>
                {phase === "drafting" ? <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Preparing…</> : "Prepare my verdict"}
              </button>
            </>
          )}
        </Step>

        <Step n={3} title={`Pay ${fee} QOR`} state={stepState(3)}>
          {phase === "signed" || phase === "paying" || phase === "relaying" ? (
            <>
              <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">A hybrid-signed transaction to the publisher that covers the gas. {feeTx ? "Your payment is recorded; publishing again will not charge you twice." : ""}</p>
              <button type="button" className={btn} onClick={() => void pay()} disabled={phase !== "signed"}>
                {phase === "paying" ? <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Waiting for QoreX…</> : phase === "relaying" ? <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Publishing on chain…</> : feeTx ? "Publish again" : `Pay ${fee} QOR in QoreX`}
              </button>
            </>
          ) : (
            <p className="mt-1 text-[13.5px] text-muted-foreground">After you sign.</p>
          )}
        </Step>

        <Step n={4} title="Published on chain" state={stepState(4)}>
          {done ? (
            <div className="mt-3 grid gap-3">
              <VerdictStamp valid={done.verdict === "VALID"} passed={6} total={6} className="w-fit" />
              <dl className="grid gap-2 text-[13px]">
                <div>
                  <dt className="text-muted-foreground">Verdict contract call (EVM)</dt>
                  <dd className="flex flex-wrap items-center gap-3">
                    <Hash value={done.evmTxHash} head={14} tail={8} />
                    <SourceLink href={explorerTx(done.evmTxHash)} label="explorer" />
                  </dd>
                </div>
                {done.feeTxHash && (
                  <div>
                    <dt className="text-muted-foreground">Your hybrid-signed payment</dt>
                    <dd className="flex flex-wrap items-center gap-3">
                      <Hash value={done.feeTxHash} head={14} tail={8} />
                      <SourceLink href={explorerTx(done.feeTxHash)} label="explorer" />
                    </dd>
                  </div>
                )}
                {done.blockNumber !== null && <p className="text-muted-foreground">Recorded in EVM block {done.blockNumber}.</p>}
              </dl>
              <div className="flex flex-wrap gap-2">
                <Link href="/verdicts" className="inline-flex h-10 items-center rounded-[3px] bg-foreground px-4 text-[14px] font-medium text-background hover:opacity-90">
                  See it in the feed
                </Link>
                <button type="button" onClick={reset} className="inline-flex h-10 items-center rounded-[3px] border border-hairline-strong px-4 text-[14px] hover:bg-muted">
                  Publish another
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-[13.5px] text-muted-foreground">Appears in the public verdict feed with both transaction links.</p>
          )}
        </Step>
      </ol>
      {problem && ["refused", "draft-expired"].includes(problem.slug) && (
        <button type="button" onClick={reset} className="mt-3 inline-flex h-10 items-center rounded-[8px] border border-hairline-strong px-4 text-[14px] hover:bg-muted">
          Start again
        </button>
      )}
      <p className="mt-3 text-[12px] leading-5 text-muted-foreground">
        What a verdict is: your signed claim that this receipt checked {receiptValid ? "out" : "out as not valid"}. The contract proves the claim came from your key, not that the claim is true; the receipt hash lets anyone re-verify it.
      </p>
    </section>
  );
}

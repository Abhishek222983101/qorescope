const ITEMS = [
  ["RDK", "settlement receipts and fraud proofs"],
  ["QoreChain SDK", "hybrid secp256k1 + ML-DSA-87 transactions"],
  ["EVM precompiles", "pqcVerify · pqcKeyStatus"],
  ["qorechain-pqc", "ML-DSA-87 and SHAKE-256"],
  ["QoreSign", "message and sign-in verification"],
  ["QoreSeal", "sealed reports to operators"],
  ["QoreX", "wallet signing"],
  ["MCP", "ask an AI which rollups are safe"],
  ["QoreScan", "crypto inventory (CBOM)"],
  ["create-qorechain-dapp", "contract scaffold"],
  ["L2BEAT", "Stages and the risk rosette, credited"],
];

/** The kits and methods this is built on, as a static wrapped list: nothing scrolls on its own, and every item stays readable. */
export function SourceMarquee() {
  return (
    <section aria-label="QoreChain kits and methods Qorescope is built on" className="border-t border-hairline">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 border-x border-hairline px-5 py-5 md:flex-row md:items-start md:gap-6 md:px-10">
        <p className="shrink-0 pt-1.5 text-[13px] text-muted-foreground">Built on</p>
        <ul className="flex flex-wrap gap-2">
          {ITEMS.map(([who, what], i) => (
            <li key={what} className={`items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1.5 text-[13px] ${i < 6 ? "inline-flex" : "hidden md:inline-flex"}`}>
              <span className="font-medium">{who}</span>
              <span className="text-muted-foreground">{what}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

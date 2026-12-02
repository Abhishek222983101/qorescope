---
doc: design-system
status: filled
last_updated: 2026-12-02
---

# Design system: Qorescope

Skills in order:
1. `frontend-design` (direction; §0 is already decided)
2. `charles-design-laws`
3. build
4. `charles-unslop` (audit)
5. `charles-ux-animation` (motion)
6. `charles-polish`
7. `npx impeccable detect <url>` clean
8. screenshot with `node tools/shoot.mjs`

**The landing is NOT redesigned.** It is the NiryatIQ landing (github.com/Abhishek222983101/niryatiq, local clone at `$NIRYATIQ_DIR`) with its **content** rewritten for Qorescope (§5).
- **Never edit inside** `components/ui/*` or `components/landing/pipeline-hero.tsx` (21st.dev / Magic UI originals). Change them only through props.
- **App pages are new**, built simply on the same tokens (§6).

## 0. Direction
| | |
|---|---|
| Subject | the safety of QoreChain rollups: batches, anchors, settlement receipts, fraud challenges |
| Audience | depositors choosing a rollup; rollup teams proving theirs; judges and researchers checking claims |
| Primary job | "Can I trust this rollup with my QOR, and can I check that myself?" |
| World | audit reports, notary stamps, L2BEAT rosettes, block explorers, hex strings, ledger paper |
| Character | calm, forensic, editorial; quiet chrome, exact numbers |
| Signature moment 1 | **Verify**: six checks tick in, then a VALID stamp lands; "Change one digit" turns it into NOT VALID with the changed nibble highlighted |
| Signature moment 2 | **Rosette**: a six-petal L2BEAT-style flower per rollup, coloured by petal, with stage in the centre |

## 1. Anti-slop rules (hard rules; breaking one needs a DECISIONS entry)
Source: murphmaxxing "20 UI tricks" + "9 moves from Claude slop" (checked 2 Dec 2026) + unslop/impeccable audits.
1. No purple-by-default, no gradients (backgrounds or text), no glows or coloured shadows, no blobs or orbs.
2. One neutral background tinted toward the product's world. One accent on less than 5% of the screen (primary button, selection, one key number).
3. Depth = a surface one step lighter + a hairline border at 6–10% opacity.
4. No emoji in UI. One line-icon set (lucide, 1.6 stroke, 18 px). Icons only where they explain.
5. No pill badge above the headline, no stat banner of made-up numbers, no unsourced reviews, user counts or stars. **Every number on the landing is live from `/api/v1/stats`, or is marked "as of <date>".**
6. Copy says what it does, for whom. Banned words: seamless, unlock, supercharge, revolutionize, all-in-one, AI-powered, "!".
7. Left-align; don't centre everything. Product or one real visual on the right.
8. One filled primary button per screen, at most 1 quiet secondary; 44–48 px tall.
9. Sentence case. No tiny ALL-CAPS labels.
10. Fonts are fixed (§2). Headings weight 400–500; hierarchy comes from size. **Never accent one word in a headline** (no italic word, no coloured word). Instrument Serif is used only in its normal style.
11. 4-pt spacing: 4, 8, 12, 16, 24, 32, 48, 64, 96. Landing sections 80–128 px apart.
12. Radius by size: 4–6 for tags · 8–10 for buttons and inputs · 12–16 for cards; nested radius = outer − padding.
13. Numbered markers only for real sequences. Every number sits next to what it measures, with a source.
14. No icon tile on every card. Each card says one specific thing.
15. Nothing moves on its own except the hero's existing pulse animation. One easing curve `cubic-bezier(0.22, 1, 0.36, 1)`; 120–180 ms for hover and press; 300–500 ms for enter; respect `prefers-reduced-motion`.
16. Put the richness in the two signature moments. Keep nav, buttons and text quiet.
17. **9-moves additions:**
   - no cream + orange;
   - no fake dashboard in the hero (the pipeline hero shows real data flow, which is fine);
   - one detail only Qorescope could have: the hex nibble that flips in the tamper demo and the rosette;
   - a real nav with one clear primary button.

## 2. Tokens (copy `globals.css` from NiryatIQ unchanged, then add these)
Colour tokens (as in NiryatIQ):
- **Light:** `--bg #fafafa`, `--surface #fff`, `--ink #09090b`, `--ink-muted #5f6068`, `--hairline rgb(9 9 11/.07)`, `--hairline-strong rgb(9 9 11/.13)`, `--brand #09090b`, `--good #0f7b4b`, `--warn #92560a`, `--risk #c2261b`, `--stamp #1f47b8`, `--signal #1d3cff`.
- **Dark:** `--bg #0b0b0c`, `--surface #121214`, `--ink #ededef`, `--good #3fd08f`, `--warn #f0b44a`, `--risk #f4766a`, `--stamp #9bb2f4`, `--signal #7d93ff`.

Add these (both themes; aliases only, no new hues):
```css
--petal-green: var(--good);  --petal-yellow: var(--warn);  --petal-red: var(--risk);
--petal-none: var(--hairline-strong);
--accent: var(--signal);      /* links-in-tables hover, selection, focus ring, one key number */
--verdict-valid: var(--good); --verdict-invalid: var(--risk); --stamp-ink: var(--stamp);
```

**Fonts** (from NiryatIQ `app/layout.tsx`):
- Allo variable, local `fonts/AlloVariable.woff2`: body and UI.
- Instrument Serif 400, normal style: display headings and the VALID stamp.
- IBM Plex Mono 400/500/600: hashes, numbers, addresses, tables' numeric columns with `tabular-nums`.

**Theme:** light and dark via next-themes. The default is `system`. Every screen is screenshotted in both.

## 3. Screens (app group)
| Screen | Layout | Key components |
|---|---|---|
| `/rollups` Board | KPI strip (4 live numbers with sources) → filter chips (All · Optimistic · zk · Stage 1+ · Has incidents) + search → table | `KpiStrip`, `RollupTable` (sticky header; columns: Rollup + mini rosette 20 px, Stage, Grade, TVS, Batches, Anchored, Last batch, Incidents, Withdrawals paid); row = link; mobile (< 768 px) = stacked cards |
| `/rollups/[id]` | header (name, status, Stage badge, Grade, Rosette 160 px, TVS, creator) → "Funds can be lost if…" (2–4 sentences from red/yellow petals) → Risk analysis (6 `PetalPanel`s, 2 × 3 grid) → Stage checklist → Liveness (bar chart, batches per day, 30 days; dataviz skill) → Track record + incidents → Batches table (Verify button per row) → Badge snippet → (stretch) Report privately | `Rosette`, `StageBadge`, `GradePill`, `PetalPanel`, `StageChecklist`, `LivenessChart`, `IncidentList`, `BatchTable`, `BadgeSnippet` |
| `/verify` | 2 columns at ≥ 1024 px: left = picker (rollup combobox, batch select defaulting to the newest anchored batch; tab "Paste a receipt"); right = `ReceiptCard` | `ReceiptChecks` (6 rows: check name, one-line plain meaning, ✓/✕, ticking in 120 ms apart), `VerdictStamp` (VALID / NOT VALID), `TamperToggle` ("Change one digit of the state root", hex diff with the changed nibble boxed in `--risk`), Download JSON, then `VerdictComposer` (4-step stepper: Connect QoreX → Sign → Pay 0.25 QOR → Published, each with a tx link) |
| `/verdicts` | feed | `VerdictFeed` rows: rollup · batch · stamp · signer (short, copy) · age · EVM tx · fee tx |
| `/watchers` | leaderboard + incident timeline | `WatcherBoard` (address or public label + source link, caught, rollups covered, fastest catch), `IncidentList` |
| `/watchlist` | signed-in list + "changed since your last visit" banner | reuses `RollupTable` |
| `/method`, `/developers` (site group) | `PageHero` + long-form sections | `TrustBeam` (rollup → anchor → QoreChain → verdict contract) on `/method`; code blocks on `/developers` |

**AppShell** (copy NiryatIQ `components/app/AppShell.tsx`; replace only `GROUPS` and `TITLES`):
- **Explore:** Rollups (`LayoutGrid`), Watchers (`Radar`), Verdicts (`Stamp`).
- **Check:** Verify (`ShieldCheck`).
- **You:** Watchlist (`Star`).
- **Reference:** Method (`BookOpen`), Developers (`Code2`).

The top bar adds a `ConnectQorex` button (quiet secondary; it shows a short address when connected).

## 4. Components (new, `src/components/scope/`)
- **`Rosette`:** an SVG of 6 wedges (60° each, 2 px gaps).
  - Order clockwise from the top: sv, da, exit, seq, prop, pq. Fill = petal token; the centre shows the stage digit ("R" = under review).
  - Sizes 20 / 48 / 160. `role="img"` with `aria-label` "State validation green, …".
  - Tooltip per wedge at 48+ px.
- **`StageBadge`:** text "Stage 1" with a hairline border, radius 6; it never relies on colour alone.
- **`GradePill`:** A–E in Plex Mono; colour by band (A–B good, C warn, D–E risk), always with the letter.
- **`PetalPanel`:** title + level word + icon (✓ green, ! yellow, ✕ red, – none), the reason sentence, a collapsible inputs list (value + EvidenceTag + source link).
- **`EvidenceTag`:** a tiny bordered tag with VERIFIED / CHAIN / DERIVED / HEURISTIC; tooltip = METHOD §5 meaning.
- **`SourceLink`:** opens the REST URL or explorer tx in a new tab; `aria-label` includes "source".
- **`Hash`:** shortened `0x1234…abcd` in Plex Mono, with a copy button and the full value in a tooltip.

## 5. Landing: NiryatIQ → Qorescope, section by section (content only; structure unchanged)
Copy: `src/app/(site)/*`, `components/landing/*`, `components/site/*`, `components/ui/*`, `app/layout.tsx`, `app/globals.css`, `app/not-found.tsx`, `app/error.tsx`, the fonts folder, `components.json`, eslint/tsconfig/next config.

Do **not** copy:
- `app/(app)/*` or `app/api/*`;
- `components/{app/ShipmentList,ask,docs,pack,start}`;
- `data/`;
- the NiryatIQ `lib/` domain code.

The AppShell file is copied and then edited per §3.

| # | NiryatIQ section | Qorescope content |
|---|---|---|
| 1 | `SiteHeader` LINKS | How it works `/#how` · Rollups `/rollups` · Verify `/verify` · Method `/method` · Developers `/developers`; right side: GitHub icon link, ThemeToggle, primary "Open the board". `Mark.tsx` → a new reticle glyph (circle + 4 ticks) + "Qorescope" in Allo 500 |
| 2 | `LandingHero` → `RevopsPipelineHero` props | **headline:** "Every QoreChain rollup, rated on what it actually does." · **subtitle:** "On paper the rollups are identical. On chain they are not. Qorescope reads every batch, anchor, challenge and withdrawal, re-checks each post-quantum settlement receipt, and gives every rollup a stage you can verify yourself." · cta "Open the board" → `/rollups` · secondary "Verify a receipt" → `/verify?rollup=bergwacht-1&batch=5` · connectLabel "Re-check" · syncLabel "Publish" · `showPartnerStrip={false}` |
| 2a | SOURCES (ids fixed by the hero layout) | `salesforce` → **Rollups** · "every rollup on testnet" · RDK · icon `Layers` · `intercom` → **Batches** · "state roots, every 10 min" · icon `Boxes` · `segment` → **ML-DSA-87 anchors** · "Dilithium-5 signed" · icon `Fingerprint` · `mailchimp` → **Challenges** · "fraud proven, bonds slashed" · icon `ShieldAlert` · `snowflake` → **Withdrawals** · "paid on chain" · icon `ArrowDownToLine` |
| 2b | DESTS | `slack` → **Stage and rosette** · "six risks, one badge" · `linkedin` → **Settlement receipt** · "6 of 6 checks" · `hubspot` → **Signed verdict** · "checked by pqcVerify on chain" · `salesforce-dest` → **Your AI** · "MCP: which rollups are safe?" |
| 2c | PRESETS (3) | "Is bergwacht-1 safe?" · "Verify wicketgate-pay batch 1" · "Who catches fraud?". **Contacts = real values read from Neon in P3** (stage, receipt result, last batch age, top watchers with counts) and frozen into the file with an "as of" comment. Never invent them. `dot()` tones: ok / risk / code / money → ok / risk / hash / count |
| 3 | `SourceMarquee` ITEMS | the kits we actually use: RDK · SDK · EVM precompiles · PQC · QoreSign · QoreSeal · QoreX · MCP · QoreScan · create-qorechain-dapp |
| 3b | (new, uses `ui/number-ticker`) `KpiStrip` under the marquee | live from `/api/v1/stats`: rollups tracked · batches indexed · receipts verified · bad batches caught; each with "source" link and "as of" |
| 4 | `HowItWorks` STEPS (4) | 1 **Read the chain**: every 10 minutes we read every rollup's batches, anchors, challenges and withdrawals. 2 **Re-check the cryptography**: each anchored batch's receipt is rebuilt and its ML-DSA-87 signature checked against chain state. 3 **Rate the behaviour**: six risks, each green, yellow or red with its source, roll up into a stage. 4 **Sign the verdict**: anyone can publish a post-quantum signed verdict, checked on chain by `pqcVerify`. `HubDiagram` arrays: INPUTS = Rollups, Batches, Anchors, Challenges · OUTPUTS = Stage, Rosette, Receipt, Verdict · CANDIDATES = three real rollup ids · RULES = the 5 petal names after sv · LINES = 4 log lines in the existing format (for example "bergwacht-1 · batch 5 · receipt 6/6") |
| 5 | `HowTo` | title "Check it in 60 seconds. No wallet." · steps: (1) **Open the board**: "26 rollups ranked by stage" → `/rollups`; (2) **Verify a receipt**: "six checks tick, then press Change one digit: NOT VALID" → `/verify?rollup=bergwacht-1&batch=5`; (3) **See a signed verdict**: "open any verdict and its transaction on the explorer" → `/verdicts` |
| 6 | (new section using `ink-orbit-features`) | title "Six checks on every receipt." (**no** `*italic*` markup) · the 6 items = the RDK checks with one-line meanings |
| 7 | EXPLORE cards (3) | How we rate → `/method` (`Scale`) · Who catches fraud → `/watchers` (`Radar`) · API, badge and MCP → `/developers` (`Code2`) |
| 8 | "Try it" `PackPreview` ×2 → new `RollupPreview` ×2 (same frame and styling as PackPreview) | title "Same configuration. Different behaviour." · two real rollups chosen from data in P3: the highest-stage rollup vs one with the most red petals, each with mini rosette, stage, 3 facts with sources, "Open" link |
| 9 | `Faq` | Is this an audit? (no, heuristic) · Where does the data come from? · Why are there so many frauds on testnet? (drills; watchers caught them) · Can I verify without trusting you? (`pnpm verify`, receipts re-read from chain) · What does post-quantum mean here? |
| 10 | `FinalCta` | "See which rollups you can trust." · button "Open the board" |
| 11 | `LandingFooter` | halftone wordmark "QORESCOPE"; columns: Product (Board, Verify, Verdicts, Watchers) · Trust (Method, Limits, Threat model, Proof on GitHub) · Build (API, Badge, MCP, GitHub) · QoreChain (Docs, Explorer, build.qorechain.io); credit line "UI shell adapted from our NiryatIQ prototype; components from 21st.dev and Magic UI (MIT)." |

**Leftover check (must return nothing in `apps/web/src`):** `rg -i "niryat|₹|rupee|export(er| pack)|tariff|ramesh|priya|icegate|dgft|shipment|hs code|rodtep"`. Code `export` keywords are fine; use `rg -i "exporter|export pack"` for the prose check.

Remove pages `/product`, `/pricing`, `/trust`. Delete deps unused after the copy (`json-logic-js`, `minisearch`, `unpdf`; check `dotted-map`). Keep all `ui/*` even if unused (cheap).

## 6. 21st.dev components (CLI `21st`, 2 free retrievals per account per day)
The agent runs `21st search "<q>" --limit 5`, picks one, and asks the owner to rotate login (`21st logout && 21st login`) when the quota ends.

Wanted, in priority order:
1. a stepper for VerdictComposer;
2. a vertical timeline for incidents;
3. a stamp / verified-seal animation (adapt to the `--stamp` token);
4. a command palette for rollup search;
5. an empty state;
6. a data-table skin.

Restyle every pull to our tokens; never ship the stock look. If none fits, build from shadcn + Base UI.

## 7. Motion
- Receipt checks tick in 120 ms apart (opacity + 4 px y). The stamp lands with scale 1.06 → 1 and rotate −2°, 240 ms.
- Tamper diff: the changed nibble background fades in 180 ms.
- The rosette wedges draw clockwise once on first view (400 ms total). With reduced motion, everything is instant.

## 8. Accessibility
- WCAG AA contrast in both themes. Colour is never the only signal (icons and words on every petal, grade and verdict).
- Keyboard: table rows are links; Verify works fully by keyboard; focus ring 2 px `--accent`.
- axe: 0 serious or critical issues on every route (Playwright).
- Target size ≥ 44 px on touch; layout holds at 390 px width.

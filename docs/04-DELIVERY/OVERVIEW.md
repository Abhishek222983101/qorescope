# Qorescope in plain words (for Abhishek)

**What it is:** a website that tells you which QoreChain rollups are safe to put money into, and lets anyone check that claim for themselves.

**Why it matters:** QoreChain made launching a rollup easy, and 26 already exist. On paper they all look the same. In real life, some cheat and get caught, some stop working, and some never prove their settlements. Nobody else shows this.

**What a visitor does:**
1. **Board:** a ranked table of every rollup, each with a "Stage" (like L2BEAT) and a six-petal flower: green means safe, red means a risk.
2. **Rollup page:** in plain words, "your money can be lost if…", with every fact linked to where it came from on the chain.
3. **Verify:** one click rebuilds the rollup's quantum-safe receipt and checks it six ways. A "change one digit" button shows that a fake fails.
4. **Publish:** you sign a verdict with your QoreX wallet (quantum-safe signature). The chain itself checks the signature before storing it.

**How it stays fast and safe with many users:** a robot reads the chain every 10 minutes and saves everything in our database. Visitors read our database, not the chain. Live checks are limited per person.

**What runs where:**

| Part | Where it runs |
|---|---|
| Website | Vercel |
| Database | Neon |
| Rate limits | Upstash Redis |
| Robot (indexer) | GitHub Actions |
| Contract | QoreChain testnet |

All free tiers. Chain gas comes from the 100 QOR you sent.

**What you'll be asked to do:**
- Click Accept once (Upstash terms).
- Create the project page.
- Approve two QoreX popups.
- Approve the video.

That's all.

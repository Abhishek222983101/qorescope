# Security

Qorescope is a testnet project. It holds a small testnet balance in one publisher account and stores no personal data beyond a QoreChain address you choose to sign in with.

## Report a problem
Open a GitHub issue for anything that is not exploitable. For something that is (a way to drain the publisher, forge a verdict, or read another person's watchlist), open a private security advisory on this repository instead of a public issue.

## What is in and out of scope
In scope: the web app and API at https://qorescope.vercel.app, the `Attestations` contract at `0xb3ea3b02cbb193076805b7ba590eaa32ee7f4798`, the relayer and the sign-in flow. Out of scope: QoreChain itself, QoreX, the RDK, physical or social attacks.

## How we handle secrets
Keys and tokens are never committed. The publisher mnemonic is a Vercel sensitive environment variable and a local file with mode 0600; CI fails the build if a secret name appears in the client bundle. See `docs/THREAT_MODEL.md` for the full list of threats, mitigations and what remains.

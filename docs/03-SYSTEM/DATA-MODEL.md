---
doc: data-model
status: filled
last_updated: 2026-12-02
---

# DATA-MODEL: Neon Postgres (project `qorescope`), Drizzle ORM

**Rules**
- **Money and heights are `numeric(40,0)` and `bigint`, never float.** Amounts are always in **uqor**.
- **Hex is lowercase without `0x`** in DB columns (`state_root`, hashes). Addresses are stored as given (`qor1…` bech32, lowercase; `0x` EVM lowercase).
- **Every chain-derived table has `raw jsonb`** (the exact REST object), plus `indexed_at timestamptz default now()`.
- **Upserts are idempotent** (`on conflict do update`). The indexer can rerun any range.
- **Migrations:** `pnpm --filter @qorescope/db generate`, then `migrate` (uses `DATABASE_URL_UNPOOLED`). Never edit an applied migration.
- **Schema file:** `packages/db/src/schema.ts`. Queries go in `packages/db/src/queries/*.ts`.

## 1. Chain mirror
### `rollups`
| column | type | notes |
|---|---|---|
| id | text PK | `rollup_id` |
| layer_id | text not null | |
| creator | text not null | qor1 |
| profile | text | |
| settlement_mode | text not null | optimistic / zk / … |
| proof_system | text | |
| execution_vm | text | |
| vm_type | text | |
| sequencing | text | |
| da_backend | text | |
| privacy | text default '' | |
| status | text not null | active / paused / stopped |
| has_verification_key | boolean | |
| challenge_window_sec | integer | |
| challenge_bond | numeric(40,0) | |
| stake_amount | numeric(40,0) | |
| escrow_balance | numeric(40,0) | |
| deposit_pool | numeric(40,0) | TVS |
| members | jsonb default '[]' | |
| created_height | bigint | |
| created_at | timestamptz | block time of created_height (resolved once) |
| last_batch_index | integer | denormalised for the board |
| last_batch_time | timestamptz | |
| batch_count | integer default 0 | |
| raw | jsonb | |
| indexed_at | timestamptz | |

### `batches`
PK (`rollup_id`, `batch_index`). Columns:
- `state_root`, `prev_state_root`, `data_hash`, `withdrawals_root` (text);
- `tx_count` int;
- `proof_type`, `status` (pending / finalized / rejected);
- `submitted_height` bigint, `finalized_height` bigint, `submitted_time` timestamptz;
- `inbox_start`, `inbox_end` bigint;
- `withdrawals_bound` bool, `withdrawals_root_reduced` bool;
- `submitter` text (from tx search, nullable), `submit_tx_hash` text;
- `anchored` bool (null = unknown), `anchor_layer_height` bigint;
- `raw`, `indexed_at`.

Index: (`rollup_id`, `submitted_time` desc).

### `anchors`
PK (`layer_id`, `layer_height`). Columns:
- `rollup_id`, `state_root`, `validator_set_hash`;
- `main_chain_height` bigint, `anchored_at` timestamptz;
- `algorithm` text, `tx_count` int, `signature_len` int;
- `raw`.

### `submissions` (event log of every successful `MsgSubmitBatch`; added P1)
PK (`tx_hash`, `msg_index`). Columns: `rollup_id`, `batch_index`, `sequencer`, `sender` (tx signer or authz grantee), `height`, `time`, `tx_count`, `anchor_signed` bool, `indexed_at`. Rejected batches are replaced in `batches`, so this log is the history; it gives `batches.submitter`, `batches.anchored`, catch times and submitter counts. Index: (`rollup_id`, `batch_index`, `height` desc).

### `incidents` (from the `rdk_fraud_upheld` event of each successful `MsgChallengeBatch`)
- PK `tx_hash`, plus `msg_index` int.
- `rollup_id`, `batch_index` int, `challenger` text.
- `height` bigint, `time` timestamptz.
- `outcome` text (`upheld` / `dismissed` / `unknown`).
- `slashed_uqor`, `reward_uqor` numeric.
- `bad_batch_time` timestamptz, `seconds_to_catch` int (time − bad batch submit time).
- `challenger_kind` text: `independent`; `operator` when challenger = submitter; `drill` when the same tx also submitted that batch (self-challenge via authz).
- `raw`.

Index: (`rollup_id`, `time` desc), (`challenger`).

### `withdrawals` (successful `MsgExecuteWithdrawal`)
PK (`tx_hash`, `msg_index`). Columns: `rollup_id`, `batch_index`, `recipient`, `amount_uqor`, `height`, `time`, `raw`.

### `deposits` (`MsgDepositToRollup`)
PK (`tx_hash`, `msg_index`). Columns: `rollup_id`, `depositor`, `amount_uqor`, `height`, `time`, `raw`.

### `watchers` (materialised by the indexer from `incidents`)
- `address` PK, `label` text null, `attribution_url` text null.
- `challenges_won` int, `rollups_covered` int.
- `fastest_catch_sec` int, `median_catch_sec` int.
- `first_seen`, `last_seen` timestamptz.

Labels are only set from public sources (DECISIONS D-13).

### `posted_data` (archive; the chain prunes after about 10 days)
PK (`rollup_id`, `height`, `idx`). Columns: `poster` text, `payload` bytea, `data_hash` text, `size` int, `source` text (`posted_data` / `inbox`), `indexed_at`.

Size cap: skip payloads over 131,072 bytes. Expected volume: small (testnet).

## 2. Our computed data
### `ratings` (history; one row per change)
- PK `id` bigserial; `rollup_id` FK.
- `computed_at` timestamptz, `method_version` text (`m1`).
- `stage` text (`review` / `0` / `1` / `2`), `score` smallint, `grade` char(1) null.
- `petals` jsonb (`{sv:{level,reason,inputs,sources},…}`), `track` jsonb, `missing_for_next` jsonb.
- `inputs_hash` text (SHA-256 of the input JSON; a new row only if changed).

View `current_ratings` = latest row per rollup. Index: (`rollup_id`, `computed_at` desc).

### `receipts`
- PK (`rollup_id`, `batch_index`).
- `receipt` jsonb, `receipt_hash` text (SHAKE-256/32 hex).
- `valid` bool, `mode` text, `checks` jsonb (6 booleans), `error` text null (for example "no anchor commits batch N").
- `rdk_version` text, `checked_at` timestamptz.

### `verdicts`
| column | type | notes |
|---|---|---|
| id | uuid PK | draft id |
| rollup_id, batch_index | | |
| verdict | text | `VALID` / `INVALID` |
| receipt_hash | text | |
| signer_qor | text | |
| signer_evm | text | lowercase 0x |
| nonce | bigint | read from contract `nonces(signer)` at draft time |
| issued_at, expires_at | bigint (unix) | |
| text | text | exact CANON §5 text |
| signature | text | hex ML-DSA-87 (4,627 bytes → 9,254 hex) |
| pubkey | text | hex, as registered on chain |
| sig_verified_at | timestamptz | |
| fee_tx_hash | text **unique** | hybrid QoreX tx |
| fee_confirmed_at | timestamptz | |
| evm_tx_hash | text unique | |
| onchain_id | text | bytes32 hex |
| block_number | bigint | |
| status | text | draft / signed / paid / published / refused / expired |
| refusal | text | enum name |
| source | text | `user` / `agent` |
| created_at | timestamptz | |

Index: (`status`, `created_at` desc), (`rollup_id`, `batch_index`).

## 3. Users and sessions
- **`users`:** `address` PK (qor1), `evm` text, `first_seen`, `last_seen`, `pqc_registered` bool.
- **`auth_nonces`:** `nonce` PK (16 random bytes base64url), `address`, `issued_at`, `expires_at`, `used_at` null. It is deleted when used, and a nightly job removes expired rows.
- **`watchlist`:** PK (`address`, `rollup_id`), `created_at`, `last_seen_rating_id` bigint (for the "changed since your last visit" banner).
- **`disclosures`** (stretch): `id` uuid, `rollup_id`, `recipient` qor1, `envelope_text` text (≤ 32 KB), `sender` qor1 null, `created_at`.

## 4. Operations
- **`indexer_runs`:** `id` bigserial, `started_at`, `finished_at`, `status`, `stats` jsonb (`{rollups, batches, anchors, incidents, withdrawals, deposits, posted, requests, http429}`), `error` text.
- **`cursors`:** `key` text PK (for example `tx:MsgChallengeBatch`, `posted:<rollup>`), `height` bigint, `updated_at`.

## 5. Read paths (queries the UI needs, each one function in `queries/`)
| Query | Used by | Shape |
|---|---|---|
| `boardRows()` | `/rollups`, landing preview, MCP `list_rollups` | rollups ⨝ current_ratings ⨝ counts (incidents, withdrawals, anchored share) |
| `rollupDetail(id)` | `/rollups/[id]` | rollup + rating + track + latest receipt + watchers on it |
| `batchesPage(id, cursor, 50)` | batch table | keyset by `batch_index desc` |
| `incidentsFeed(limit, rollup?)` | `/watchers`, rollup page | |
| `watcherBoard()` | `/watchers` | |
| `verdictFeed(cursor, rollup?)` | `/verdicts` | `status='published'` |
| `stats()` | landing ticker | counts: rollups, batches, anchored %, withdrawals, upheld challenges, verdicts |
| `ratingHistory(id)` | rollup page sparkline | |
| `health()` | `/api/health` | last `indexer_runs` |

## 6. Retention and size
Everything is kept (small testnet). `posted_data` is the largest table: an estimated < 200 MB, within the Neon free 0.5 GB. If it gets near 400 MB, keep only rollups with replay enabled.

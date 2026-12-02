CREATE TABLE "anchors" (
	"layer_id" text NOT NULL,
	"layer_height" bigint NOT NULL,
	"rollup_id" text,
	"state_root" text,
	"validator_set_hash" text,
	"main_chain_height" bigint,
	"anchored_at" timestamp with time zone,
	"algorithm" text,
	"tx_count" integer,
	"signature_len" integer,
	"raw" jsonb,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "anchors_layer_id_layer_height_pk" PRIMARY KEY("layer_id","layer_height")
);
--> statement-breakpoint
CREATE TABLE "auth_nonces" (
	"nonce" text PRIMARY KEY NOT NULL,
	"address" text,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "batches" (
	"rollup_id" text NOT NULL,
	"batch_index" integer NOT NULL,
	"state_root" text,
	"prev_state_root" text,
	"data_hash" text,
	"withdrawals_root" text,
	"tx_count" integer,
	"proof_type" text,
	"status" text NOT NULL,
	"submitted_height" bigint,
	"finalized_height" bigint,
	"submitted_time" timestamp with time zone,
	"inbox_start" bigint,
	"inbox_end" bigint,
	"withdrawals_bound" boolean,
	"withdrawals_root_reduced" boolean,
	"submitter" text,
	"submit_tx_hash" text,
	"anchored" boolean,
	"anchor_layer_height" bigint,
	"raw" jsonb,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batches_rollup_id_batch_index_pk" PRIMARY KEY("rollup_id","batch_index")
);
--> statement-breakpoint
CREATE TABLE "cursors" (
	"key" text PRIMARY KEY NOT NULL,
	"height" bigint NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deposits" (
	"tx_hash" text NOT NULL,
	"msg_index" integer DEFAULT 0 NOT NULL,
	"rollup_id" text NOT NULL,
	"depositor" text,
	"amount_uqor" numeric(40, 0),
	"height" bigint NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"raw" jsonb,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deposits_tx_hash_msg_index_pk" PRIMARY KEY("tx_hash","msg_index")
);
--> statement-breakpoint
CREATE TABLE "disclosures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rollup_id" text NOT NULL,
	"recipient" text NOT NULL,
	"envelope_text" text NOT NULL,
	"sender" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "incidents" (
	"tx_hash" text NOT NULL,
	"msg_index" integer DEFAULT 0 NOT NULL,
	"rollup_id" text NOT NULL,
	"batch_index" integer,
	"challenger" text NOT NULL,
	"height" bigint NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"outcome" text DEFAULT 'unknown' NOT NULL,
	"slashed_uqor" numeric(40, 0),
	"reward_uqor" numeric(40, 0),
	"bad_batch_time" timestamp with time zone,
	"seconds_to_catch" integer,
	"challenger_kind" text DEFAULT 'independent' NOT NULL,
	"raw" jsonb,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "incidents_tx_hash_msg_index_pk" PRIMARY KEY("tx_hash","msg_index")
);
--> statement-breakpoint
CREATE TABLE "indexer_runs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text DEFAULT 'running' NOT NULL,
	"stats" jsonb,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "posted_data" (
	"rollup_id" text NOT NULL,
	"height" bigint NOT NULL,
	"idx" integer DEFAULT 0 NOT NULL,
	"poster" text,
	"payload" "bytea",
	"data_hash" text,
	"size" integer,
	"source" text DEFAULT 'posted_data' NOT NULL,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posted_data_rollup_id_height_idx_pk" PRIMARY KEY("rollup_id","height","idx")
);
--> statement-breakpoint
CREATE TABLE "ratings" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"rollup_id" text NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"method_version" text NOT NULL,
	"stage" text NOT NULL,
	"score" smallint NOT NULL,
	"grade" char(1),
	"petals" jsonb NOT NULL,
	"track" jsonb NOT NULL,
	"missing_for_next" jsonb NOT NULL,
	"inputs_hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "receipts" (
	"rollup_id" text NOT NULL,
	"batch_index" integer NOT NULL,
	"receipt" jsonb,
	"receipt_hash" text,
	"valid" boolean NOT NULL,
	"mode" text,
	"checks" jsonb,
	"error" text,
	"rdk_version" text,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "receipts_rollup_id_batch_index_pk" PRIMARY KEY("rollup_id","batch_index")
);
--> statement-breakpoint
CREATE TABLE "rollups" (
	"id" text PRIMARY KEY NOT NULL,
	"layer_id" text NOT NULL,
	"creator" text NOT NULL,
	"profile" text,
	"settlement_mode" text NOT NULL,
	"proof_system" text,
	"execution_vm" text,
	"vm_type" text,
	"sequencing" text,
	"da_backend" text,
	"privacy" text DEFAULT '' NOT NULL,
	"status" text NOT NULL,
	"has_verification_key" boolean,
	"challenge_window_sec" integer,
	"challenge_bond" numeric(40, 0),
	"stake_amount" numeric(40, 0),
	"escrow_balance" numeric(40, 0),
	"deposit_pool" numeric(40, 0),
	"members" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_height" bigint,
	"created_at" timestamp with time zone,
	"last_batch_index" integer,
	"last_batch_time" timestamp with time zone,
	"batch_count" integer DEFAULT 0 NOT NULL,
	"raw" jsonb,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"address" text PRIMARY KEY NOT NULL,
	"evm" text,
	"first_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"pqc_registered" boolean
);
--> statement-breakpoint
CREATE TABLE "verdicts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rollup_id" text NOT NULL,
	"batch_index" integer NOT NULL,
	"verdict" text NOT NULL,
	"receipt_hash" text NOT NULL,
	"signer_qor" text NOT NULL,
	"signer_evm" text NOT NULL,
	"nonce" bigint NOT NULL,
	"issued_at" bigint NOT NULL,
	"expires_at" bigint NOT NULL,
	"text" text NOT NULL,
	"signature" text,
	"pubkey" text,
	"sig_verified_at" timestamp with time zone,
	"fee_tx_hash" text,
	"fee_confirmed_at" timestamp with time zone,
	"evm_tx_hash" text,
	"onchain_id" text,
	"block_number" bigint,
	"status" text DEFAULT 'draft' NOT NULL,
	"refusal" text,
	"source" text DEFAULT 'user' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchers" (
	"address" text PRIMARY KEY NOT NULL,
	"label" text,
	"attribution_url" text,
	"challenges_won" integer DEFAULT 0 NOT NULL,
	"rollups_covered" integer DEFAULT 0 NOT NULL,
	"fastest_catch_sec" integer,
	"median_catch_sec" integer,
	"first_seen" timestamp with time zone,
	"last_seen" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "watchlist" (
	"address" text NOT NULL,
	"rollup_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_rating_id" bigint,
	CONSTRAINT "watchlist_address_rollup_id_pk" PRIMARY KEY("address","rollup_id")
);
--> statement-breakpoint
CREATE TABLE "withdrawals" (
	"tx_hash" text NOT NULL,
	"msg_index" integer DEFAULT 0 NOT NULL,
	"rollup_id" text NOT NULL,
	"batch_index" integer,
	"recipient" text,
	"amount_uqor" numeric(40, 0),
	"height" bigint NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"raw" jsonb,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "withdrawals_tx_hash_msg_index_pk" PRIMARY KEY("tx_hash","msg_index")
);
--> statement-breakpoint
CREATE INDEX "batches_rollup_time_idx" ON "batches" USING btree ("rollup_id","submitted_time" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "deposits_rollup_idx" ON "deposits" USING btree ("rollup_id","time" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "incidents_rollup_time_idx" ON "incidents" USING btree ("rollup_id","time" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "incidents_challenger_idx" ON "incidents" USING btree ("challenger");--> statement-breakpoint
CREATE INDEX "ratings_rollup_time_idx" ON "ratings" USING btree ("rollup_id","computed_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "verdicts_fee_tx_uq" ON "verdicts" USING btree ("fee_tx_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "verdicts_evm_tx_uq" ON "verdicts" USING btree ("evm_tx_hash");--> statement-breakpoint
CREATE INDEX "verdicts_status_idx" ON "verdicts" USING btree ("status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "verdicts_batch_idx" ON "verdicts" USING btree ("rollup_id","batch_index");--> statement-breakpoint
CREATE INDEX "withdrawals_rollup_idx" ON "withdrawals" USING btree ("rollup_id","time" DESC NULLS LAST);
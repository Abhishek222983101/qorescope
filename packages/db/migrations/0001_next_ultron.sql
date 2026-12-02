CREATE TABLE "submissions" (
	"tx_hash" text NOT NULL,
	"msg_index" integer DEFAULT 0 NOT NULL,
	"rollup_id" text NOT NULL,
	"batch_index" integer NOT NULL,
	"sequencer" text NOT NULL,
	"sender" text NOT NULL,
	"height" bigint NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"tx_count" integer,
	"anchor_signed" boolean DEFAULT false NOT NULL,
	"indexed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submissions_tx_hash_msg_index_pk" PRIMARY KEY("tx_hash","msg_index")
);
--> statement-breakpoint
CREATE INDEX "submissions_rollup_batch_idx" ON "submissions" USING btree ("rollup_id","batch_index","height" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "submissions_rollup_time_idx" ON "submissions" USING btree ("rollup_id","time" DESC NULLS LAST);
CREATE TABLE "replays" (
	"rollup_id" text NOT NULL,
	"batch_index" integer NOT NULL,
	"status" text NOT NULL,
	"entries" integer,
	"computed_state_root" text,
	"computed_withdrawals_root" text,
	"reason" text,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "replays_rollup_id_batch_index_pk" PRIMARY KEY("rollup_id","batch_index")
);

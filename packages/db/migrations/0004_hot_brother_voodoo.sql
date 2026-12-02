CREATE TABLE "alert_log" (
	"chat_id" bigint NOT NULL,
	"event_key" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "alert_log_chat_id_event_key_pk" PRIMARY KEY("chat_id","event_key")
);
--> statement-breakpoint
CREATE TABLE "telegram_codes" (
	"code" text PRIMARY KEY NOT NULL,
	"address" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "telegram_links" (
	"chat_id" bigint PRIMARY KEY NOT NULL,
	"address" text NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "telegram_links_address_uq" ON "telegram_links" USING btree ("address");
ALTER TABLE "rollups" ADD COLUMN "creator_pqc_registered" boolean;--> statement-breakpoint
ALTER TABLE "rollups" ADD COLUMN "creator_pqc_proven" boolean;--> statement-breakpoint
ALTER TABLE "rollups" ADD COLUMN "creator_kem" boolean;--> statement-breakpoint
ALTER TABLE "rollups" ADD COLUMN "creator_checked_at" timestamp with time zone;
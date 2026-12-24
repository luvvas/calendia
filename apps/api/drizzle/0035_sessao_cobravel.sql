ALTER TABLE "appointment" ADD COLUMN "billable" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "appointment" SET "billable" = true WHERE "status" = 'completed';

ALTER TABLE "clinical_access_log" ADD COLUMN "requester" text;--> statement-breakpoint
ALTER TABLE "clinical_access_log" ADD COLUMN "requested_on" date;--> statement-breakpoint
ALTER TABLE "clinical_access_log" ADD COLUMN "period_from" date;--> statement-breakpoint
ALTER TABLE "clinical_access_log" ADD COLUMN "period_to" date;
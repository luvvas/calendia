ALTER TABLE "appointment" ADD COLUMN "series_id" text;--> statement-breakpoint
CREATE INDEX "idx_appointment_series" ON "appointment" USING btree ("psychologist_id","series_id");
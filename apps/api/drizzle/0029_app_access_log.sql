CREATE TABLE "app_access_log" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"event" text NOT NULL,
	"email" text,
	"ip" text,
	"porta" integer,
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_app_access_log_created_at" ON "app_access_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_app_access_log_user_id" ON "app_access_log" USING btree ("user_id");
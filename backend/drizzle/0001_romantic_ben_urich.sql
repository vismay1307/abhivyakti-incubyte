CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"venue" varchar(255) NOT NULL,
	"category" varchar(100) NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"ticket_price" numeric(12, 2) NOT NULL,
	"available_seats" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_event_code_unique" UNIQUE("event_code"),
	CONSTRAINT "events_ticket_price_non_negative" CHECK ("events"."ticket_price" >= 0),
	CONSTRAINT "events_available_seats_non_negative" CHECK ("events"."available_seats" >= 0)
);
--> statement-breakpoint
CREATE INDEX "events_event_date_idx" ON "events" USING btree ("event_date");
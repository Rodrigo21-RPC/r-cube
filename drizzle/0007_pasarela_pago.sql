CREATE TABLE "payment_intent" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"purpose" text NOT NULL,
	"repair_id" text,
	"brand" text NOT NULL,
	"last4" text NOT NULL,
	"installments" integer NOT NULL,
	"holder" text NOT NULL,
	"code" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_intent_attempts_range" CHECK ("payment_intent"."attempts" between 0 and 3)
);
--> statement-breakpoint
ALTER TABLE "payment" ADD COLUMN "card_brand" text;--> statement-breakpoint
ALTER TABLE "payment" ADD COLUMN "installments" integer;--> statement-breakpoint
ALTER TABLE "payment" ADD COLUMN "operation_number" text;--> statement-breakpoint
ALTER TABLE "repair" ADD COLUMN "card_brand" text;--> statement-breakpoint
ALTER TABLE "repair" ADD COLUMN "installments" integer;--> statement-breakpoint
ALTER TABLE "repair" ADD COLUMN "operation_number" text;--> statement-breakpoint
ALTER TABLE "payment_intent" ADD CONSTRAINT "payment_intent_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_intent" ADD CONSTRAINT "payment_intent_repair_id_repair_id_fk" FOREIGN KEY ("repair_id") REFERENCES "public"."repair"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_operation_number_unique" UNIQUE("operation_number");--> statement-breakpoint
ALTER TABLE "repair" ADD CONSTRAINT "repair_operation_number_unique" UNIQUE("operation_number");--> statement-breakpoint
INSERT INTO "correlative" ("name", "last_value") VALUES ('operation', 0);

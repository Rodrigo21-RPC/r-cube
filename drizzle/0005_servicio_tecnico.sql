CREATE TABLE "correlative" (
	"name" text PRIMARY KEY NOT NULL,
	"last_value" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "repair" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"user_id" text NOT NULL,
	"store_id" text NOT NULL,
	"device_type" text NOT NULL,
	"device_brand" text NOT NULL,
	"device_model" text NOT NULL,
	"issue" text NOT NULL,
	"accessories" text DEFAULT '' NOT NULL,
	"owner_dni" text NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"technician_id" text,
	"diagnosis" text DEFAULT '' NOT NULL,
	"approved" boolean,
	"estimated_days" integer,
	"labor_cents" integer DEFAULT 0 NOT NULL,
	"parts_cents" integer DEFAULT 0 NOT NULL,
	"total_cents" integer DEFAULT 0 NOT NULL,
	"diagnosis_fee_cents" integer DEFAULT 0 NOT NULL,
	"quoted_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"paid_cents" integer DEFAULT 0 NOT NULL,
	"pay_method" text,
	"card_last4" text,
	"delivered_at" timestamp with time zone,
	"warranty_until" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "repair_code_unique" UNIQUE("code"),
	CONSTRAINT "repair_dni_format" CHECK ("repair"."owner_dni" ~ '^[0-9]{8}$'),
	CONSTRAINT "repair_total_sum" CHECK ("repair"."total_cents" = "repair"."parts_cents" + "repair"."labor_cents"),
	CONSTRAINT "repair_amounts_non_negative" CHECK ("repair"."labor_cents" >= 0 and "repair"."parts_cents" >= 0 and "repair"."diagnosis_fee_cents" >= 0 and "repair"."paid_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "repair_event" (
	"id" text PRIMARY KEY NOT NULL,
	"repair_id" text NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"actor_type" text NOT NULL,
	"actor_user_id" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "repair_part" (
	"id" text PRIMARY KEY NOT NULL,
	"repair_id" text NOT NULL,
	"product_id" text NOT NULL,
	"product_name" text NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "repair_part_quantity_positive" CHECK ("repair_part"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "store" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"district" text NOT NULL,
	"hours" text NOT NULL,
	"phone" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"is_main" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "order_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "order_number" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "repair_id" text;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "repair_code" text;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD COLUMN "repair_id" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "diagnosis_fee_cents" integer DEFAULT 3000 NOT NULL;--> statement-breakpoint
ALTER TABLE "repair" ADD CONSTRAINT "repair_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair" ADD CONSTRAINT "repair_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair" ADD CONSTRAINT "repair_technician_id_user_id_fk" FOREIGN KEY ("technician_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_event" ADD CONSTRAINT "repair_event_repair_id_repair_id_fk" FOREIGN KEY ("repair_id") REFERENCES "public"."repair"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_event" ADD CONSTRAINT "repair_event_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_part" ADD CONSTRAINT "repair_part_repair_id_repair_id_fk" FOREIGN KEY ("repair_id") REFERENCES "public"."repair"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repair_part" ADD CONSTRAINT "repair_part_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "repair_user_idx" ON "repair" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "repair_status_idx" ON "repair" USING btree ("status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "repair_event_repair_idx" ON "repair_event" USING btree ("repair_id","created_at");--> statement-breakpoint
CREATE INDEX "repair_part_repair_idx" ON "repair_part" USING btree ("repair_id");--> statement-breakpoint
CREATE UNIQUE INDEX "store_main_uq" ON "store" USING btree ("is_main") WHERE "store"."is_main";--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_repair_id_repair_id_fk" FOREIGN KEY ("repair_id") REFERENCES "public"."repair"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_repair_id_repair_id_fk" FOREIGN KEY ("repair_id") REFERENCES "public"."repair"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_one_target" CHECK (num_nonnulls("notification"."order_id", "notification"."repair_id") = 1);
--> statement-breakpoint
INSERT INTO "correlative" ("name", "last_value") VALUES ('repair', 0);
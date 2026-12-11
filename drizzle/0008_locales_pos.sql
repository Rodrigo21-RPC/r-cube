CREATE TABLE "cash_session" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"user_id" text NOT NULL,
	"opening_cents" integer NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"counted_cents" integer,
	"expected_cents" integer,
	"difference_cents" integer,
	CONSTRAINT "cash_session_opening_non_negative" CHECK ("cash_session"."opening_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sale" (
	"id" text PRIMARY KEY NOT NULL,
	"request_id" text NOT NULL,
	"session_id" text NOT NULL,
	"store_id" text NOT NULL,
	"user_id" text NOT NULL,
	"total_cents" integer NOT NULL,
	"payment_method" text NOT NULL,
	"received_cents" integer,
	"change_cents" integer,
	"reference" text,
	"doc_type" text NOT NULL,
	"series" text NOT NULL,
	"number" integer NOT NULL,
	"customer_document" text DEFAULT '' NOT NULL,
	"customer_name" text DEFAULT '' NOT NULL,
	"customer_address" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sale_request_id_unique" UNIQUE("request_id")
);
--> statement-breakpoint
CREATE TABLE "sale_item" (
	"id" text PRIMARY KEY NOT NULL,
	"sale_id" text NOT NULL,
	"product_id" text NOT NULL,
	"variant_id" text,
	"name" text NOT NULL,
	"variant_label" text,
	"sku" text,
	"unit_price_cents" integer NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "sale_item_quantity_positive" CHECK ("sale_item"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "store_stock" (
	"id" text PRIMARY KEY NOT NULL,
	"store_id" text NOT NULL,
	"product_id" text NOT NULL,
	"variant_id" text,
	"quantity" integer NOT NULL,
	CONSTRAINT "store_stock_non_negative" CHECK ("store_stock"."quantity" >= 0)
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "pickup_store_id" text;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD COLUMN "store_id" text;--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "series_number" integer;--> statement-breakpoint
UPDATE "store" SET "series_number" = n.series FROM (SELECT "id", row_number() OVER (ORDER BY "is_main" DESC, "sort_order", "id") AS series FROM "store") n WHERE "store"."id" = n."id";--> statement-breakpoint
ALTER TABLE "store" ALTER COLUMN "series_number" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "store_id" text;--> statement-breakpoint
ALTER TABLE "cash_session" ADD CONSTRAINT "cash_session_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cash_session" ADD CONSTRAINT "cash_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_session_id_cash_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."cash_session"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_item" ADD CONSTRAINT "sale_item_sale_id_sale_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sale"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_item" ADD CONSTRAINT "sale_item_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_item" ADD CONSTRAINT "sale_item_variant_id_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_stock" ADD CONSTRAINT "store_stock_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_stock" ADD CONSTRAINT "store_stock_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_stock" ADD CONSTRAINT "store_stock_variant_id_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cash_session_open_uq" ON "cash_session" USING btree ("user_id") WHERE "cash_session"."closed_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "sale_document_uq" ON "sale" USING btree ("series","number");--> statement-breakpoint
CREATE INDEX "sale_session_idx" ON "sale" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "sale_store_created_idx" ON "sale" USING btree ("store_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "sale_item_sale_idx" ON "sale_item" USING btree ("sale_id");--> statement-breakpoint
CREATE UNIQUE INDEX "store_stock_product_uq" ON "store_stock" USING btree ("store_id","product_id") WHERE "store_stock"."variant_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "store_stock_variant_uq" ON "store_stock" USING btree ("store_id","variant_id") WHERE "store_stock"."variant_id" is not null;--> statement-breakpoint
CREATE INDEX "store_stock_item_idx" ON "store_stock" USING btree ("product_id","variant_id");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_pickup_store_id_store_id_fk" FOREIGN KEY ("pickup_store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_store_id_store_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."store"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "store_series_uq" ON "store" USING btree ("series_number");--> statement-breakpoint
ALTER TABLE "store" ADD CONSTRAINT "store_series_positive" CHECK ("store"."series_number" > 0);
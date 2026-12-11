-- Los pedidos pasan al correlativo sin huecos; el contador sigue desde el número más alto emitido (principio VII).
INSERT INTO "correlative" ("name", "last_value") SELECT 'order', coalesce(max(substring("number" from 4)::int), 0) FROM "orders";--> statement-breakpoint
DROP SEQUENCE "public"."order_number_seq";
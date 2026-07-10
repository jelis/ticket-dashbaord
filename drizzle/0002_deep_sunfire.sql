ALTER TABLE "agents" DROP CONSTRAINT "agents_email_unique";--> statement-breakpoint
ALTER TABLE "agents" DROP CONSTRAINT "agents_tenant_id_fk";
--> statement-breakpoint
ALTER TABLE "tickets" DROP CONSTRAINT "tickets_tenant_id_fk";
--> statement-breakpoint
INSERT INTO "tenants" ("name")
SELECT 'Default'
WHERE (EXISTS (SELECT 1 FROM "agents" WHERE "tenant_id" IS NULL)
    OR EXISTS (SELECT 1 FROM "tickets" WHERE "tenant_id" IS NULL))
  AND NOT EXISTS (SELECT 1 FROM "tenants");--> statement-breakpoint
UPDATE "agents" SET "tenant_id" = (SELECT min("id") FROM "tenants") WHERE "tenant_id" IS NULL;--> statement-breakpoint
UPDATE "tickets" SET "tenant_id" = (SELECT min("id") FROM "tenants") WHERE "tenant_id" IS NULL;--> statement-breakpoint
ALTER TABLE "agents" ALTER COLUMN "tenant_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ALTER COLUMN "tenant_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agents_tenant_id_idx" ON "agents" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "tickets_tenant_id_idx" ON "tickets" USING btree ("tenant_id");--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_tenant_id_email_unique" UNIQUE("tenant_id","email");
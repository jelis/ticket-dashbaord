CREATE TYPE "public"."agent_role" AS ENUM('super_admin', 'admin', 'agent');--> statement-breakpoint
ALTER TABLE "agents" ALTER COLUMN "tenant_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "role" "agent_role" DEFAULT 'agent' NOT NULL;
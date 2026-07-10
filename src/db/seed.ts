import "dotenv/config";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { sql } from "drizzle-orm";

import { db } from "./index";
import { agents, comments, tenants, tickets, ticketTags } from "./schema";
import { TICKET_CATEGORIES } from "@/lib/constants";

type CsvRecord = Record<string, string>;

const fixtureDirectory = path.join(process.cwd(), "src", "db", "seed-data");

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const nextChar = content[index + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        value += '"';
        index += 1;
        continue;
      }

      if (char === '"') {
        inQuotes = false;
        continue;
      }

      value += char;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }

    if (char === ",") {
      row.push(value);
      value = "";
      continue;
    }

    if (char === "\n") {
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
      continue;
    }

    if (char === "\r") {
      continue;
    }

    value += char;
  }

  row.push(value);
  if (row.length > 1 || row[0] !== "") {
    rows.push(row);
  }

  return rows;
}

function parseCsvRecords(content: string): CsvRecord[] {
  const [headerRow, ...dataRows] = parseCsv(content.trimEnd());

  if (!headerRow) {
    return [];
  }

  return dataRows
    .filter((row) => row.some((cell) => cell.length > 0))
    .map((row) =>
      Object.fromEntries(headerRow.map((header, index) => [header, row[index] ?? ""])),
    );
}

async function readFixture(fileName: string): Promise<CsvRecord[]> {
  const filePath = path.join(fixtureDirectory, fileName);
  const content = await readFile(filePath, "utf8");
  return parseCsvRecords(content);
}

function parseInteger(value: string, fieldName: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new Error(`Invalid integer value for ${fieldName}: ${value}`);
  }

  return parsed;
}

function parseOptionalInteger(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  return parseInteger(value, "optional integer");
}

function parseDate(value: string, fieldName: string): Date {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date value for ${fieldName}: ${value}`);
  }

  return parsed;
}

function parseBoolean(value: string, fieldName: string): boolean {
  if (value === "True" || value === "true") {
    return true;
  }

  if (value === "False" || value === "false") {
    return false;
  }

  throw new Error(`Invalid boolean value for ${fieldName}: ${value}`);
}

function parseAdminRole(value: string): "admin" | "super_admin" {
  if (value !== "admin" && value !== "super_admin") {
    throw new Error(`Invalid role value for admins.role: ${value}`);
  }

  return value;
}

function parseCategory(value: string): (typeof TICKET_CATEGORIES)[number] {
  if (!TICKET_CATEGORIES.includes(value as (typeof TICKET_CATEGORIES)[number])) {
    throw new Error(
      `Invalid category value for tickets.category: ${value}. Expected one of: ${TICKET_CATEGORIES.join(", ")}`,
    );
  }

  return value as (typeof TICKET_CATEGORIES)[number];
}

async function loadFixture() {
  const [tenantRows, agentRows, adminRows, ticketRows, commentRows, tagRows] =
    await Promise.all([
      readFixture("tenants.csv"),
      readFixture("agents.csv"),
      readFixture("admins.csv"),
      readFixture("tickets.csv"),
      readFixture("comments.csv"),
      readFixture("ticket_tags.csv"),
    ]);

  return {
    tenants: tenantRows.map((row) => ({
      id: parseInteger(row.id, "tenants.id"),
      name: row.name,
    })),
    agents: agentRows.map((row) => ({
      id: parseInteger(row.id, "agents.id"),
      tenantId: parseInteger(row.tenant_id, "agents.tenant_id"),
      name: row.name,
      email: row.email,
      createdAt: parseDate(row.created_at, "agents.created_at"),
      updatedAt: parseDate(row.updated_at, "agents.updated_at"),
    })),
    admins: adminRows.map((row) => ({
      id: parseInteger(row.id, "admins.id"),
      tenantId: parseOptionalInteger(row.tenant_id),
      name: row.name,
      email: row.email,
      role: parseAdminRole(row.role),
      createdAt: parseDate(row.created_at, "admins.created_at"),
      updatedAt: parseDate(row.updated_at, "admins.updated_at"),
    })),
    tickets: ticketRows.map((row) => ({
      id: parseInteger(row.id, "tickets.id"),
      tenantId: parseInteger(row.tenant_id, "tickets.tenant_id"),
      title: row.title,
      description: row.description,
      status: row.status as "open" | "in_progress" | "resolved" | "closed",
      priority: row.priority as "low" | "medium" | "high" | "urgent",
      category: parseCategory(row.category),
      requesterId: parseInteger(row.requester_id, "tickets.requester_id"),
      assigneeId: parseOptionalInteger(row.assignee_id),
      createdAt: parseDate(row.created_at, "tickets.created_at"),
      updatedAt: parseDate(row.updated_at, "tickets.updated_at"),
    })),
    comments: commentRows.map((row) => ({
      id: parseInteger(row.id, "comments.id"),
      ticketId: parseInteger(row.ticket_id, "comments.ticket_id"),
      authorId: parseOptionalInteger(row.author_id),
      body: row.body,
      isResolutionNote: parseBoolean(row.is_resolution_note, "comments.is_resolution_note"),
      createdAt: parseDate(row.created_at, "comments.created_at"),
    })),
    ticketTags: tagRows.map((row) => ({
      ticketId: parseInteger(row.ticket_id, "ticket_tags.ticket_id"),
      tag: row.tag,
    })),
  };
}

/**
 * agents.csv carries no roles, so every fixture agent is seeded as a
 * regular agent; admins.csv holds the privileged accounts (one admin per
 * tenant and a tenant-less super admin) with explicit roles.
 */
function asAgents(fixtureAgents: Awaited<ReturnType<typeof loadFixture>>["agents"]) {
  return fixtureAgents.map((agent) => ({
    ...agent,
    role: "agent" as const,
  }));
}

async function seed() {
  console.log("Seeding fixture data...");

  const fixture = await loadFixture();

  await db.transaction(async (tx) => {
    await tx.delete(comments);
    await tx.delete(ticketTags);
    await tx.delete(tickets);
    await tx.delete(agents);
    await tx.delete(tenants);

    await tx.insert(tenants).values(fixture.tenants);
    await tx.insert(agents).values(asAgents(fixture.agents));
    await tx.insert(agents).values(fixture.admins);
    await tx.insert(tickets).values(fixture.tickets);
    await tx.insert(ticketTags).values(fixture.ticketTags);
    await tx.insert(comments).values(fixture.comments);

    await tx.execute(
      sql`select setval(pg_get_serial_sequence('tenants', 'id'), (select coalesce(max(id), 1) from tenants), true);`,
    );
    await tx.execute(
      sql`select setval(pg_get_serial_sequence('agents', 'id'), (select coalesce(max(id), 1) from agents), true);`,
    );
    await tx.execute(
      sql`select setval(pg_get_serial_sequence('tickets', 'id'), (select coalesce(max(id), 1) from tickets), true);`,
    );
    await tx.execute(
      sql`select setval(pg_get_serial_sequence('comments', 'id'), (select coalesce(max(id), 1) from comments), true);`,
    );

  });

  console.log(
    `Seeded ${fixture.tenants.length} tenants, ${fixture.agents.length} agents, ${fixture.admins.length} admins, ${fixture.tickets.length} tickets, ${fixture.ticketTags.length} tags, ${fixture.comments.length} comments.`,
  );
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });

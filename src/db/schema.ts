import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

import { TICKET_PRIORITIES, TICKET_STATUSES, TICKET_CATEGORIES } from "@/lib/constants";
import { AGENT_ROLES } from "@/lib/roles";

export const ticketStatusEnum = pgEnum("ticket_status", TICKET_STATUSES);
export const ticketPriorityEnum = pgEnum("ticket_priority", TICKET_PRIORITIES);
export const ticketCategoryEnum = pgEnum("ticket_category", TICKET_CATEGORIES);
export const agentRoleEnum = pgEnum("agent_role", AGENT_ROLES);

export const tenants = pgTable("tenants", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const agents = pgTable(
  "agents",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: agentRoleEnum("role").notNull().default("agent"),
    // Null only for super admins, who belong to the platform, not a tenant.
    tenantId: integer("tenant_id").references(() => tenants.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("agents_tenant_id_idx").on(table.tenantId),
    // Emails only need to be unique inside one organisation.
    unique("agents_tenant_id_email_unique").on(table.tenantId, table.email),
  ],
);

export const tickets = pgTable(
  "tickets",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    status: ticketStatusEnum("status").notNull().default("open"),
    priority: ticketPriorityEnum("priority").notNull().default("medium"),
    category: ticketCategoryEnum("category").notNull(),
    tenantId: integer("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    requesterId: integer("requester_id")
      .notNull()
      .references(() => agents.id, { onDelete: "restrict" }),
    assigneeId: integer("assignee_id").references(() => agents.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("tickets_status_idx").on(table.status),
    index("tickets_priority_idx").on(table.priority),
    index("tickets_assignee_id_idx").on(table.assigneeId),
    index("tickets_tenant_id_idx").on(table.tenantId),
  ],
);

export const comments = pgTable(
  "comments",
  {
    id: serial("id").primaryKey(),
    ticketId: integer("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    authorId: integer("author_id").references(() => agents.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    isResolutionNote: boolean("is_resolution_note").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("comments_ticket_id_idx").on(table.ticketId)],
);

export const ticketTags = pgTable(
  "ticket_tags",
  {
    ticketId: integer("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.ticketId, table.tag] }),
    index("ticket_tags_tag_idx").on(table.tag),
  ],
);

export const agentsRelations = relations(agents, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [agents.tenantId],
    references: [tenants.id],
  }),
  assignedTickets: many(tickets, { relationName: "assignee" }),
  requestedTickets: many(tickets, { relationName: "requester" }),
  comments: many(comments),
}));

export const tenantsRelations = relations(tenants, ({ many }) => ({
  agents: many(agents),
  tickets: many(tickets),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [tickets.tenantId],
    references: [tenants.id],
  }),
  requester: one(agents, {
    fields: [tickets.requesterId],
    references: [agents.id],
    relationName: "requester",
  }),
  assignee: one(agents, {
    fields: [tickets.assigneeId],
    references: [agents.id],
    relationName: "assignee",
  }),
  comments: many(comments),
  tags: many(ticketTags),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  ticket: one(tickets, {
    fields: [comments.ticketId],
    references: [tickets.id],
  }),
  author: one(agents, {
    fields: [comments.authorId],
    references: [agents.id],
  }),
}));

export const ticketTagsRelations = relations(ticketTags, ({ one }) => ({
  ticket: one(tickets, {
    fields: [ticketTags.ticketId],
    references: [tickets.id],
  }),
}));

export type Agent = typeof agents.$inferSelect;
export type NewAgent = typeof agents.$inferInsert;
export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
export type Ticket = typeof tickets.$inferSelect;
export type NewTicket = typeof tickets.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
export type TicketTag = typeof ticketTags.$inferSelect;

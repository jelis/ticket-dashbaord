import { z } from "zod";

import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/lib/constants";

export const tagSchema = z
  .string()
  .trim()
  .min(1, "Tags cannot be empty")
  .max(30, "Tags must be 30 characters or fewer")
  .toLowerCase();

export const createTicketSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(5000),
    priority: z.enum(TICKET_PRIORITIES).default("medium"),
    category: z.enum(TICKET_CATEGORIES),
    requesterId: z.number().int().positive("A requester is required"),
    assigneeId: z.number().int().positive().nullish(),
    tags: z.array(tagSchema).max(10, "At most 10 tags are allowed").default([]),
  })
  .strict();

// Status is deliberately excluded: it can only change via
// PATCH /api/tickets/[id]/status so lifecycle rules cannot be bypassed.
export const updateTicketSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().min(10).max(5000),
    priority: z.enum(TICKET_PRIORITIES),
    category: z.enum(TICKET_CATEGORIES),
    assigneeId: z.number().int().positive().nullable(),
    tags: z.array(tagSchema).max(10),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const updateTicketStatusSchema = z
  .object({
    status: z.enum(TICKET_STATUSES, {
      error: () =>
        `Status must be one of: ${TICKET_STATUSES.join(", ")}`,
    }),
  })
  .strict();

export const ticketListQuerySchema = z.object({
  status: z.enum(TICKET_STATUSES).optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
  category: z.enum(TICKET_CATEGORIES).optional(),
});

export const relatedTicketsQuerySchema = z.object({
  n: z.coerce.number().int().min(1).max(20).default(3),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;
export type TicketListQuery = z.infer<typeof ticketListQuerySchema>;

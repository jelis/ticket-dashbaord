import { z } from "zod";

export const createAgentSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    email: z.email("A valid email address is required").max(255),
  })
  .strict();

export const updateAgentSchema = createAgentSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "At least one field must be provided" },
);

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;

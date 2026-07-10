import { z } from "zod";

export const createCommentSchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(1, "Comment cannot be empty")
      .max(5000, "Comment must be 5000 characters or fewer"),
    authorId: z.number().int().positive().nullish(),
    isResolutionNote: z.boolean().default(false),
  })
  .strict();

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

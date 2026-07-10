"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AgentSummary } from "@/lib/types";
import type { CreateCommentInput } from "@/lib/validations/comment";

const commentFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(5000, "Comment must be 5000 characters or fewer"),
  authorId: z.string(),
  isResolutionNote: z.boolean(),
});

type CommentFormValues = z.infer<typeof commentFormSchema>;

const NO_AUTHOR = "none";

interface CommentFormProps {
  agents: AgentSummary[];
  onSubmit: (input: CreateCommentInput) => void;
  isPending?: boolean;
}

export function CommentForm({
  agents,
  onSubmit,
  isPending = false,
}: CommentFormProps) {
  const form = useForm<CommentFormValues>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: { body: "", authorId: NO_AUTHOR, isResolutionNote: false },
  });

  function handleSubmit(values: CommentFormValues) {
    onSubmit({
      body: values.body,
      authorId:
        values.authorId === NO_AUTHOR ? null : Number(values.authorId),
      isResolutionNote: values.isResolutionNote,
    });
    form.reset({ body: "", authorId: values.authorId, isResolutionNote: false });
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-2.5"
        aria-label="Add comment"
      >
        <FormField
          control={form.control}
          name="body"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">Comment</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Add a comment..."
                  rows={3}
                  disabled={isPending}
                  className="rounded-[10px] bg-card px-3.5 py-3 text-[13.5px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-end gap-3">
            <FormField
              control={form.control}
              name="isResolutionNote"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0 rounded-[10px] border border-border bg-card px-3 py-2.25">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      disabled={isPending}
                      className="size-4 rounded border-border text-violet-600 focus:ring-violet-600"
                    />
                  </FormControl>
                  <FormLabel className="cursor-pointer text-[12.5px] font-medium text-subtle">
                    Mark as resolution note
                  </FormLabel>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="authorId"
              render={({ field }) => (
                <FormItem className="w-48">
                  <FormLabel className="sr-only">Comment as</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isPending}
                  >
                    <FormControl>
                      <SelectTrigger
                        className="w-full bg-card text-[12.5px]"
                        aria-label="Comment as"
                      >
                        <SelectValue placeholder="Comment as" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_AUTHOR}>Anonymous</SelectItem>
                      {agents.map((agent) => (
                        <SelectItem key={agent.id} value={String(agent.id)}>
                          {agent.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <Button
            type="submit"
            aria-label="Add comment"
            disabled={isPending}
            className="h-8.5 bg-violet-600 px-4 text-[13.5px] text-white hover:bg-violet-500"
          >
            {isPending && (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            )}
            Comment
          </Button>
        </div>
      </form>
    </Form>
  );
}

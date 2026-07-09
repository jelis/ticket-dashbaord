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
    defaultValues: { body: "", authorId: NO_AUTHOR },
  });

  function handleSubmit(values: CommentFormValues) {
    onSubmit({
      body: values.body,
      authorId:
        values.authorId === NO_AUTHOR ? null : Number(values.authorId),
    });
    form.reset({ body: "", authorId: values.authorId });
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-4"
        aria-label="Add comment"
      >
        <FormField
          control={form.control}
          name="body"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Comment</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Write a comment…"
                  rows={3}
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex items-end justify-between gap-4">
          <FormField
            control={form.control}
            name="authorId"
            render={({ field }) => (
              <FormItem className="w-56">
                <FormLabel>Comment as</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isPending}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select agent" />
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
          <Button type="submit" disabled={isPending}>
            {isPending && (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            )}
            Add comment
          </Button>
        </div>
      </form>
    </Form>
  );
}

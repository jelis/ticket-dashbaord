"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useAgents } from "@/hooks/use-agents";
import { useCreateTicket } from "@/hooks/use-tickets";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const UNASSIGNED = "unassigned";

const newTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must be 200 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(5000, "Description must be 5000 characters or fewer"),
  priority: z.enum(TICKET_PRIORITIES),
  category: z.enum(TICKET_CATEGORIES),
  requesterId: z.string().min(1, "Select a requester"),
  assigneeId: z.string(),
});

type NewTicketValues = z.infer<typeof newTicketSchema>;

const FIELD_LABEL_CLASS =
  "mb-1.5 block text-xs font-medium text-subtle";
const SELECT_CLASS =
  "h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13.5px] text-foreground outline-none focus-visible:border-ring";

interface NewTicketDialogProps {
  open: boolean;
  onClose: () => void;
}

export function NewTicketDialog({ open, onClose }: NewTicketDialogProps) {
  const agentsQuery = useAgents();
  const agents = agentsQuery.data;
  const createTicket = useCreateTicket();
  const [tags, setTags] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState("");

  const form = useForm<NewTicketValues>({
    resolver: zodResolver(newTicketSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      category: "technical",
      requesterId: "",
      assigneeId: UNASSIGNED,
    },
  });

  const priority = form.watch("priority");
  const errors = form.formState.errors;

  function reset() {
    form.reset();
    setTags([]);
    setTagsInput("");
  }

  function close() {
    // Don't let backdrop/Escape discard the form while the request is
    // in flight; Cancel is disabled for the same reason.
    if (createTicket.isPending) {
      return;
    }
    reset();
    onClose();
  }

  function addTag() {
    const value = tagsInput.trim().toLowerCase();
    if (value && !tags.includes(value) && tags.length < 10) {
      setTags((current) => [...current, value]);
    }
    setTagsInput("");
  }

  function handleSubmit(values: NewTicketValues) {
    // A tag typed but not yet committed with Enter still counts.
    const pending = tagsInput.trim().toLowerCase();
    const finalTags =
      pending && !tags.includes(pending) && tags.length < 10
        ? [...tags, pending]
        : tags;
    createTicket.mutate(
      {
        title: values.title,
        description: values.description,
        priority: values.priority,
        category: values.category,
        requesterId: Number(values.requesterId),
        assigneeId:
          values.assigneeId === UNASSIGNED ? null : Number(values.assigneeId),
        tags: finalTags,
      },
      {
        onSuccess: () => {
          reset();
          onClose();
        },
      },
    );
  }

  return (
    <Modal open={open} onClose={close} title="New Ticket">
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-col gap-4"
      >
        <div>
          <label htmlFor="new-ticket-title" className={FIELD_LABEL_CLASS}>
            Title
          </label>
          <Input
            id="new-ticket-title"
            placeholder="Short summary of the issue"
            autoFocus
            aria-invalid={errors.title ? true : undefined}
            disabled={createTicket.isPending}
            {...form.register("title")}
          />
          {errors.title && (
            <p className="mt-1.25 text-xs text-destructive">
              {errors.title.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="new-ticket-description" className={FIELD_LABEL_CLASS}>
            Description
          </label>
          <Textarea
            id="new-ticket-description"
            rows={3}
            placeholder="Describe the issue in detail"
            aria-invalid={errors.description ? true : undefined}
            disabled={createTicket.isPending}
            {...form.register("description")}
          />
          {errors.description && (
            <p className="mt-1.25 text-xs text-destructive">
              {errors.description.message}
            </p>
          )}
        </div>

        <div>
          <span className={FIELD_LABEL_CLASS}>Priority</span>
          <div className="flex gap-1.5 rounded-[9px] border border-input bg-secondary p-0.75">
            {TICKET_PRIORITIES.map((option) => (
              <button
                key={option}
                type="button"
                disabled={createTicket.isPending}
                onClick={() => form.setValue("priority", option)}
                aria-pressed={priority === option}
                className={cn(
                  "flex-1 rounded-[7px] px-2 py-1.75 text-xs font-medium transition-colors",
                  priority === option
                    ? "bg-violet-600 text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {PRIORITY_LABELS[option]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="new-ticket-category" className={FIELD_LABEL_CLASS}>
              Category
            </label>
            <select
              id="new-ticket-category"
              className={SELECT_CLASS}
              disabled={createTicket.isPending}
              {...form.register("category")}
            >
              {TICKET_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-ticket-assignee" className={FIELD_LABEL_CLASS}>
              Assignee
            </label>
            <select
              id="new-ticket-assignee"
              className={SELECT_CLASS}
              disabled={createTicket.isPending || agentsQuery.isPending}
              {...form.register("assigneeId")}
            >
              <option value={UNASSIGNED}>Unassigned</option>
              {agents?.map((agent) => (
                <option key={agent.id} value={String(agent.id)}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="new-ticket-requester" className={FIELD_LABEL_CLASS}>
            Requester
          </label>
          <select
            id="new-ticket-requester"
            className={SELECT_CLASS}
            aria-invalid={errors.requesterId ? true : undefined}
            disabled={createTicket.isPending || agentsQuery.isPending}
            {...form.register("requesterId")}
          >
            <option value="">
              {agentsQuery.isPending
                ? "Loading agents…"
                : "Select a requester"}
            </option>
            {agents?.map((agent) => (
              <option key={agent.id} value={String(agent.id)}>
                {agent.name}
              </option>
            ))}
          </select>
          {agentsQuery.isError && (
            <p className="mt-1.25 flex items-center gap-2 text-xs text-destructive">
              Could not load agents — the requester list is empty.
              <button
                type="button"
                onClick={() => agentsQuery.refetch()}
                disabled={agentsQuery.isFetching}
                className="underline underline-offset-2 transition-colors hover:text-foreground disabled:opacity-50"
              >
                Try again
              </button>
            </p>
          )}
          {errors.requesterId && (
            <p className="mt-1.25 text-xs text-destructive">
              {errors.requesterId.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="new-ticket-tags" className={FIELD_LABEL_CLASS}>
            Tags
          </label>
          <Input
            id="new-ticket-tags"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addTag();
              }
            }}
            placeholder="Type a tag and press Enter"
            disabled={createTicket.isPending || tags.length >= 10}
          />
          {tags.length >= 10 && (
            <p className="mt-1.25 text-[11px] text-faint">
              Maximum of 10 tags reached.
            </p>
          )}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.25 rounded-full border border-input bg-card py-0.75 pr-1.5 pl-2.5 text-[11.5px] text-subtle"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() =>
                      setTags((current) => current.filter((t) => t !== tag))
                    }
                    aria-label={`Remove tag ${tag}`}
                    className="p-0.5 text-xs leading-none text-faint hover:text-foreground"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-2 flex justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={close}
            disabled={createTicket.isPending}
            className="h-9.5 px-4 text-[13.5px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createTicket.isPending}
            className="h-9.5 bg-violet-600 px-4 text-[13.5px] text-white hover:bg-violet-500"
          >
            {createTicket.isPending && (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            )}
            Create Ticket
          </Button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import type { KeyboardEvent } from "react";
import type { FocusEventHandler } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface TagInputProps {
  id: string;
  tags: string[];
  inputValue: string;
  onInputValueChange: (value: string) => void;
  onTagsChange: (tags: string[]) => void;
  disabled?: boolean;
  maxTags?: number;
  placeholder?: string;
  className?: string;
  onBlur?: FocusEventHandler<HTMLDivElement>;
}

function normalizeTag(value: string) {
  return value.trim().toLowerCase();
}

export function TagInput({
  id,
  tags,
  inputValue,
  onInputValueChange,
  onTagsChange,
  disabled = false,
  maxTags = 10,
  placeholder = "Type a tag and press Enter",
  className,
  onBlur,
}: TagInputProps) {
  function addTag(value: string) {
    const nextTag = normalizeTag(value);
    if (!nextTag) {
      onInputValueChange("");
      return;
    }

    if (!tags.includes(nextTag) && tags.length < maxTags) {
      onTagsChange([...tags, nextTag]);
    }

    onInputValueChange("");
  }

  function removeTag(tagToRemove: string) {
    onTagsChange(tags.filter((tag) => tag !== tagToRemove));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) {
      return;
    }

    if (event.key === "Enter") {
      const nextTag = inputValue.trim();
      if (nextTag) {
        event.preventDefault();
        addTag(nextTag);
      }
      return;
    }

    if (event.key === "Backspace" && inputValue.length === 0 && tags.length > 0) {
      event.preventDefault();
      onTagsChange(tags.slice(0, -1));
    }
  }

  return (
    <div
      onBlur={onBlur}
      className={cn(
        "flex min-h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-1.5",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
    >
      <div className="flex w-full flex-wrap items-center gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.25 rounded-full border border-input bg-background py-0.75 pr-1.5 pl-2.5 text-[11.5px] text-subtle"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              disabled={disabled}
              aria-label={`Remove tag ${tag}`}
              className="p-0.5 text-xs leading-none text-faint hover:text-foreground disabled:pointer-events-none"
            >
              ×
            </button>
          </span>
        ))}
        <Input
          id={id}
          value={inputValue}
          onChange={(event) => onInputValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="h-7 flex-1 border-0 bg-transparent px-0 py-0 text-[13px] shadow-none focus-visible:border-transparent focus-visible:ring-0"
        />
      </div>
      {tags.length >= maxTags && (
        <p className="ml-2 shrink-0 text-[11px] text-faint">Maximum of {maxTags} tags reached.</p>
      )}
    </div>
  );
}
"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface DropdownOption {
  value: string;
  label: string;
}

export interface DropdownGroup {
  /** Omit for an ungrouped section at the top of the list. */
  label?: string;
  options: DropdownOption[];
}

export interface DropdownProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Flat list or labelled groups. Empty groups are skipped. */
  options: DropdownOption[] | DropdownGroup[];
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  triggerClassName?: string;
}

function isGrouped(
  options: DropdownOption[] | DropdownGroup[],
): options is DropdownGroup[] {
  return options.length > 0 && "options" in options[0];
}

/**
 * Filter-style select used across list pages: card background,
 * compact height, options passed as data instead of JSX.
 */
export function Dropdown({
  value,
  onValueChange,
  options,
  placeholder,
  ariaLabel,
  disabled,
  triggerClassName,
}: DropdownProps) {
  const groups: DropdownGroup[] = isGrouped(options)
    ? options
    : [{ options }];

  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger
        className={cn("h-9 w-full bg-card pr-2.5 text-[13px]", triggerClassName)}
        aria-label={ariaLabel}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {groups
          .filter((group) => group.options.length > 0)
          .map((group, index) =>
            group.label ? (
              <SelectGroup key={group.label}>
                <SelectLabel>{group.label}</SelectLabel>
                {group.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : (
              <SelectGroup key={index}>
                {group.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ),
          )}
      </SelectContent>
    </Select>
  );
}

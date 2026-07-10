import * as React from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface FieldChromeProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
  children: React.ReactNode;
}

/** Shared label / control / error layout used by every uikit form field. */
export function FieldChrome({
  id,
  label,
  error,
  hint,
  containerClassName,
  children,
}: FieldChromeProps) {
  return (
    <div className={containerClassName}>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-subtle"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.25 text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="mt-1.25 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export interface TextFieldProps extends React.ComponentProps<"input"> {
  label: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

/** Labelled input with error/hint line, ready for react-hook-form spreads. */
export function TextField({
  label,
  error,
  hint,
  containerClassName,
  className,
  id,
  ...props
}: TextFieldProps) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldChrome
      id={fieldId}
      label={label}
      error={error}
      hint={hint}
      containerClassName={containerClassName}
    >
      <Input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={className}
        {...props}
      />
    </FieldChrome>
  );
}

export interface TextareaFieldProps extends React.ComponentProps<"textarea"> {
  label: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

/** Labelled textarea with the same chrome as TextField. */
export function TextareaField({
  label,
  error,
  hint,
  containerClassName,
  className,
  id,
  ...props
}: TextareaFieldProps) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <FieldChrome
      id={fieldId}
      label={label}
      error={error}
      hint={hint}
      containerClassName={containerClassName}
    >
      <Textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={cn("min-h-24", className)}
        {...props}
      />
    </FieldChrome>
  );
}

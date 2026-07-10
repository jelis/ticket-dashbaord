import { Search } from "lucide-react";
import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type SearchFieldProps = ComponentProps<typeof Input> & {
  containerClassName?: string;
};

/** Input with a leading search icon. */
export function SearchField({
  className,
  containerClassName,
  ...props
}: SearchFieldProps) {
  return (
    <div className={cn("relative", containerClassName)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input {...props} className={cn("pl-9", className)} />
    </div>
  );
}

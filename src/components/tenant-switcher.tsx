"use client";

import { cn } from "@/lib/utils";
import { useTenant } from "@/components/tenant-provider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TenantSwitcherProps {
  showLabel?: boolean;
  className?: string;
}

export function TenantSwitcher({
  showLabel = true,
  className,
}: TenantSwitcherProps) {
  const { tenantId, tenants, isLoading, switchTenant } = useTenant();

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {showLabel ? (
        <span className="px-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          Organization
        </span>
      ) : null}
      <Select
        value={tenantId !== null ? String(tenantId) : ""}
        onValueChange={(value) => switchTenant(Number(value))}
        disabled={isLoading || tenants.length === 0}
      >
        <SelectTrigger className="w-full" aria-label="Switch organization">
          <SelectValue
            placeholder={isLoading ? "Loading…" : "No organizations"}
          />
        </SelectTrigger>
        <SelectContent>
          {tenants.map((tenant) => (
            <SelectItem key={tenant.id} value={String(tenant.id)}>
              {tenant.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

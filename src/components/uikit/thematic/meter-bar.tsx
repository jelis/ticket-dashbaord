import { cn } from "@/lib/utils";

export interface MeterBarProps {
  label: string;
  /** Right-aligned mono text, e.g. "12 · 34%". */
  valueText: string;
  /** Bar width in percent (may differ from the displayed percent). */
  widthPercent: number;
  /** CSS color for the fill, e.g. "#3b82f6". */
  color: string;
  /** Hide the muted track (common-issues style). */
  showTrack?: boolean;
  className?: string;
}

/**
 * Labelled horizontal meter used in the analytics distribution panels.
 * Non-zero values keep a minimum visible width of 8%.
 */
export function MeterBar({
  label,
  valueText,
  widthPercent,
  color,
  showTrack = true,
  className,
}: MeterBarProps) {
  const width = widthPercent > 0 ? Math.max(widthPercent, 8) : 0;

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-4">
        <span className="text-[13.5px] font-semibold text-subtle">{label}</span>
        <span className="font-mono text-[13.5px] text-muted-foreground">
          {valueText}
        </span>
      </div>
      <div
        className={cn(
          "h-2.5 overflow-hidden rounded-full",
          showTrack && "bg-muted",
        )}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${width}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export interface QueryErrorAlertProps {
  title: string;
  message: string;
  /** Shows a "Retry" button wired to the query's refetch. */
  onRetry?: () => void;
}

/** Destructive alert for failed data loads, with an inline retry. */
export function QueryErrorAlert({
  title,
  message,
  onRetry,
}: QueryErrorAlertProps) {
  return (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex items-center gap-3">
        {message}
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

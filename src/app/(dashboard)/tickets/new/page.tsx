"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth-provider";
import { TicketForm } from "@/components/ticket-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAgents } from "@/hooks/use-agents";
import { useCreateTicket } from "@/hooks/use-tickets";

export default function NewTicketPage() {
  const router = useRouter();
  const { canCreateTicket } = useAuth();
  const { data: agents, isPending, isError } = useAgents();
  const createTicket = useCreateTicket();

  useEffect(() => {
    if (!canCreateTicket) {
      router.replace("/tickets");
    }
  }, [canCreateTicket, router]);

  if (!canCreateTicket) {
    return null;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/tickets">
          <ArrowLeft className="size-4" aria-hidden />
          Back to tickets
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>New ticket</CardTitle>
          <CardDescription>
            Describe the request and route it to the right agent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isPending && (
            <div className="space-y-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          )}
          {isError && (
            <Alert variant="destructive">
              <AlertTitle>Could not load agents</AlertTitle>
              <AlertDescription>
                The form needs the agent list for the requester field. Try
                reloading the page.
              </AlertDescription>
            </Alert>
          )}
          {agents && (
            <TicketForm
              agents={agents}
              isPending={createTicket.isPending}
              onSubmit={(input) =>
                createTicket.mutate(input, {
                  onSuccess: (ticket) => router.push(`/tickets/${ticket.id}`),
                })
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

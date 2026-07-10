import "dotenv/config";

import { db } from "./index";
import { agents, comments, tickets, ticketTags } from "./schema";

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function seed() {
  const force = process.argv.includes("--force") || process.env.SEED_FORCE === "1";

  const existing = await db.select({ id: agents.id }).from(agents).limit(1);
  if (existing.length > 0 && !force) {
    console.log("Database already contains data — skipping seed. Use --force to reseed.");
    return;
  }

  console.log("Seeding database...");

  await db.delete(comments);
  await db.delete(ticketTags);
  await db.delete(tickets);
  await db.delete(agents);

  const [ava, ben, chloe] = await db
    .insert(agents)
    .values([
      { name: "Ava Martinez", email: "ava.martinez@supportdesk.dev" },
      { name: "Ben Okafor", email: "ben.okafor@supportdesk.dev" },
      { name: "Chloe Winter", email: "chloe.winter@supportdesk.dev" },
    ])
    .returning();

  const insertedTickets = await db
    .insert(tickets)
    .values([
      {
        title: "Cannot log in after password reset",
        description:
          "After resetting my password I keep getting an 'invalid credentials' error, even though I am sure the new password is correct. Clearing cookies did not help.",
        status: "in_progress",
        priority: "urgent",
        category: "technical",
        requesterId: ben.id,
        assigneeId: ava.id,
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
      },
      {
        title: "Password reset email never arrives",
        description:
          "I requested a password reset three times but no email shows up, not even in spam. My address is correct in the account settings.",
        status: "open",
        priority: "high",
        category: "technical",
        requesterId: chloe.id,
        assigneeId: null,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        title: "Two-factor authentication code rejected",
        description:
          "The 6-digit code from my authenticator app is rejected as expired every time I try to log in. The clock on my phone is synced correctly.",
        status: "resolved",
        priority: "high",
        category: "technical",
        requesterId: ben.id,
        assigneeId: ava.id,
        createdAt: daysAgo(6),
        updatedAt: daysAgo(3),
      },
      {
        title: "Billed twice for the March invoice",
        description:
          "My credit card statement shows two identical charges for the March subscription invoice. Please refund the duplicate charge.",
        status: "in_progress",
        priority: "urgent",
        category: "billing",
        requesterId: ava.id,
        assigneeId: ben.id,
        createdAt: daysAgo(4),
        updatedAt: daysAgo(2),
      },
      {
        title: "Invoice PDF download returns 404",
        description:
          "Clicking 'Download PDF' on any invoice in the billing section returns a 404 page. This happens in both Chrome and Firefox.",
        status: "open",
        priority: "medium",
        category: "billing",
        requesterId: chloe.id,
        assigneeId: null,
        createdAt: daysAgo(3),
        updatedAt: daysAgo(3),
      },
      {
        title: "Upgrade to annual plan was not applied",
        description:
          "I upgraded from the monthly to the annual plan yesterday, but my account still shows the monthly subscription and the old billing cycle.",
        status: "resolved",
        priority: "medium",
        category: "billing",
        requesterId: ben.id,
        assigneeId: chloe.id,
        createdAt: daysAgo(10),
        updatedAt: daysAgo(7),
      },
      {
        title: "Dashboard loads very slowly with many tickets",
        description:
          "Since our team crossed roughly 5,000 tickets, the dashboard takes 15+ seconds to load. Pagination or lazy loading would help a lot.",
        status: "closed",
        priority: "low",
        category: "technical",
        requesterId: ava.id,
        assigneeId: ben.id,
        createdAt: daysAgo(21),
        updatedAt: daysAgo(14),
      },
      {
        title: "Add dark mode to the customer portal",
        description:
          "It would be great if the customer portal supported a dark theme. Many of our agents work night shifts and the bright UI is straining.",
        status: "open",
        priority: "low",
        category: "feature_request",
        requesterId: chloe.id,
        assigneeId: null,
        createdAt: daysAgo(8),
        updatedAt: daysAgo(8),
      },
      {
        title: "Export tickets to CSV",
        description:
          "We need a way to export filtered ticket lists to CSV for our monthly reporting. Ideally including tags and comment counts.",
        status: "open",
        priority: "medium",
        category: "feature_request",
        requesterId: ava.id,
        assigneeId: chloe.id,
        createdAt: daysAgo(5),
        updatedAt: daysAgo(5),
      },
      {
        title: "Change the account owner email address",
        description:
          "Our previous admin left the company and we need to transfer account ownership to a new email address. The current owner mailbox no longer exists.",
        status: "closed",
        priority: "medium",
        category: "account",
        requesterId: ben.id,
        assigneeId: ava.id,
        createdAt: daysAgo(30),
        updatedAt: daysAgo(25),
      },
    ])
    .returning();

  const [
    loginTicket,
    resetEmailTicket,
    twoFactorTicket,
    doubleBillTicket,
    invoicePdfTicket,
    annualPlanTicket,
    slowDashboardTicket,
    darkModeTicket,
    csvExportTicket,
    ownerEmailTicket,
  ] = insertedTickets;

  await db.insert(ticketTags).values([
    { ticketId: loginTicket.id, tag: "auth" },
    { ticketId: loginTicket.id, tag: "login" },
    { ticketId: loginTicket.id, tag: "password" },
    { ticketId: resetEmailTicket.id, tag: "auth" },
    { ticketId: resetEmailTicket.id, tag: "password" },
    { ticketId: resetEmailTicket.id, tag: "email" },
    { ticketId: twoFactorTicket.id, tag: "auth" },
    { ticketId: twoFactorTicket.id, tag: "2fa" },
    { ticketId: doubleBillTicket.id, tag: "billing" },
    { ticketId: doubleBillTicket.id, tag: "invoice" },
    { ticketId: doubleBillTicket.id, tag: "refund" },
    { ticketId: invoicePdfTicket.id, tag: "billing" },
    { ticketId: invoicePdfTicket.id, tag: "invoice" },
    { ticketId: annualPlanTicket.id, tag: "billing" },
    { ticketId: annualPlanTicket.id, tag: "subscription" },
    { ticketId: slowDashboardTicket.id, tag: "performance" },
    { ticketId: slowDashboardTicket.id, tag: "dashboard" },
    { ticketId: darkModeTicket.id, tag: "ui" },
    { ticketId: darkModeTicket.id, tag: "feature" },
    { ticketId: csvExportTicket.id, tag: "feature" },
    { ticketId: csvExportTicket.id, tag: "export" },
    { ticketId: ownerEmailTicket.id, tag: "account" },
    { ticketId: ownerEmailTicket.id, tag: "email" },
  ]);

  await db.insert(comments).values([
    {
      ticketId: loginTicket.id,
      authorId: ava.id,
      body: "I can reproduce this — the session cache is not invalidated after a reset. Investigating.",
      isResolutionNote: false,
      createdAt: daysAgo(1),
    },
    {
      ticketId: loginTicket.id,
      authorId: ben.id,
      body: "Thanks! In the meantime, logging in from an incognito window works as a workaround.",
      isResolutionNote: false,
      createdAt: daysAgo(1),
    },
    {
      ticketId: twoFactorTicket.id,
      authorId: ava.id,
      body: "The server clock had drifted by 90 seconds. NTP sync was fixed and codes are accepted again.",
      isResolutionNote: true,
      createdAt: daysAgo(3),
    },
    {
      ticketId: doubleBillTicket.id,
      authorId: ben.id,
      body: "Confirmed the duplicate charge on the payment provider side. Refund has been initiated, ETA 3-5 business days.",
      isResolutionNote: true,
      createdAt: daysAgo(2),
    },
    {
      ticketId: annualPlanTicket.id,
      authorId: chloe.id,
      body: "The plan change was stuck in a pending webhook. I replayed it and your account now shows the annual plan.",
      isResolutionNote: true,
      createdAt: daysAgo(7),
    },
    {
      ticketId: slowDashboardTicket.id,
      authorId: ben.id,
      body: "We shipped cursor-based pagination for the dashboard. Load time is now under a second for large accounts.",
      isResolutionNote: false,
      createdAt: daysAgo(15),
    },
    {
      ticketId: slowDashboardTicket.id,
      authorId: ava.id,
      body: "Verified with the customer — closing this out.",
      isResolutionNote: true,
      createdAt: daysAgo(14),
    },
    {
      ticketId: ownerEmailTicket.id,
      authorId: ava.id,
      body: "Ownership transfer completed after identity verification. Closing.",
      isResolutionNote: true,
      createdAt: daysAgo(25),
    },
  ]);

  console.log(
    `Seeded ${3} agents, ${insertedTickets.length} tickets, 23 tags, 8 comments.`,
  );
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });

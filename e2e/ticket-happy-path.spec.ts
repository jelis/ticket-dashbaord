import { expect, test } from "@playwright/test";

/**
 * Full happy path through the real stack (needs the seeded database):
 * sign in as a tenant admin, create an assigned ticket, walk it
 * open → in_progress, hit the "resolved needs a resolution note" rule,
 * add the note, resolve, and check the related-tickets suggestions.
 *
 * The unique title keeps re-runs against the same database safe.
 */
test("admin walks a ticket from creation to resolved with related suggestions", async ({
  page,
}) => {
  const title = `E2E ward printer offline ${Date.now()}`;

  // Sign in via the demo account picker.
  await page.goto("/login");
  await page.getByRole("button", { name: /Region Alpha Admin/ }).click();
  await page.waitForURL("**/tickets");

  // Create a ticket with an assignee (unassigned tickets cannot start work).
  await page.goto("/tickets/new");
  await page.getByLabel("Title").fill(title);
  await page
    .getByLabel("Description")
    .fill("The ward printer drops off the network after entering sleep mode.");
  await page.getByRole("combobox", { name: "Requester" }).click();
  await page.getByRole("option", { name: "First Level Support 1" }).click();
  await page.getByRole("combobox", { name: "Assignee" }).click();
  await page.getByRole("option", { name: "Region Alpha Admin" }).click();
  await page.getByLabel("Tags").fill("printer, network");
  await page.getByRole("button", { name: "Create ticket" }).click();

  // Creation redirects to the detail page.
  await page.waitForURL(/\/tickets\/\d+$/);
  await expect(page.getByLabel("Ticket title")).toHaveValue(title);

  // open → in_progress (only valid transitions are offered).
  await page.getByRole("button", { name: "Move to In Progress" }).click();
  const resolveButton = page.getByRole("button", { name: "Move to Resolved" });
  await expect(resolveButton).toBeVisible();

  // Business rule: resolving without a resolution note is rejected by the
  // API and surfaced with the server's message.
  await resolveButton.click();
  await expect(
    page.getByText(
      "A ticket must have at least one resolution note before it can be resolved.",
    ),
  ).toBeVisible();

  // Add a comment marked as resolution note.
  await page
    .getByPlaceholder("Add a comment...")
    .fill("Disabled deep sleep in the printer firmware; it reconnects reliably now.");
  await page.getByRole("checkbox", { name: "Mark as resolution note" }).check();
  await page.getByRole("button", { name: "Add comment" }).click();
  await expect(page.getByText("Resolution note", { exact: true })).toBeVisible();

  // Now the transition to resolved is allowed.
  await resolveButton.click();
  await expect(page.getByRole("button", { name: "Move to Closed" })).toBeVisible();

  // Related tickets: the seeded tenant has plenty of candidates, so the
  // sidebar shows scored suggestions, and changing N reruns the lookup.
  await expect(page.getByText(/^score \d/).first()).toBeVisible();
  await page
    .getByLabel("How many related tickets do you want to see?")
    .fill("5");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText(/^score \d/).first()).toBeVisible();
});

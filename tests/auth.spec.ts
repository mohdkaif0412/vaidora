import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createStaff, db, readCode, removeUser, sql, staffSignIn } from "./helpers";

test("customer signs in with an emailed code, then signs out", async ({ page }) => {
  const email = `e2e-${randomUUID().slice(0, 8)}@test.local`;
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
  await page.getByLabel("Email address").fill("nonsense");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  const code = await readCode(email);
  await page.getByLabel("6-digit code").fill(code === "000000" ? "111111" : "000000");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("That code is wrong")).toBeVisible();
  await page.getByLabel("6-digit code").fill(code);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
  // A customer session must not open the admin panel.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  const id = data.users.find((u) => u.email === email)?.id;
  if (id) removeUser(id);
});

test("the link in a sign-in email works once, in the same browser only", async ({ page, browser }) => {
  const email = `e2e-${randomUUID().slice(0, 8)}@test.local`;
  await page.goto("/login?next=/account/addresses");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByRole("heading", { name: "Check your messages" })).toBeVisible();
  const [id, token] = sql(`select u.id, t.token_hash from auth.one_time_tokens t join auth.users u on u.id = t.user_id where u.email = '${email}'`).split("|");
  try {
    const back = encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?lang=en&next=/account/addresses`);
    const link = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/verify?token=${token}&type=magiclink&redirect_to=${back}`;
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "Addresses" })).toBeVisible();
    const other = await browser.newPage();
    await other.goto(link);
    await expect(other.getByText("That sign-in link has expired")).toBeVisible();
  } finally { removeUser(id); }
});

test("a crafted next link cannot leave the site", async ({ page }) => {
  const email = `e2e-${randomUUID().slice(0, 8)}@test.local`;
  await page.goto("/login?next=//example.com");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill(await readCode(email));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/account$/);
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  const id = data.users.find((u) => u.email === email)?.id;
  if (id) removeUser(id);
});

test("signed-out visitors are sent to staff sign-in", async ({ page }) => {
  for (const path of ["/admin", "/admin/staff", "/admin/settings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("Staff are blocked from Owner pages; an Owner is not", async ({ browser }) => {
  const [staff, owner] = await Promise.all([createStaff("staff"), createStaff("owner")]);
  try {
    const a = await browser.newPage();
    await staffSignIn(a, staff);
    await expect(a.getByRole("heading", { name: "Overview" })).toBeVisible();
    await expect(a.getByRole("link", { name: "Staff" })).toHaveCount(0);
    for (const path of ["/admin/staff", "/admin/settings"]) {
      await a.goto(path);
      await expect(a.getByRole("heading", { name: "Your role can't open that page" })).toBeVisible();
      await expect(a.getByText(owner.email)).toHaveCount(0);
    }
    // Deactivating someone cuts them off on the next request, not when their session ends.
    await db.from("staff_members").update({ active: false }).eq("user_id", staff.id);
    await a.goto("/admin");
    await expect(a).toHaveURL(/\/admin\/login$/);

    const b = await browser.newPage();
    await staffSignIn(b, owner);
    await b.getByRole("link", { name: "Staff" }).click();
    await expect(b.getByRole("rowheader", { name: "Test owner" }).first()).toBeVisible();
  } finally {
    removeUser(staff.id);
    removeUser(owner.id);
  }
});

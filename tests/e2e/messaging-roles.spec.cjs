const { test, expect } = require("@playwright/test");

const roles = [
  { key: "ADMIN", label: "Admin", canCreateGroups: true, canPublishAnnouncements: true, canSeeTickets: true },
  // Use an ordinary Teacher account, not the Head Teacher account.
  { key: "TEACHER", label: "Teacher", canCreateGroups: true, canPublishAnnouncements: false, canSeeTickets: false },
  { key: "PARENT", label: "Parent", canCreateGroups: false, canPublishAnnouncements: false, canSeeTickets: false },
  { key: "BURSAR", label: "Bursar", canCreateGroups: false, canPublishAnnouncements: false, canSeeTickets: false },
  { key: "OTHER_STAFF", label: "Other Staff", canCreateGroups: false, canPublishAnnouncements: false, canSeeTickets: false },
];

function credentials(role) {
  const email = process.env[`E2E_${role.key}_EMAIL`];
  const password = process.env[`E2E_${role.key}_PASSWORD`];
  if (!email || !password) {
    throw new Error(`Missing E2E_${role.key}_EMAIL or E2E_${role.key}_PASSWORD secret`);
  }
  return { email, password };
}

async function signIn(page, role) {
  const { email, password } = credentials(role);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/messages(?:$|[/?#])/);
  await expect(page.getByRole("heading", { name: "Communication" })).toBeVisible();
}

for (const role of roles) {
  test.describe(`${role.label} messaging integration`, () => {
    test("signs in to the shared inbox and opens every inbox view", async ({ page }) => {
      await signIn(page, role);

      for (const view of [
        { name: "All", heading: "Chats" },
        { name: "Unread", heading: "Unread messages" },
        { name: "Groups", heading: "Your groups" },
        { name: "Announcements", heading: "Announcements" },
        { name: "Media", heading: "Shared media" },
        { name: "Archived", heading: "Archived chats" },
        { name: "Contacts", heading: "Your contacts" },
      ]) {
        await page.getByRole("link", { name: new RegExp(`^${view.name}(?: · \\d+)?$`) }).click();
        await expect(page.getByRole("heading", { name: view.heading })).toBeVisible();
      }
    });

    test("enforces role-specific messaging controls in the real UI", async ({ page }) => {
      await signIn(page, role);

      const ticketsTab = page.getByRole("link", { name: /^Tickets(?: · \\d+)?$/ });
      if (role.canSeeTickets) await expect(ticketsTab).toBeVisible();
      else await expect(ticketsTab).toHaveCount(0);

      await page.getByRole("link", { name: /^Groups(?: · \\d+)?$/ }).click();
      const createGroup = page.getByText("Create a group", { exact: true });
      if (role.canCreateGroups) await expect(createGroup).toBeVisible();
      else await expect(createGroup).toHaveCount(0);

      const announcementComposer = page.getByText("School announcement", { exact: true });
      if (role.canPublishAnnouncements) {
        await expect(announcementComposer).toBeVisible();
        await expect(page.getByPlaceholder("Announcement title")).toBeVisible();
        await expect(page.getByPlaceholder("Write the announcement…")).toBeVisible();
      } else {
        await expect(announcementComposer).toHaveCount(0);
      }
    });
  });
}

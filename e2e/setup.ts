import { expect } from "@playwright/test";
import { people, type Person, state, test as setup } from "./helpers";

for (const [person, phone] of Object.entries(people)) {
  setup(`${person} signs in`, async ({ page }) => {
    await page.goto("/en/login");
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel("6-digit code").fill("١٢٣٤٥٦");
    await page.getByRole("button", { name: "Continue" }).click();
    const start = { owner: "/en/dashboard", manager: "/en/dashboard", dispatcher: "/en/dashboard", laundry: "/en/floor", rider: "/en/no-access", customer: "/en/track" }[person as Person];
    await expect(page).toHaveURL(new RegExp(`${start}$`));
    await page.context().storageState({ path: state(person as Person) });
  });
}

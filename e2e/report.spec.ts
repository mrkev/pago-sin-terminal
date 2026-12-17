import { expect, test } from "@playwright/test";

const CLABE = "012180000000000002";

test("a payment page links to its report form", async ({ page }) => {
  await page.goto(`/c/${CLABE}?n=Ana%20L%C3%B3pez`);
  await page.getByRole("link", { name: "Reportar esta página" }).click();

  await expect(page).toHaveURL(`/reportar?c=${CLABE}`);
  await expect(
    page.getByRole("heading", { name: "Reportar una página" }),
  ).toBeVisible();
  await expect(page.getByText("CLABE 0121 8000 0000 0000 02")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(3);
  // The field for bots is hidden from assistive tech (and off screen).
  await expect(page.getByRole("textbox", { name: "Sitio web" })).toHaveCount(0);
});

test("the report form needs a reason", async ({ page }) => {
  await page.goto(`/reportar?c=${CLABE}`);
  await page.getByRole("button", { name: "Enviar reporte" }).click();
  // The browser blocks the submit: nothing was sent.
  await expect(page.getByText("Gracias, recibimos tu reporte")).toBeHidden();
  await expect(
    page.getByRole("radio", { name: /era un fraude/ }),
  ).toBeFocused();
});

test("reporting something that isn't a page is a 404", async ({ page }) => {
  const response = await page.goto("/reportar?c=123");
  expect(response?.status()).toBe(404);
});

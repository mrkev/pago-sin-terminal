import { expect, test } from "@playwright/test";

// A valid CLABE (BBVA) and card, used across the tests.
const CLABE = "012180000000000002";
const CARD = "5555555555554444";

test("the landing page leads to the editor", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /Tu CLABE en un QR/ }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: /Crear mi página/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/crear$/);
  await expect(page.getByLabel("CLABE o tarjeta de débito")).toBeVisible();
});

test("the editor rejects a wrong CLABE", async ({ page }) => {
  await page.goto("/crear");
  await page.getByLabel("CLABE o tarjeta de débito").fill("012180000000000003");
  await page.getByLabel("Nombre del beneficiario").fill("Ana López");
  await page.getByRole("button", { name: "Código QR" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(
    page.getByText("Esta CLABE no es válida, revisa los dígitos"),
  ).toBeVisible();
});

test("a free link shows the payment details", async ({ page, context }) => {
  await page.goto("/crear");
  await page.getByLabel("Encabezado").fill("Tacos Ana");
  await page.getByLabel("CLABE o tarjeta de débito").fill(CLABE);
  await page.getByLabel("Nombre del beneficiario").fill("Ana López");
  await page.getByRole("button", { name: "Código QR" }).click();

  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Tu código QR" }),
  ).toBeVisible();
  await expect(dialog.locator("svg").first()).toBeVisible();

  // The page the QR opens.
  const [payment] = await Promise.all([
    context.waitForEvent("page"),
    dialog.getByRole("link", { name: "Ver página" }).click(),
  ]);
  await expect(payment).toHaveURL(new RegExp(`/c/${CLABE}\\?`));
  await expect(
    payment.getByRole("heading", { level: 1, name: "Tacos Ana" }),
  ).toBeVisible();
  await expect(payment.getByText("Ana López")).toBeVisible();
  await expect(payment.getByText("BBVA México")).toBeVisible();
  await expect(payment.getByText("0121 8000 0000 0000 02")).toBeVisible();
});

test("the printable sign fits one page", async ({ page, context }) => {
  await page.goto("/crear");
  await page.getByLabel("CLABE o tarjeta de débito").fill(CARD);
  await page
    .getByLabel("Banco de tu tarjeta")
    .selectOption({ label: "Banorte" });
  await page.getByLabel("Nombre del beneficiario").fill("Ana López");
  await page.getByRole("button", { name: "Código QR" }).click();

  const [sign] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("link", { name: "Imprimir letrero" }).click(),
  ]);
  await expect(sign.getByText("Paga por transferencia")).toBeVisible();
  await expect(sign.getByText("Tarjeta de débito")).toBeVisible();
  await expect(sign.getByText("Banorte")).toBeVisible();
  await expect(sign.getByRole("button", { name: /Imprimir/ })).toBeVisible();

  const pdf = await sign.pdf({ format: "Letter", preferCSSPageSize: true });
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
  expect(pages).toHaveLength(1);
});

test("a free link with bad data explains it", async ({ page }) => {
  await page.goto(`/c/${CLABE}?w=123`);
  await expect(page.getByText("Este enlace no funciona")).toBeVisible();
});

test("the example page is reachable", async ({ page }) => {
  await page.goto("/ejemplo");
  await expect(page).toHaveURL(/\/cafe-ejemplar$/);
  await expect(page.getByText("Página de ejemplo")).toBeVisible();
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { confirmCode, fillGateway, registerCustomer } from "./admin-session";

/** Cliente nuevo con un producto en el carrito, en el checkout con recojo en tienda y «Pago seguro» abierto. */
async function openGateway(page: Page) {
  await registerCustomer(page);
  await page.goto("/producto/memoria-ram-ddr4-16-gb");
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await expect(page.getByText(/se agregó al carrito/)).toBeVisible();
  await page.goto("/checkout");
  await page.getByRole("radio", { name: "Recojo en tienda" }).check();
  await page.getByRole("radio", { name: /Pago seguro/ }).check();
  await page.getByRole("button", { name: "Continuar al pago seguro" }).click();
  const dialog = page.getByRole("dialog", { name: "Pago seguro" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe("HU-70 a HU-76: pasarela de pago de prueba", () => {
  test("HU-70, HU-71, HU-72, HU-73, HU-74, HU-76: tarjeta, cuotas, verificación y comprobante", async ({ page }) => {
    const dialog = await openGateway(page);

    await fillGateway(page, { number: "4111 1111 1111 1111" });
    await expect(dialog.getByRole("alert").filter({ hasText: "usa una tarjeta de prueba" })).toBeVisible();

    await dialog.getByLabel("Número de tarjeta").fill("4009 1753 3280 6176");
    await expect(dialog.getByText("Visa", { exact: true })).toBeVisible();
    await dialog.getByLabel("Cuotas (sin intereses)").selectOption("3");
    await fillGateway(page);

    const code = await dialog.getByTestId("codigo-prueba").innerText();
    await dialog.getByLabel("Código de verificación").fill(code === "000000" ? "111111" : "000000");
    await dialog.getByRole("button", { name: "Confirmar pago" }).click();
    await expect(dialog.getByRole("alert").filter({ hasText: "2 intentos" })).toBeVisible();
    await confirmCode(page);

    await expect(page).toHaveURL(/\/pedido\/RC-\d{6}\/confirmacion/);
    await expect(page.getByText("Pagado")).toBeVisible();
    await expect(page.getByText(/Visa •••• 6176 · 3 cuotas · Operación OP-\d{6}/)).toBeVisible();
  });

  test("HU-74: «Cancelar» en la verificación vuelve al pago sin cobrar", async ({ page }) => {
    const dialog = await openGateway(page);
    await fillGateway(page);
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/checkout/);
    await expect(page.getByRole("link", { name: /Carrito, 1 unidad/ })).toBeVisible();
  });

  test("HU-75: Yape dentro de la pasarela deja el pedido Pendiente de pago", async ({ page }) => {
    const dialog = await openGateway(page);
    await dialog.getByRole("radio", { name: "Yape" }).check();
    await dialog.getByLabel("Celular con Yape").fill("912345678");
    await dialog.getByLabel("Código de aprobación").fill("123456");
    await dialog.getByRole("button", { name: /^Yapear/ }).click();
    await expect(page).toHaveURL(/confirmacion/);
    await expect(page.getByText("Pendiente de pago")).toBeVisible();
  });

  test("SC-005, HU-70: el diálogo no tiene violaciones AA y se usa con teclado", async ({ page }) => {
    const dialog = await openGateway(page);
    const result = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
    await dialog.getByRole("button", { name: /^Pagar S\// }).press("Enter");
    await expect(dialog.getByLabel("Número de tarjeta")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

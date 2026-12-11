import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { adminCookies, registerCustomer, unique } from "./admin-session";

const SLUG = "memoria-ram-ddr4-16-gb";
const NAME = "Memoria RAM DDR4 16 GB";

async function adminPage(browser: Browser) {
  const context = await browser.newContext({ baseURL: "http://localhost:4173" });
  await context.addCookies(await adminCookies(browser));
  return context.newPage();
}

/** El administrador crea un cajero en el local principal y devuelve su correo y nombre. */
async function createCashier(admin: Page) {
  const email = `${unique("caja")}@rcube.pe`;
  await admin.goto("/admin/personal");
  await admin.getByRole("button", { name: "Crear cuenta" }).first().click();
  const dialog = admin.getByRole("dialog", { name: "Crear cuenta" });
  await dialog.getByLabel("Nombre").fill("Cajera E2E");
  await dialog.getByLabel("Correo").fill(email);
  await dialog.getByLabel("Contraseña").fill("clave-e2e-123");
  await dialog.getByLabel("Local").selectOption({ label: "R Cube Lince" });
  await dialog.getByRole("button", { name: "Guardar cuenta" }).click();
  await expect(dialog).toBeHidden();
  return email;
}

async function signInCashier(page: Page, email: string) {
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("clave-e2e-123");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/caja$/);
}

const violations = async (page: Page, selector: string) =>
  (await new AxeBuilder({ page }).include(selector).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`,
  );

test.describe("HU-77 a HU-88: locales y punto de venta", () => {
  test("HU-80, HU-81, HU-82, HU-83, HU-84, HU-85, HU-86, HU-87: de la cuenta del cajero al reporte", async ({ page, browser }) => {
    const admin = await adminPage(browser);
    const email = await createCashier(admin);

    await signInCashier(page, email);
    await page.getByLabel("Efectivo inicial (S/)").fill("100");
    await page.getByRole("button", { name: "Abrir caja" }).click();

    await page.getByLabel("Buscar por nombre o SKU").fill("Memoria RAM");
    await page.getByRole("button", { name: `Agregar ${NAME}` }).click();
    await page.getByLabel("Comprobante").selectOption("factura");
    await page.getByLabel("RUC").fill("20600000013");
    await page.getByLabel("Razón social").fill("Empresa E2E S.A.C.");
    await page.getByLabel("Dirección fiscal").fill("Av. Uno 123, Lima");
    await page.getByLabel("Monto recibido (S/)").fill("1000");
    expect(await violations(page, "main")).toEqual([]);
    await page.getByRole("button", { name: /^Cobrar S\// }).press("Enter");

    await expect(page).toHaveURL(/\/caja\/ventas\//);
    const receipt = page.getByRole("article", { name: "Comprobante" });
    await expect(receipt.getByRole("heading", { name: /Factura F001-\d{8}/ })).toBeVisible();
    await expect(receipt.getByText(/^SON: /)).toBeVisible();
    await expect(receipt.getByRole("img", { name: "Código QR del comprobante" })).toBeVisible();
    await expect(receipt.getByText("Documento de prueba sin validez tributaria")).toBeVisible();
    await page.getByRole("radio", { name: "A4" }).check();
    expect(await violations(page, "main")).toEqual([]);
    const number = (await receipt.getByRole("heading").innerText()).split(" ").at(-1)!;

    await page.getByRole("link", { name: "Nueva venta" }).click();
    await page.getByRole("button", { name: "Cerrar caja" }).click();
    const close = page.getByRole("dialog", { name: "Cerrar caja" });
    await close.getByLabel("Efectivo contado (S/)").fill("100");
    await close.getByRole("button", { name: "Confirmar cierre" }).click();
    await expect(page.getByRole("heading", { name: "Abrir caja" })).toBeVisible();

    await admin.goto("/admin/ventas");
    await expect(admin.getByRole("cell", { name: number, exact: false }).first()).toBeVisible();
    await admin.context().close();
  });

  test("HU-77, HU-78, HU-88: un local nuevo, su stock y el recojo del cliente", async ({ page, browser }) => {
    const admin = await adminPage(browser);
    const name = `Local ${unique()}`;
    await admin.goto("/admin/locales");
    await admin.getByRole("button", { name: "Crear local" }).click();
    const dialog = admin.getByRole("dialog", { name: "Crear local" });
    await dialog.getByLabel("Nombre").fill(name);
    await dialog.getByLabel("Dirección").fill("Av. Dos 200");
    await dialog.getByLabel("Distrito").fill("Surco");
    await dialog.getByLabel("Horario").fill("Todos los días");
    await dialog.getByLabel("Teléfono (9 dígitos)").fill("987000444");
    await dialog.getByRole("button", { name: "Guardar local" }).click();
    await expect(admin.getByRole("cell", { name, exact: true })).toBeVisible();

    // Se entra directo a la ficha: con el catálogo lleno, el producto no está en la primera página de la lista.
    await admin.goto(`/admin/productos/prod-${SLUG}`);
    await admin.getByLabel("Local del ajuste").selectOption({ label: name });
    await admin.getByLabel("Cantidad (+ entra, − sale)").fill("3");
    await admin.getByLabel("Motivo").fill("Reposición e2e");
    await admin.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(admin.getByRole("columnheader", { name })).toBeVisible();

    await registerCustomer(page);
    await page.goto(`/producto/${SLUG}`);
    await expect(page.getByText(/Disponible en \d+ locales/)).toBeVisible();
    await page.getByRole("button", { name: "Agregar al carrito" }).click();
    await expect(page.getByText(/se agregó al carrito/)).toBeVisible();
    await page.goto("/checkout");
    await page.getByRole("radio", { name: "Recojo en tienda" }).check();
    await page.getByRole("radio", { name: new RegExp(name) }).check();
    await page.getByRole("radio", { name: /Transferencia/ }).check();
    await page.getByRole("button", { name: /^Confirmar pedido/ }).click();
    await expect(page).toHaveURL(/confirmacion/);
    await expect(page.getByText(new RegExp(`Recojo en tienda: ${name}`))).toBeVisible();
    await admin.context().close();
  });
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { adminCookies, unique } from "./admin-session";

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

const sinViolaciones = async (page: Page) => expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);

test("HU-89: la portada enlaza las categorías nuevas y cada una lista sus productos", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Smartwatches", "Audio", "Monitores", "PC de escritorio"])
    await expect(page.getByRole("link", { name }).first()).toBeVisible();
  await page.goto("/catalogo?category=audio");
  for (const name of ["Sony WH-1000XM3", "Apple AirPods Pro", "JBL Charge 4"])
    await expect(page.getByRole("heading", { name })).toBeVisible();
});

test("HU-90: la ficha se agrupa por secciones y un accesorio usa una sola lista", async ({ page }) => {
  await page.goto("/producto/iphone-15-pro-256-gb");
  for (const name of ["Pantalla", "Rendimiento", "Cámaras", "Batería"])
    await expect(page.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
  await sinDesborde(page);
  await sinViolaciones(page);

  await page.goto("/producto/pasta-termica-4-g");
  await expect(page.getByRole("heading", { name: "Especificaciones" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Otras características" })).toHaveCount(0);
});

test("HU-91: el administrador carga la ficha con la plantilla de la categoría", async ({ page, browser }) => {
  await page.context().addCookies(await adminCookies(browser));
  const name = unique("Monitor ficha ");
  await page.goto("/admin/productos/nuevo");
  await page.getByLabel("Categoría").selectOption({ label: "Monitores" });
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Precio (S/, con IGV)").fill("500.00");
  await page.getByLabel("Resolución").fill("4K");
  await page.getByRole("button", { name: "Agregar especificación" }).click();
  await page.getByLabel("Nombre 1").fill("Color");
  await page.getByLabel("Valor 1").fill("Negro");
  await sinDesborde(page);
  await sinViolaciones(page);

  // Al cambiar de categoría no se pierde lo escrito.
  await page.getByLabel("Categoría").selectOption({ label: "Audio" });
  await page.getByLabel("Categoría").selectOption({ label: "Monitores" });
  await expect(page.getByLabel("Resolución")).toHaveValue("4K");

  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page).toHaveURL(/\/admin\/productos\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Resolución")).toHaveValue("4K");

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  await page.goto(`/producto/${slug}`);
  await expect(page.getByRole("heading", { level: 3, name: "Pantalla", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Otras características" })).toBeVisible();
});

import { expect, test } from "@playwright/test";

test.describe("HU-25: tema claro y oscuro", () => {
  test("HU-25: sigue al sistema, cambia con el interruptor y recuerda sin parpadeo", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/dark/);

    const toggle = page.getByRole("button", { name: "Tema oscuro" });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await toggle.click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // Registra cada cambio de la clase desde el primer instante de la carga.
    await page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { __clases: string[] }).__clases = seen;
      new MutationObserver(() => seen.push(document.documentElement.className)).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      seen.push(document.documentElement.className);
    });
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    const history = await page.evaluate(() => (window as unknown as { __clases: string[] }).__clases);
    expect(history.some((c) => c.includes("dark"))).toBe(false);

    await page.getByRole("button", { name: "Tema oscuro" }).click();
    await page.goto("/catalogo");
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("HU-25: el nuevo tema se expande en círculo desde el interruptor", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.goto("/");
    // Cuenta las transiciones de vista que abre el interruptor.
    await page.evaluate(() => {
      const w = window as unknown as { __transiciones: number };
      w.__transiciones = 0;
      const original = document.startViewTransition.bind(document);
      document.startViewTransition = ((cb: () => void) => {
        w.__transiciones++;
        return original(cb);
      }) as typeof document.startViewTransition;
    });
    await page.getByRole("button", { name: "Tema oscuro" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    expect(await page.evaluate(() => (window as unknown as { __transiciones: number }).__transiciones)).toBe(1);
  });

  test("HU-25: la elección se guarda en el clic, sin esperar a la animación", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.goto("/");
    // Lee lo guardado en la misma tarea del clic: quien navega enseguida no debe perder su elección.
    const saved = await page.getByRole("button", { name: "Tema oscuro" }).evaluate((button: HTMLButtonElement) => {
      button.click();
      return localStorage.getItem("tema");
    });
    expect(saved).toBe("oscuro");
  });

  test("HU-25: con «reducir movimiento» el tema cambia al instante, sin animación", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/");
    await page.evaluate(() => {
      const w = window as unknown as { __transiciones: number };
      w.__transiciones = 0;
      document.startViewTransition = (() => {
        w.__transiciones++;
        throw new Error("no debía animarse");
      }) as typeof document.startViewTransition;
    });
    await page.getByRole("button", { name: "Tema oscuro" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    expect(await page.evaluate(() => (window as unknown as { __transiciones: number }).__transiciones)).toBe(0);
  });
});

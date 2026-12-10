import { expect, test, type Page } from "@playwright/test";
import { registerCustomer, technicianCookies } from "./admin-session";

/** Cambia el estado desde el detalle del taller y espera a verlo en la línea de tiempo. */
async function workshopAction(page: Page, button: string, status: string) {
  await page.getByRole("button", { name: button }).click();
  await expect(page.getByTestId("estado-reparacion")).toHaveText(status);
}

test.describe("HU-61 a HU-69: servicio técnico", () => {
  test("HU-61 a HU-69: solicitud, consulta, cotización, aprobación, pago, entrega y garantía", async ({ page, browser }) => {
    test.setTimeout(120_000);
    await registerCustomer(page);

    // HU-61: solicitud con código de seguimiento.
    await page.goto("/");
    await page.getByRole("link", { name: "Servicio técnico" }).first().click();
    await expect(page.getByRole("heading", { name: "Servicio técnico", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page.getByText("El DNI tiene 8 dígitos.")).toBeVisible();
    await page.getByLabel("Tipo de equipo").selectOption("celular");
    await page.getByLabel("Marca").fill("Samsung");
    await page.getByLabel("Modelo").fill("Galaxy S23");
    await page.getByLabel("¿Qué le pasa al equipo?").fill("No carga la batería desde ayer.");
    await page.getByLabel("DNI del titular").fill("45879632");
    await page.getByLabel("Local donde lo dejas").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page.getByRole("heading", { name: "Solicitud enviada" })).toBeVisible();
    const code = (await page.getByTestId("codigo-reparacion").textContent())!.trim();
    expect(code).toMatch(/^RS-\d{6}$/);

    // HU-62: consulta sin sesión, con dato errado y correcto, en menos de 2 segundos (SC-002).
    const visitor = await browser.newContext();
    const vp = await visitor.newPage();
    await vp.goto("/servicio-tecnico/consulta");
    await vp.getByLabel("Código").fill(code);
    await vp.getByLabel("DNI o correo").fill("11111111");
    await vp.getByRole("button", { name: "Consultar" }).click();
    await expect(vp.getByText("No encontramos una reparación con esos datos.")).toBeVisible();
    await vp.getByLabel("DNI o correo").fill("45879632");
    await vp.getByRole("button", { name: "Consultar" }).click();
    await expect(vp.getByTestId("estado-reparacion")).toHaveText("Solicitada", { timeout: 2000 });

    // HU-66, HU-63: el técnico solo ve reparaciones, asigna y mueve los estados.
    const workshop = await browser.newContext();
    await workshop.addCookies(await technicianCookies(browser));
    const tp = await workshop.newPage();
    await tp.goto("/admin/productos");
    await expect(tp.getByRole("heading", { name: "No tienes permiso para entrar al panel" })).toBeVisible();
    await tp.goto(`/admin/reparaciones/${code}`);
    await expect(tp.getByRole("heading", { name: `Reparación ${code}` })).toBeVisible();
    await tp.getByLabel("Técnico asignado").selectOption({ label: "Técnico R Cube" });
    await expect(tp.getByText("Técnico asignado.")).toBeVisible();
    await workshopAction(tp, "Marcar como recibida", "Recibida");
    await workshopAction(tp, "Pasar a diagnóstico", "En diagnóstico");

    // HU-64: diagnóstico y cotización con un repuesto y mano de obra.
    await tp.getByLabel("Diagnóstico").fill("El puerto de carga está dañado y se debe reemplazar.");
    await tp.getByLabel("Repuesto").selectOption("prod-pasta-termica-4-g");
    await tp.getByRole("button", { name: "Agregar repuesto" }).click();
    await tp.getByLabel("Mano de obra (S/)").fill("80");
    await tp.getByLabel("Plazo estimado (días)").fill("3");
    await workshopAction(tp, "Enviar cotización", "Cotizada");

    // HU-69, HU-65: el cliente recibe el aviso, ve la cotización y la aprueba.
    await page.goto("/avisos");
    await page.getByRole("link", { name: new RegExp(`Tu reparación ${code} está Cotizada`) }).click();
    await expect(page.getByRole("heading", { name: `Reparación ${code}` })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cotización" })).toBeVisible();
    await page.getByRole("button", { name: "Aprobar cotización" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Aprobar" }).click();
    await expect(page.getByTestId("estado-reparacion")).toHaveText("Aprobada");
    // Ya decidida, el descuento deja de ser condicional.
    await expect(page.getByText("Descuento del diagnóstico", { exact: true })).toBeVisible();

    await tp.reload();
    await workshopAction(tp, "Pasar a En reparación", "En reparación");
    await workshopAction(tp, "Marcar lista para recoger", "Lista para recoger");

    // HU-67: pago con la tarjeta de prueba.
    await page.reload();
    await page.getByLabel("Número de tarjeta").fill("4111 1111 1111 1111");
    await page.getByLabel("Mes").fill("12");
    await page.getByLabel("Año").fill("2030");
    await page.getByLabel("CVV").fill("123");
    await page.getByRole("button", { name: /^Pagar S\// }).click();
    await expect(page.getByText(/Pagado con tarjeta terminada en 1111/)).toBeVisible();

    // HU-68: entrega con garantía de 90 días.
    await tp.reload();
    await tp.getByRole("button", { name: "Entregar equipo" }).click();
    await tp.getByRole("dialog").getByRole("button", { name: "Entregar" }).click();
    await expect(tp.getByTestId("estado-reparacion")).toHaveText("Entregada");
    await page.reload();
    await expect(page.getByText(/Garantía hasta el/)).toBeVisible();
    await page.goto("/reparaciones");
    await expect(page.getByRole("link", { name: new RegExp(code) })).toBeVisible();

    await visitor.close();
    await workshop.close();
  });
});

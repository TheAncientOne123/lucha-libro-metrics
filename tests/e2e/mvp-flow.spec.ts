import { expect, test } from "@playwright/test";

test("flujo MVP completo y protección de administración", async ({ page }) => {
  const adminUsername = process.env.SEED_ADMIN_USERNAME || "admin";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin-development-2026";
  const username = `lector_${Date.now()}`;
  const password = "reader-e2e-password";
  const title = `Historia E2E ${Date.now()}`;

  await page.goto("/login");
  await page.getByLabel("Usuario").fill(adminUsername);
  await page.getByLabel("Contraseña").fill(adminPassword);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/admin\/dashboard/);

  await page.goto("/admin/users/new");
  await page.getByLabel("Nombre").fill("Lector E2E");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Contraseña inicial").fill(password);
  await page.getByRole("button", { name: "Crear lector" }).click();
  await expect(page).toHaveURL(/\/admin\/users\?created=1$/);

  await page.goto("/admin/stories/new");
  await page.getByLabel("Título").fill(title);
  await page.getByLabel("Palabra 1").fill("faro");
  await page.getByLabel("Palabra 2").fill("taza");
  await page.getByLabel("Emoción").fill("curiosidad");
  await page.getByLabel("Texto completo").fill("Una historia creada para comprobar el flujo completo del MVP.");
  await page.getByLabel("Persona que proporcionó las palabras").fill(`@${username}`);
  await page.getByRole("option", { name: `@${username} — Lector E2E` }).click();
  await page.getByRole("button", { name: "Crear historia" }).click();
  await expect(page).toHaveURL(/\/admin\/stories\/(HIS-\d+)\/edit/);
  const storyCode = page.url().match(/(HIS-\d+)/)?.[1];
  expect(storyCode).toBeTruthy();
  await page.getByRole("button", { name: "Publicar" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await page.getByLabel("Usuario").fill(username);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  const storyCard = page.getByRole("heading", { name: title }).locator("..");
  await storyCard.getByRole("link", { name: "Leer historia" }).click();
  await expect(page).toHaveURL(new RegExp(`/stories/${storyCode}$`));
  for (const field of ["overallRating", "clarityRating", "interestRating", "wordIntegrationRating", "emotionClarityRating"]) await page.locator(`input[name="${field}"][value="4"]`).check({ force: true });
  await page.getByText("Risa", { exact: true }).click();
  await page.getByLabel("¿Qué fue lo que más te gustó?").fill("El cierre.");
  await page.getByRole("button", { name: "Enviar retroalimentación" }).click();
  await expect(page.getByText("Tu retroalimentación se guardó correctamente.")).toBeVisible();
  await page.getByRole("button", { name: "Salir" }).click();

  await page.getByLabel("Usuario").fill(username);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/stories/);
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/stories/);
  await page.getByRole("button", { name: "Salir" }).click();

  await page.getByLabel("Usuario").fill(adminUsername);
  await page.getByLabel("Contraseña").fill(adminPassword);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/admin\/dashboard/);
  await page.goto("/admin/feedback");
  await page.getByTestId("filter-userId").locator("summary").click();
  await page.getByLabel("Filtrar Lector").selectOption({ label: `Lector E2E (@${username})` });
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByTestId("filter-interest").locator("summary").click();
  await page.getByLabel("Filtrar Interés").selectOption("4");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByTestId("filter-reaction").locator("summary").click();
  await page.getByLabel("Filtrar Reacciones").selectOption({ label: "Risa" });
  await expect(page.locator("tbody tr")).toHaveCount(1);

  await page.goto("/admin/analytics");
  await page.getByTestId("filter-userId").locator("summary").click();
  await page.getByLabel("Filtrar Lector").selectOption({ label: `Lector E2E (@${username})` });
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByTestId("filter-interest").locator("summary").click();
  await page.getByLabel("Filtrar Interés").selectOption("4");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByTestId("filter-reaction").locator("summary").click();
  await page.getByLabel("Filtrar Reacción frecuente").selectOption({ label: "Risa" });
  await expect(page.locator("tbody tr")).toHaveCount(1);

  await page.goto(`/admin/stories/${storyCode}/analytics`);
  await expect(page.getByRole("heading", { name: /Evaluaron/ }).locator("..").getByText("Lector E2E").first()).toBeVisible();
  const response = await page.request.get("/api/admin/exports/story-feedback-dataset");
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["content-type"]).toContain("text/csv");
});

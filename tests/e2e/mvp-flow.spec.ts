import { expect, test } from "@playwright/test";

test("flujo de petición, historia y comentarios compartidos", async ({ page }) => {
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
  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await page.getByLabel("Usuario").fill(username);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.goto("/profile");
  await page.getByLabel("Cielo").check();
  await page.getByRole("button", { name: "Guardar color" }).click();
  await expect(page.getByText("Color actualizado.")).toBeVisible();
  await page.getByRole("link", { name: "Pedir historia" }).click();
  await page.getByLabel("Lugar").fill("Faro");
  await page.getByLabel("Objeto").fill("Taza");
  await page.getByLabel("Emoción").fill("curiosidad");
  await page.getByRole("button", { name: "Enviar petición" }).click();
  await expect(page).toHaveURL(/\/requests\?sent=1$/);
  await expect(page.getByText("Tu petición fue enviada.")).toBeVisible();
  await page.getByRole("button", { name: "Salir" }).click();

  await page.getByLabel("Usuario").fill(adminUsername);
  await page.getByLabel("Contraseña").fill(adminPassword);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.goto("/admin/requests");
  const requestCard = page.getByRole("article").filter({ hasText: `@${username}` });
  await requestCard.getByRole("link", { name: "Escribir esta historia" }).click();
  await expect(page.getByLabel("Lugar")).toHaveValue("Faro");
  await expect(page.getByLabel("Objeto")).toHaveValue("Taza");
  await expect(page.getByLabel("Emoción")).toHaveValue("curiosidad");
  await expect(page.getByText(`@${username} — Lector E2E`)).toBeVisible();
  await page.getByLabel("Título").fill(title);
  await page.getByLabel("Texto completo").fill("Una historia creada para comprobar el flujo completo de peticiones y comentarios compartidos.");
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
  await expect(storyCard).toHaveAttribute("data-profile-color", "SKY");
  await storyCard.getByRole("link", { name: "Leer y comentar" }).click();
  await expect(page).toHaveURL(new RegExp(`/stories/${storyCode}$`));
  await expect(page.getByText("Lugar: Faro")).toBeVisible();
  await expect(page.getByText(`@${username}`, { exact: true })).toBeVisible();
  await page.getByLabel("Tu comentario").fill("La imagen inicial orienta muy bien la lectura. Como mejora, desarrollaría un poco más la decisión final del personaje.");
  await page.getByRole("button", { name: "Publicar comentario" }).click();
  await expect(page.getByText("Tu comentario se publicó correctamente.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Conversación" }).locator("..").getByText("Lector E2E")).toBeVisible();
  await page.getByRole("button", { name: "Salir" }).click();

  await page.getByLabel("Usuario").fill(adminUsername);
  await page.getByLabel("Contraseña").fill(adminPassword);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.goto("/admin/feedback");
  await page.getByTestId("filter-userId").locator("summary").click();
  await page.getByLabel("Filtrar Lector").selectOption({ label: `Lector E2E (@${username})` });
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.goto(`/admin/stories/${storyCode}/analytics`);
  await expect(page.getByText(`@${username}`, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Comentaron/ }).locator("..").getByText("Lector E2E").first()).toBeVisible();
  const commentsResponse = await page.request.get("/api/admin/exports/comments");
  expect(commentsResponse.ok()).toBeTruthy();
  const requestsResponse = await page.request.get("/api/admin/exports/story-requests");
  expect(requestsResponse.ok()).toBeTruthy();
});

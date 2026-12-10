import { test, expect, type Page } from '@playwright/test';

/**
 * Registro completo de cada tipo de usuario: llena el wizard real del frontend y verifica que el backend
 * responda 201 Created. Requiere la API levantada y el frontend sin Firebase configurado (camino de
 * desarrollo con token de prueba): con Firebase activo el primer paso es "Creá tu cuenta" y hace falta
 * una cuenta real, que estos tests no crean.
 *
 * Desde el recorte del registro, el wizard pide solo nombre, apellido y ubicación: documento, WhatsApp,
 * actividad, superficie, matrícula y especialidad se completan después desde el perfil.
 */

const person = (n: number) => ({ firstName: 'Test', lastName: `Usuario${n}` });

async function fillProfile(page: Page, n: number, province: string) {
  const { firstName, lastName } = person(n);
  await page.getByLabel('Nombre', { exact: true }).fill(firstName);
  await page.getByLabel('Apellido', { exact: true }).fill(lastName);
  await page.getByLabel('Provincia / Región').selectOption({ label: province });
  await page.getByLabel('Ciudad / Localidad').selectOption({ index: 1 });

  // La credencial de la derecha refleja lo que se escribe.
  await expect(page.getByText(`${firstName} ${lastName}`)).toBeVisible();
}

const flows = [
  { kind: 'producer', index: 1, province: 'Buenos Aires', heading: /Dónde está tu campo/ },
  { kind: 'agronomist', index: 2, province: 'Córdoba', heading: /Desde dónde trabajás/ },
  { kind: 'accountant', index: 3, province: 'Córdoba', heading: /Desde dónde trabajás/ },
  { kind: 'lawyer', index: 4, province: 'Santa Fe', heading: /Desde dónde trabajás/ },
  { kind: 'investor', index: 5, province: 'Santa Fe', heading: /Desde dónde trabajás/ },
];

test.describe('Registro por tipo de usuario → POST /api/v1/identity/register', () => {
  for (const { kind, index, province, heading } of flows) {
    test(`${kind} se registra en un solo paso y recibe 201 Created`, async ({ page }) => {
      await page.goto(`/onboarding?type=${kind}`);

      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      await fillProfile(page, index, province);

      const registration = page.waitForResponse((r) =>
        r.url().endsWith('/api/v1/identity/register')
      );
      await page.getByRole('button', { name: 'Crear cuenta' }).click();
      const response = await registration;

      const sent = response.request().postDataJSON();
      console.log(
        `\n[${kind}] status=${response.status()}\n  enviado: ${JSON.stringify({ ...sent, coverageAreaCoordinates: sent.coverageAreaCoordinates ? `${sent.coverageAreaCoordinates.length} vértices` : undefined })}`
      );

      expect(response.status()).toBe(201);
      // El registro ya no manda WhatsApp ni los datos que se piden después.
      expect(sent.phoneNumber).toBeUndefined();
      expect(sent.province).toBe(province);

      await expect(page).toHaveURL(new RegExp(`/welcome/\\d+/${kind}`), { timeout: 20_000 });
    });
  }
});

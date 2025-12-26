import { test, expect } from '@playwright/test';

test('Simulacion page has Ayuda and Cerrar buttons with correct icons and text', async ({ page }) => {
  // Navigate to the root page
  await page.goto('http://localhost:3000/');
  
  // Verify BBVA Logo is present in splash screen
  const logo = page.locator('img[alt="BBVA"]');
  await expect(logo).toBeVisible();

  // Wait for the splash screen to finish (it lasts 1s)
  // We can wait for the "Iniciar sesión" header to be visible
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 10000 });
  
  // Verify BBVA Logo is GONE after splash
  await expect(logo).toHaveCount(0);
  
  // Check Ayuda button
  // It has text "Ayuda" and an SVG icon
  const ayudaBtn = page.locator('button').filter({ hasText: 'Ayuda' });
  await expect(ayudaBtn).toBeVisible();
  // Verify it contains an SVG
  await expect(ayudaBtn.locator('svg')).toBeVisible();
  // Verify text color class (white) - strict check might be hard via text locators, but we can check class if needed.
  // Just visibility is enough for now.
  
  // Check Cerrar button
  const cerrarBtn = page.locator('button').filter({ hasText: 'Cerrar' });
  await expect(cerrarBtn).toBeVisible();
  await expect(cerrarBtn.locator('svg')).toBeVisible();

  // Check Forgot Password link
  const forgotLink = page.getByRole('link', { name: '¿Has olvidado tu clave de acceso?' });
  await expect(forgotLink).toBeVisible();

  // Check "Crea tu clave de acceso" button
  const createKeyBtn = page.locator('button').filter({ hasText: 'Crea tu clave de acceso' });
  await expect(createKeyBtn).toBeVisible();
});

test('Login flow shows loading screen and transitions to verify step', async ({ page }) => {
  await page.goto('http://localhost:3000/');
  
  // Wait for login form
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 10000 });

  // Give some time for createSession to complete
  await page.waitForTimeout(2000);

  // Fill credentials
  // The inputs are siblings to labels. We can use getByLabel or precise locators if labels are associated correctly.
  // In the code: <label> follows <Input>, but Input doesn't have id. The label text is strictly visual unless using htmlFor.
  // The inputs are the first inputs in their containers.
  
  // NIF Input (first text input)
  const nifInput = page.locator('input[type="text"]').first();
  await nifInput.fill('12345678A');
  
  // Password Input (first password input)
  const passInput = page.locator('input[type="password"]');
  await passInput.fill('123456');

  // Submit
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();

  // Check for Loading Screen
  // "Validando credenciales" text should be visible (using regex to match part of the text)
  await expect(page.getByText(/Validando credenciales/)).toBeVisible({ timeout: 5000 });

  // Wait for transition (at least 2s + network)
  // Check for Verify Identity header
  await expect(page.getByRole('heading', { name: 'Verifica tu identidad' })).toBeVisible({ timeout: 10000 });
});


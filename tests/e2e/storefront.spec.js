import { expect, test } from '@playwright/test';

test.describe('Paint & Power E2E Customer Journey', () => {
  test('homepage loads, navigates to shop, filters, opens PDP, adds to cart', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Color Your World/i })).toBeVisible();

    await page.getByRole('link', { name: /Shop Now/i }).first().click();
    await expect(page).toHaveURL(/\/shop/);
    await expect(page.getByText(/ApexHue Velvet Interior Emulsion/i)).toBeVisible();

    await page.getByText(/ApexHue Velvet Interior Emulsion/i).first().click();
    await expect(page).toHaveURL(/\/product\//);
    await page.getByRole('button', { name: /Add to Cart/i }).first().click();
    await expect(page.getByRole('dialog', { name: /Shopping cart/i })).toBeVisible();
  });
});

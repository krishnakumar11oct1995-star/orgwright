import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - CRM-101', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_001');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * CRM-101: Create an Account with Industry and Billing Street
   */
  test('CRM-101: Create an Account with Industry and Billing Street', async ({ page }) => {
    // Step 1: 1. Log in to Salesforce
    await StreamHelper.runStep(page, "1. Log in to Salesforce", async (page) => {
      await page.goto('/lightning/page/home', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/lightning|one\.app/);
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 2: 2. Open Account list
    await StreamHelper.runStep(page, "2. Open Account list", async (page) => {
      await basePage.navigateToObjectList("Account", 'Recent');
      await expect(page).toHaveURL(/Account/);
    });

    // Step 3: 3. Click on New button
    await StreamHelper.runStep(page, "3. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 4: 4. Select record "Business Account"
    await StreamHelper.runStep(page, "4. Select record \"Business Account\"", async (page) => {
      await LightningHelpers.selectListRecords(page, ["Business Account"], true);
    });

    await StreamHelper.holdForReview(page);
  });
});

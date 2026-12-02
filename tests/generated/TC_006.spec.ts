import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - TC_006', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_006');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * Automated Salesforce Workflow
   */
  test('Automated Salesforce Workflow', async ({ page }) => {
    // Step 1: 1. Log in to Salesforce
    await StreamHelper.runStep(page, "1. Log in to Salesforce", async (page) => {
      await page.goto('/lightning/page/home', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/lightning|one\.app/);
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 2: 2. Click App Launcher
    await StreamHelper.runStep(page, "2. Click App Launcher", async (page) => {
      await LightningHelpers.openAppLauncher(page);
    });

    // Step 3: 3. Search app "Revenue Ops Console"
    await StreamHelper.runStep(page, "3. Search app \"Revenue Ops Console\"", async (page) => {
      await LightningHelpers.openApp(page, "Revenue Ops Console");
    });

    // Step 4: 4. Select "Encounters" tab
    await StreamHelper.runStep(page, "4. Select \"Encounters\" tab", async (page) => {
      await LightningHelpers.selectNavTab(page, "Encounters", "Encounter__c");
    });

    // Step 5: 5. Select records "AARON SCHEIDERMAN-Albert Ginzburq-04/29/2026" and "ZACHARY NAVEO-Bennett Schwartz-08/14/2026"
    await StreamHelper.runStep(page, "5. Select records \"AARON SCHEIDERMAN-Albert Ginzburq-04/29/2026\" and \"ZACHARY NAVEO-Bennett Schwartz-08/14/2026\"", async (page) => {
      await LightningHelpers.selectListRecords(page, ["AARON SCHEIDERMAN-Albert Ginzburq-04/29/2026", "ZACHARY NAVEO-Bennett Schwartz-08/14/2026"], true);
    });

    await StreamHelper.holdForReview(page);
  });
});

import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-102', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_002');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-102: Qualify Lead and Convert to Account, Contact and Opportunity
   */
  test('SALES-102: Qualify Lead and Convert to Account, Contact and Opportunity', async ({ page }) => {
    // Step 1: 1. Open Leads tab
    await StreamHelper.runStep(page, "1. Open Leads tab", async (page) => {
      await basePage.navigateToObjectList("Lead", 'Recent');
      await expect(page).toHaveURL(/Lead/);
    });

    // Step 2: 2. Open record "Recent"
    await StreamHelper.runStep(page, "2. Open record \"Recent\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"2. Open record \"Recent\"\". Rephrase it or edit the generated code.");
    });

    // Step 3: 3. Click on Convert button in Lightning header
    await StreamHelper.runStep(page, "3. Click on Convert button in Lightning header", async (page) => {
      await LightningHelpers.clickButton(page, /Convert/i);
    });

    // Step 4: 4. Select "Create New Account"
    await StreamHelper.runStep(page, "4. Select \"Create New Account\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"4. Select \"Create New Account\"\". Rephrase it or edit the generated code.");
    });

    // Step 5: 5. Select "Create New Opportunity" and enter "Apex Cloud - Enterprise License" in Opportunity Name
    await StreamHelper.runStep(page, "5. Select \"Create New Opportunity\" and enter \"Apex Cloud - Enterprise License\" in Opportunity Name", async (page) => {
      throw new Error("Orgwright does not understand this step: \"5. Select \"Create New Opportunity\" and enter \"Apex Cloud - Enterprise License\" in Opportunity Name\". Rephrase it or edit the generated code.");
    });

    // Step 6: 6. Select "Closed - Converted" from Converted Status
    await StreamHelper.runStep(page, "6. Select \"Closed - Converted\" from Converted Status", async (page) => {
      await LightningHelpers.selectCombobox(page, "Converted Status", "Closed - Converted");
    });

    // Step 7: 7. Click on Convert button in modal
    await StreamHelper.runStep(page, "7. Click on Convert button in modal", async (page) => {
      await LightningHelpers.clickButton(page, /Convert/i);
    });

    // Step 8: 8. Verify success modal "Your lead has been converted"
    await StreamHelper.runStep(page, "8. Verify success modal \"Your lead has been converted\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"8. Verify success modal \"Your lead has been converted\"\". Rephrase it or edit the generated code.");
    });

    // Step 9: 9. Click on Go to Opportunity button
    await StreamHelper.runStep(page, "9. Click on Go to Opportunity button", async (page) => {
      await LightningHelpers.clickButton(page, /Go to Opportunity/i);
    });

    // Step 10: 10. Verify Opportunity details page is opened
    await StreamHelper.runStep(page, "10. Verify Opportunity details page is opened", async (page) => {
      throw new Error("Orgwright does not understand this step: \"10. Verify Opportunity details page is opened\". Rephrase it or edit the generated code.");
    });

    await StreamHelper.holdForReview(page);
  });
});

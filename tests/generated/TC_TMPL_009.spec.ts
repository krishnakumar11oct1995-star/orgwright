import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-109', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_009');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-109: Opportunity Splits & Sales Team Revenue Allocation
   */
  test('SALES-109: Opportunity Splits & Sales Team Revenue Allocation', async ({ page }) => {
    // Step 1: 1. Open Opportunities tab
    await StreamHelper.runStep(page, "1. Open Opportunities tab", async (page) => {
      await basePage.navigateToObjectList("Opportunity", 'Recent');
      await expect(page).toHaveURL(/Opportunity/);
    });

    // Step 2: 2. Open recent Opportunity record with Amount $100,000
    await StreamHelper.runStep(page, "2. Open recent Opportunity record with Amount $100,000", async (page) => {
      throw new Error("Orgwright does not understand this step: \"2. Open recent Opportunity record with Amount $100,000\". Rephrase it or edit the generated code.");
    });

    // Step 3: 3. Scroll to Opportunity Team related list and click "Add Opportunity Team Members"
    await StreamHelper.runStep(page, "3. Scroll to Opportunity Team related list and click \"Add Opportunity Team Members\"", async (page) => {
      await LightningHelpers.clickButton(page, /Add Opportunity Team Members/i);
    });

    // Step 4: 4. Add Sales Engineer "Alex Morgan" with Role "Technical Specialist" and Read/Write access
    await StreamHelper.runStep(page, "4. Add Sales Engineer \"Alex Morgan\" with Role \"Technical Specialist\" and Read/Write access", async (page) => {
      throw new Error("Orgwright does not understand this step: \"4. Add Sales Engineer \"Alex Morgan\" with Role \"Technical Specialist\" and Read/Write access\". Rephrase it or edit the generated code.");
    });

    // Step 5: 5. Click on Save
    await StreamHelper.runStep(page, "5. Click on Save", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 6: 6. Click on "Edit Opportunity Splits" in Opportunity Splits related list
    await StreamHelper.runStep(page, "6. Click on \"Edit Opportunity Splits\" in Opportunity Splits related list", async (page) => {
      await LightningHelpers.relatedListAction(page, "Opportunity Splits", "Edit Opportunity Splits");
    });

    // Step 7: 7. Assign Primary Owner 70% ($70,000) and Sales Engineer 30% ($30,000)
    await StreamHelper.runStep(page, "7. Assign Primary Owner 70% ($70,000) and Sales Engineer 30% ($30,000)", async (page) => {
      throw new Error("Orgwright does not understand this step: \"7. Assign Primary Owner 70% ($70,000) and Sales Engineer 30% ($30,000)\". Rephrase it or edit the generated code.");
    });

    // Step 8: 8. Click on Save button
    await StreamHelper.runStep(page, "8. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 9: 9. Verify total split percentage equals exactly 100% and forecasts reflect updated quota attribution
    await StreamHelper.runStep(page, "9. Verify total split percentage equals exactly 100% and forecasts reflect updated quota attribution", async (page) => {
      throw new Error("Orgwright does not understand this step: \"9. Verify total split percentage equals exactly 100% and forecasts reflect updated quota attribution\". Rephrase it or edit the generated code.");
    });

    await StreamHelper.holdForReview(page);
  });
});

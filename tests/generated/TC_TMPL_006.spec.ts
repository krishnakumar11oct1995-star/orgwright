import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-106', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_006');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-106: Opportunity Closed Won Validation Rule Check
   */
  test('SALES-106: Opportunity Closed Won Validation Rule Check', async ({ page }) => {
    // Step 1: 1. Open Opportunities tab
    await StreamHelper.runStep(page, "1. Open Opportunities tab", async (page) => {
      await basePage.navigateToObjectList("Opportunity", 'Recent');
      await expect(page).toHaveURL(/Opportunity/);
    });

    // Step 2: 2. Open recent Opportunity record
    await StreamHelper.runStep(page, "2. Open recent Opportunity record", async (page) => {
      await basePage.navigateToObjectList("Opportunity", 'Recent');
      const recordRow = page.locator('tbody tr th a, tbody tr td a[data-refid="recordId"], tbody tr a').first();
      await recordRow.waitFor({ state: 'visible', timeout: 20000 });
      await recordRow.click();
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 3: 3. Click on Edit button
    await StreamHelper.runStep(page, "3. Click on Edit button", async (page) => {
      await LightningHelpers.clickButton(page, /Edit/i);
    });

    // Step 4: 4. Select "Closed Won" from Stage picklist
    await StreamHelper.runStep(page, "4. Select \"Closed Won\" from Stage picklist", async (page) => {
      await LightningHelpers.selectCombobox(page, "Stage", "Closed Won");
    });

    // Step 5: 5. Clear Amount field to empty
    await StreamHelper.runStep(page, "5. Clear Amount field to empty", async (page) => {
      throw new Error("Orgwright does not understand this step: \"5. Clear Amount field to empty\". Rephrase it or edit the generated code.");
    });

    // Step 6: 6. Click on Save button
    await StreamHelper.runStep(page, "6. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 7: 7. Verify error banner "Amount is required to close an Opportunity as Won"
    await StreamHelper.runStep(page, "7. Verify error banner \"Amount is required to close an Opportunity as Won\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"7. Verify error banner \"Amount is required to close an Opportunity as Won\"\". Rephrase it or edit the generated code.");
    });

    // Step 8: 8. Enter "150000" in Amount field
    await StreamHelper.runStep(page, "8. Enter \"150000\" in Amount field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Amount/i })
        .or(page.getByRole('spinbutton', { name: /Amount/i }))
        .or(page.getByLabel(/^\W*(?:Amount)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Amount/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "150000";
      await input.click();
      await input.fill(fieldValue);
      await input.press('Tab');
      await LightningHelpers.waitForLightningReady(page);
      if ((await input.inputValue().catch(() => '')) !== fieldValue) {
        await input.fill(fieldValue);
        await input.press('Tab');
        await LightningHelpers.waitForLightningReady(page);
      }
      await expect(input).toHaveValue(fieldValue);
    });

    // Step 9: 9. Click on Save button
    await StreamHelper.runStep(page, "9. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 10: 10. Verify toast "Opportunity was saved" and Stage is "Closed Won"
    await StreamHelper.runStep(page, "10. Verify toast \"Opportunity was saved\" and Stage is \"Closed Won\"", async (page) => {
      await LightningHelpers.verifyToastMessage(page, "Opportunity was saved");
    });

    await StreamHelper.holdForReview(page);
  });
});

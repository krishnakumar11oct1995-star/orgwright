import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-105', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_005');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-105: Advance Opportunity Stages via Lightning Sales Path
   */
  test('SALES-105: Advance Opportunity Stages via Lightning Sales Path', async ({ page }) => {
    // Step 1: 1. Open Opportunities tab
    await StreamHelper.runStep(page, "1. Open Opportunities tab", async (page) => {
      await basePage.navigateToObjectList("Opportunity", 'Recent');
      await expect(page).toHaveURL(/Opportunity/);
    });

    // Step 2: 2. Click on New button
    await StreamHelper.runStep(page, "2. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 3: 3. Enter "Global Media - Expansion Q3" in Opportunity Name
    await StreamHelper.runStep(page, "3. Enter \"Global Media - Expansion Q3\" in Opportunity Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Opportunity Name/i })
        .or(page.getByRole('spinbutton', { name: /Opportunity Name/i }))
        .or(page.getByLabel(/^\W*(?:Opportunity Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Opportunity Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Global Media - Expansion Q3";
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

    // Step 4: 4. Select Stage "Prospecting"
    await StreamHelper.runStep(page, "4. Select Stage \"Prospecting\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"4. Select Stage \"Prospecting\"\". Rephrase it or edit the generated code.");
    });

    // Step 5: 5. Select Close Date as end of next month
    await StreamHelper.runStep(page, "5. Select Close Date as end of next month", async (page) => {
      await LightningHelpers.selectCombobox(page, "end of next month", "Close Date");
    });

    // Step 6: 6. Enter "150000" in Amount field
    await StreamHelper.runStep(page, "6. Enter \"150000\" in Amount field", async (page) => {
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

    // Step 7: 7. Click on Save button
    await StreamHelper.runStep(page, "7. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 8: 8. Click on Stage "Qualification" in Lightning Sales Path
    await StreamHelper.runStep(page, "8. Click on Stage \"Qualification\" in Lightning Sales Path", async (page) => {
      await LightningHelpers.clickButton(page, /Stage "Qualification" in Lightning Sales Path/i);
    });

    // Step 9: 9. Click on "Mark as Current Stage" button
    await StreamHelper.runStep(page, "9. Click on \"Mark as Current Stage\" button", async (page) => {
      await LightningHelpers.clickButton(page, /Mark as Current Stage/i);
    });

    // Step 10: 10. Verify Stage updates to "Qualification"
    await StreamHelper.runStep(page, "10. Verify Stage updates to \"Qualification\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"10. Verify Stage updates to \"Qualification\"\". Rephrase it or edit the generated code.");
    });

    // Step 11: 11. Click on Stage "Proposal/Price Quote" in Sales Path
    await StreamHelper.runStep(page, "11. Click on Stage \"Proposal/Price Quote\" in Sales Path", async (page) => {
      await LightningHelpers.clickButton(page, /Stage "Proposal\/Price Quote" in Sales Path/i);
    });

    // Step 12: 12. Click on "Mark as Current Stage" button
    await StreamHelper.runStep(page, "12. Click on \"Mark as Current Stage\" button", async (page) => {
      await LightningHelpers.clickButton(page, /Mark as Current Stage/i);
    });

    // Step 13: 13. Verify Stage updates to "Proposal/Price Quote"
    await StreamHelper.runStep(page, "13. Verify Stage updates to \"Proposal/Price Quote\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"13. Verify Stage updates to \"Proposal/Price Quote\"\". Rephrase it or edit the generated code.");
    });

    await StreamHelper.holdForReview(page);
  });
});

import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-104', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_004');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-104: Account Duplicate Matching Rules & Alert Detection
   */
  test('SALES-104: Account Duplicate Matching Rules & Alert Detection', async ({ page }) => {
    // Step 1: 1. Open Accounts tab
    await StreamHelper.runStep(page, "1. Open Accounts tab", async (page) => {
      await basePage.navigateToObjectList("Account", 'Recent');
      await expect(page).toHaveURL(/Account/);
    });

    // Step 2: 2. Click on New button
    await StreamHelper.runStep(page, "2. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 3: 3. Enter "Global Media Solutions" in Account Name
    await StreamHelper.runStep(page, "3. Enter \"Global Media Solutions\" in Account Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Account Name/i })
        .or(page.getByRole('spinbutton', { name: /Account Name/i }))
        .or(page.getByLabel(/^\W*(?:Account Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Account Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Global Media Solutions";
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

    // Step 4: 4. Click on Save button
    await StreamHelper.runStep(page, "4. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 5: 5. Verify duplicate warning alert appears with text "Similar Records Exist"
    await StreamHelper.runStep(page, "5. Verify duplicate warning alert appears with text \"Similar Records Exist\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"5. Verify duplicate warning alert appears with text \"Similar Records Exist\"\". Rephrase it or edit the generated code.");
    });

    // Step 6: 6. Verify duplicate card lists existing matching Account
    await StreamHelper.runStep(page, "6. Verify duplicate card lists existing matching Account", async (page) => {
      throw new Error("Orgwright does not understand this step: \"6. Verify duplicate card lists existing matching Account\". Rephrase it or edit the generated code.");
    });

    await StreamHelper.holdForReview(page);
  });
});

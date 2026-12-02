import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';
import { OrgwrightData } from '../../utils/test-data';

test.describe('Developer Edition starter tests - DE-1', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    OrgwrightData.reset();
    await StreamHelper.attach(page, 'DE_001');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * DE-1: Create an account
   */
  test('DE-1: Create an account', async ({ page }) => {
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

    // Step 4: 4. Enter "Acme {{unique}}" in "Account Name"
    await StreamHelper.runStep(page, "4. Enter \"Acme {{unique}}\" in \"Account Name\"", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Account Name/i })
        .or(page.getByRole('spinbutton', { name: /Account Name/i }))
        .or(page.getByLabel(/^\W*(?:Account Name)\W*$/i))
        .or(page.getByRole('combobox', { name: /Account Name/i }))
        .or(page.getByPlaceholder(/Account Name/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Account Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = OrgwrightData.resolve("Acme {{unique}}");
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

    // Step 5: 5. Select "Technology" from "Industry" picklist
    await StreamHelper.runStep(page, "5. Select \"Technology\" from \"Industry\" picklist", async (page) => {
      await LightningHelpers.selectCombobox(page, "Industry", "Technology");
    });

    // Step 6: 6. Enter "555-0188" in "Phone"
    await StreamHelper.runStep(page, "6. Enter \"555-0188\" in \"Phone\"", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Account Phone/i })
        .or(page.getByRole('spinbutton', { name: /Account Phone/i }))
        .or(page.getByLabel(/^\W*(?:Account Phone)\W*$/i))
        .or(page.getByRole('combobox', { name: /Account Phone/i }))
        .or(page.getByPlaceholder(/Account Phone/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Account Phone/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "555-0188";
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

    // Step 8: 8. Verify toast "was created"
    await StreamHelper.runStep(page, "8. Verify toast \"was created\"", async (page) => {
      await LightningHelpers.verifyToastMessage(page, "was created");
    });

    await StreamHelper.holdForReview(page);
  });
});

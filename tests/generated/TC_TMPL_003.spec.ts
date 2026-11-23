import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-103', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_003');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-103: Create Business Account with Billing Address & Industry
   */
  test('SALES-103: Create Business Account with Billing Address & Industry', async ({ page }) => {
    // Step 1: 1. Log in to Salesforce
    await StreamHelper.runStep(page, "1. Log in to Salesforce", async (page) => {
      await page.goto('/lightning/page/home', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/lightning|one\.app/);
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 2: 2. Navigate to Account tab
    await StreamHelper.runStep(page, "2. Navigate to Account tab", async (page) => {
      await basePage.navigateToObjectList("Account", 'Recent');
      await expect(page).toHaveURL(/Account/);
    });

    // Step 3: 3. Click on New button
    await StreamHelper.runStep(page, "3. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 4: 4. Enter "Global Media Solutions" in Account Name
    await StreamHelper.runStep(page, "4. Enter \"Global Media Solutions\" in Account Name", async (page) => {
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

    // Step 5: 5. Select "Customer - Direct" from Type picklist
    await StreamHelper.runStep(page, "5. Select \"Customer - Direct\" from Type picklist", async (page) => {
      await LightningHelpers.selectCombobox(page, "Account Type", "Customer - Direct");
    });

    // Step 6: 6. Select "Media" from Industry picklist
    await StreamHelper.runStep(page, "6. Select \"Media\" from Industry picklist", async (page) => {
      await LightningHelpers.selectCombobox(page, "Industry", "Media");
    });

    // Step 7: 7. Enter "500 5th Ave, New York" in Billing Address
    await StreamHelper.runStep(page, "7. Enter \"500 5th Ave, New York\" in Billing Address", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Billing Address/i })
        .or(page.getByRole('spinbutton', { name: /Billing Address/i }))
        .or(page.getByLabel(/^\W*(?:Billing Address)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Billing Address/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "500 5th Ave, New York";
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

    // Step 8: 8. Click on Save button
    await StreamHelper.runStep(page, "8. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 9: 9. Verify toast "Account was created"
    await StreamHelper.runStep(page, "9. Verify toast \"Account was created\"", async (page) => {
      await LightningHelpers.verifyToastMessage(page, "Account was created");
    });

    // Step 10: 10. Verify field "Account Name" equals "Global Media Solutions"
    await StreamHelper.runStep(page, "10. Verify field \"Account Name\" equals \"Global Media Solutions\"", async (page) => {
      const fieldValue = await encounterPage.getFieldValue("Account Name");
      expect(fieldValue).toContain("Global Media Solutions");
    });

    await StreamHelper.holdForReview(page);
  });
});

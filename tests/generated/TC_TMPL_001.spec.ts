import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-101', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_001');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-101: Create New Lead and Verify Assignment Rules
   */
  test('SALES-101: Create New Lead and Verify Assignment Rules', async ({ page }) => {
    // Step 1: 1. Open Leads tab
    await StreamHelper.runStep(page, "1. Open Leads tab", async (page) => {
      await basePage.navigateToObjectList("Lead", 'Recent');
      await expect(page).toHaveURL(/Lead/);
    });

    // Step 2: 2. Click on New button
    await StreamHelper.runStep(page, "2. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 3: 3. Enter "Marcus" in First Name
    await StreamHelper.runStep(page, "3. Enter \"Marcus\" in First Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /First Name/i })
        .or(page.getByRole('spinbutton', { name: /First Name/i }))
        .or(page.getByLabel(/^\W*(?:First Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /First Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Marcus";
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

    // Step 4: 4. Enter "Vance" in Last Name
    await StreamHelper.runStep(page, "4. Enter \"Vance\" in Last Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Last Name/i })
        .or(page.getByRole('spinbutton', { name: /Last Name/i }))
        .or(page.getByLabel(/^\W*(?:Last Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Last Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Vance";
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

    // Step 5: 5. Enter "Apex Cloud Technologies" in Company
    await StreamHelper.runStep(page, "5. Enter \"Apex Cloud Technologies\" in Company", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Company/i })
        .or(page.getByRole('spinbutton', { name: /Company/i }))
        .or(page.getByLabel(/^\W*(?:Company)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Company/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Apex Cloud Technologies";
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

    // Step 6: 6. Select "Technology" from Industry picklist
    await StreamHelper.runStep(page, "6. Select \"Technology\" from Industry picklist", async (page) => {
      await LightningHelpers.selectCombobox(page, "Industry", "Technology");
    });

    // Step 7: 7. Enter "marcus.vance@apexcloud.example" in Email field
    await StreamHelper.runStep(page, "7. Enter \"marcus.vance@apexcloud.example\" in Email field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Email/i })
        .or(page.getByRole('spinbutton', { name: /Email/i }))
        .or(page.getByLabel(/^\W*(?:Email)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Email/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "marcus.vance@apexcloud.example";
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

    // Step 8: 8. Select "USA" from Country field
    await StreamHelper.runStep(page, "8. Select \"USA\" from Country field", async (page) => {
      await LightningHelpers.selectCombobox(page, "Country", "USA");
    });

    // Step 9: 9. Click on Save button
    await StreamHelper.runStep(page, "9. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 10: 10. Verify toast "Lead was created"
    await StreamHelper.runStep(page, "10. Verify toast \"Lead was created\"", async (page) => {
      await LightningHelpers.verifyToastMessage(page, "Lead was created");
    });

    // Step 11: 11. Verify field "Lead Status" equals "Open - Not Contacted"
    await StreamHelper.runStep(page, "11. Verify field \"Lead Status\" equals \"Open - Not Contacted\"", async (page) => {
      const fieldValue = await encounterPage.getFieldValue("Lead Status");
      expect(fieldValue).toContain("Open - Not Contacted");
    });

    await StreamHelper.holdForReview(page);
  });
});

import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-107', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_007');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-107: Create Contact and Associate with Parent Account
   */
  test('SALES-107: Create Contact and Associate with Parent Account', async ({ page }) => {
    // Step 1: 1. Open Contacts tab
    await StreamHelper.runStep(page, "1. Open Contacts tab", async (page) => {
      await basePage.navigateToObjectList("Contact", 'Recent');
      await expect(page).toHaveURL(/Contact/);
    });

    // Step 2: 2. Click on New button
    await StreamHelper.runStep(page, "2. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 3: 3. Enter "Elena" in First Name
    await StreamHelper.runStep(page, "3. Enter \"Elena\" in First Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /First Name/i })
        .or(page.getByRole('spinbutton', { name: /First Name/i }))
        .or(page.getByLabel(/^\W*(?:First Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /First Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Elena";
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

    // Step 4: 4. Enter "Rostova" in Last Name
    await StreamHelper.runStep(page, "4. Enter \"Rostova\" in Last Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Last Name/i })
        .or(page.getByRole('spinbutton', { name: /Last Name/i }))
        .or(page.getByLabel(/^\W*(?:Last Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Last Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Rostova";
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

    // Step 5: 5. Select existing Account from Account Name lookup
    await StreamHelper.runStep(page, "5. Select existing Account from Account Name lookup", async (page) => {
      await LightningHelpers.selectCombobox(page, "Account Name lookup", "existing Account");
    });

    // Step 6: 6. Enter "elena.rostova@example.com" in Email field
    await StreamHelper.runStep(page, "6. Enter \"elena.rostova@example.com\" in Email field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Email/i })
        .or(page.getByRole('spinbutton', { name: /Email/i }))
        .or(page.getByLabel(/^\W*(?:Email)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Email/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "elena.rostova@example.com";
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

    // Step 7: 7. Enter "VP of Engineering" in Title field
    await StreamHelper.runStep(page, "7. Enter \"VP of Engineering\" in Title field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Title/i })
        .or(page.getByRole('spinbutton', { name: /Title/i }))
        .or(page.getByLabel(/^\W*(?:Title)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Title/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "VP of Engineering";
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

    // Step 9: 9. Verify toast "Contact was created"
    await StreamHelper.runStep(page, "9. Verify toast \"Contact was created\"", async (page) => {
      await LightningHelpers.verifyToastMessage(page, "Contact was created");
    });

    // Step 10: 10. Click on Related Account link to verify Contact appears in Related Contacts list
    await StreamHelper.runStep(page, "10. Click on Related Account link to verify Contact appears in Related Contacts list", async (page) => {
      await LightningHelpers.clickButton(page, /Related Account link to verify Contact appears in Related Contacts list/i);
    });

    await StreamHelper.holdForReview(page);
  });
});

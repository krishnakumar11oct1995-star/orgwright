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
    // Step 1: 1. Log in to Salesforce as standard user
    await StreamHelper.runStep(page, "1. Log in to Salesforce as standard user", async (page) => {
      await page.goto('/lightning/page/home', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/lightning|one\.app/);
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 2: 2. Navigate to Account record recent
    await StreamHelper.runStep(page, "2. Navigate to Account record recent", async (page) => {
      await basePage.navigateToObjectList("Account", 'Recent');
      const recordRow = page.locator('tbody tr th a, tbody tr td a[data-refid="recordId"], tbody tr a').first();
      await recordRow.waitFor({ state: 'visible', timeout: 20000 });
      await recordRow.click();
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 3: 3. Click on Show Navigation Menu button
    await StreamHelper.runStep(page, "3. Click on Show Navigation Menu button", async (page) => {
      await LightningHelpers.clickButton(page, /Show Navigation Menu/i);
    });

    // Step 4: 4. Click  Encounters tab
    await StreamHelper.runStep(page, "4. Click  Encounters tab", async (page) => {
      await basePage.navigateToObjectList("Encounter__c", 'Recent');
      await expect(page).toHaveURL(/Encounter__c/);
    });

    // Step 5: 5. Click on Alexandria Lavin-04/22/2026 record
    await StreamHelper.runStep(page, "5. Click on Alexandria Lavin-04/22/2026 record", async (page) => {
      const recordLink = page.getByRole('link', { name: /Alexandria Lavin-04\/22\/2026/i })
        .or(page.locator('tbody tr th a, tbody tr td a[data-refid="recordId"], tbody tr a').filter({ hasText: /Alexandria Lavin-04\/22\/2026/i }))
        .or(page.locator('tbody tr th a, tbody tr a').first());
      await recordLink.waitFor({ state: 'visible', timeout: 20000 });
      await recordLink.click();
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 6: 6. Click on New button
    await StreamHelper.runStep(page, "6. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 7: 7. Scroll up
    await StreamHelper.runStep(page, "7. Scroll up", async (page) => {
      await LightningHelpers.scrollPage(page, -500);
    });

    // Step 8: 8. Scroll down
    await StreamHelper.runStep(page, "8. Scroll down", async (page) => {
      await LightningHelpers.scrollPage(page, 500);
    });

    // Step 9: 9. Scroll up
    await StreamHelper.runStep(page, "9. Scroll up", async (page) => {
      await LightningHelpers.scrollPage(page, -500);
    });

    // Step 10: 10. Scroll down
    await StreamHelper.runStep(page, "10. Scroll down", async (page) => {
      await LightningHelpers.scrollPage(page, 500);
    });

    // Step 11: 11. Scroll up
    await StreamHelper.runStep(page, "11. Scroll up", async (page) => {
      await LightningHelpers.scrollPage(page, -500);
    });

    // Step 12: 12. Scroll down
    await StreamHelper.runStep(page, "12. Scroll down", async (page) => {
      await LightningHelpers.scrollPage(page, 500);
    });

    // Step 13: 13. Click on Cancel button
    await StreamHelper.runStep(page, "13. Click on Cancel button", async (page) => {
      await LightningHelpers.clickButton(page, /Cancel/i);
    });

    // Step 14: 14. Scroll up
    await StreamHelper.runStep(page, "14. Scroll up", async (page) => {
      await LightningHelpers.scrollPage(page, -500);
    });

    // Step 15: 15. Click on New button
    await StreamHelper.runStep(page, "15. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 16: 16. click on Title field
    await StreamHelper.runStep(page, "16. click on Title field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Title/i })
        .or(page.getByRole('spinbutton', { name: /Title/i }))
        .or(page.getByLabel(/^\W*(?:Title)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Title/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      await input.click();
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 17: 17. Type Rahul into Title field
    await StreamHelper.runStep(page, "17. Type Rahul into Title field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Title/i })
        .or(page.getByRole('spinbutton', { name: /Title/i }))
        .or(page.getByLabel(/^\W*(?:Title)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Title/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Rahul";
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

    await StreamHelper.holdForReview(page);
  });
});

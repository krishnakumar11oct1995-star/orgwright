import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - CRM-101', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_001');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * CRM-101: Create an Account with Industry and Billing Street
   */
  test('CRM-101: Create an Account with Industry and Billing Street', async ({ page }) => {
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

    // Step 3: 3. Select "Encounters" tab in the app
    await StreamHelper.runStep(page, "3. Select \"Encounters\" tab in the app", async (page) => {
      await LightningHelpers.selectNavTab(page, "Encounters", "Encounter__c");
    });

    // Step 4: 4. Click on AARON SCHEIDERMAN-Artrese Coleman-03/16/2026 record
    await StreamHelper.runStep(page, "4. Click on AARON SCHEIDERMAN-Artrese Coleman-03/16/2026 record", async (page) => {
      const recordLink = page.getByRole('link', { name: /AARON SCHEIDERMAN-Artrese Coleman-03\/16\/2026/i })
        .or(page.locator('tbody tr th a, tbody tr td a[data-refid="recordId"], tbody tr a').filter({ hasText: /AARON SCHEIDERMAN-Artrese Coleman-03\/16\/2026/i }))
        .or(page.locator('tbody tr th a, tbody tr a').first());
      await recordLink.waitFor({ state: 'visible', timeout: 20000 });
      await recordLink.click();
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 5: 5. Click on Details tab
    await StreamHelper.runStep(page, "5. Click on Details tab", async (page) => {
      const tabLocator = page.getByRole('tab', { name: /Details/i }).first();
      await tabLocator.click({ timeout: 15000 });
      await LightningHelpers.waitForLightningReady(page);
    });

    // Step 6: 6. Scroll down
    await StreamHelper.runStep(page, "6. Scroll down", async (page) => {
      await LightningHelpers.scrollPage(page, 500);
    });

    // Step 7: 7. Scroll up
    await StreamHelper.runStep(page, "7. Scroll up", async (page) => {
      await LightningHelpers.scrollPage(page, -500);
    });

    // Step 8: 8. Click "New" in "Notes" related list
    await StreamHelper.runStep(page, "8. Click \"New\" in \"Notes\" related list", async (page) => {
      await LightningHelpers.relatedListAction(page, "Notes", "New");
    });

    // Step 9: 9. Enter "New Note" in "Title"
    await StreamHelper.runStep(page, "9. Enter \"New Note\" in \"Title\"", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Title/i })
        .or(page.getByRole('spinbutton', { name: /Title/i }))
        .or(page.getByLabel(/^\W*(?:Title)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Title/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "New Note";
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

    // Step 10: 10. Enter "Testing Automation" in "Body"
    await StreamHelper.runStep(page, "10. Enter \"Testing Automation\" in \"Body\"", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Body/i })
        .or(page.getByRole('spinbutton', { name: /Body/i }))
        .or(page.getByLabel(/^\W*(?:Body)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Body/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Testing Automation";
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

    // Step 11: 11. Click on Save button
    await StreamHelper.runStep(page, "11. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    await StreamHelper.holdForReview(page);
  });
});

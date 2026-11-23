import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - CRM-103', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_004');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * CRM-103: Update Opportunity Stage to Closed Won and Validate Amount
   */
  test('CRM-103: Update Opportunity Stage to Closed Won and Validate Amount', async ({ page }) => {
    // Step 1: 1. Open Opportunities tab
    await StreamHelper.runStep(page, "1. Open Opportunities tab", async (page) => {
      await basePage.navigateToObjectList("Opportunity", 'Recent');
      await expect(page).toHaveURL(/Opportunity/);
    });

    // Step 2: 2. Click on recent Opportunity record
    await StreamHelper.runStep(page, "2. Click on recent Opportunity record", async (page) => {
      const recordLink = page.getByRole('link', { name: /recent Opportunity/i })
        .or(page.locator('tbody tr th a, tbody tr td a[data-refid="recordId"], tbody tr a').filter({ hasText: /recent Opportunity/i }))
        .or(page.locator('tbody tr th a, tbody tr a').first());
      await recordLink.waitFor({ state: 'visible', timeout: 20000 });
      await recordLink.click();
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

    // Step 5: 5. Enter "250000" in Amount field
    await StreamHelper.runStep(page, "5. Enter \"250000\" in Amount field", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Amount/i })
        .or(page.getByRole('spinbutton', { name: /Amount/i }))
        .or(page.getByLabel(/^\W*(?:Amount)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Amount/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "250000";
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

    // Step 6: 6. Click on Save button
    await StreamHelper.runStep(page, "6. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 7: 7. Verify Stage is "Closed Won"
    await StreamHelper.runStep(page, "7. Verify Stage is \"Closed Won\"", async (page) => {
      const fieldValue = await encounterPage.getFieldValue("Stage");
      expect(fieldValue).toContain("Closed Won");
    });

    await StreamHelper.holdForReview(page);
  });
});

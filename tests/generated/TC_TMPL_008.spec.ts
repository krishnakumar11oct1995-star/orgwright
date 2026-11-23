import { test, expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { EncounterNotesPage } from '../../pages/EncounterNotesPage';
import { LightningHelpers } from '../../utils/lightning-helpers';
import { StreamHelper } from '../../utils/stream-helper';

test.describe('Sales Cloud - SALES-108', () => {
  let basePage: BasePage;
  let encounterPage: EncounterNotesPage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    encounterPage = new EncounterNotesPage(page);
    await StreamHelper.attach(page, 'TC_TMPL_008');
  });

  test.afterEach(async ({ page }, testInfo) => {
    const failed = testInfo.status !== testInfo.expectedStatus;
    await StreamHelper.detach(failed ? { page, error: testInfo.error?.message } : { page });
  });

  /**
   * SALES-108: Establish Parent-Child Account Hierarchy and View Tree
   */
  test('SALES-108: Establish Parent-Child Account Hierarchy and View Tree', async ({ page }) => {
    // Step 1: 1. Open Accounts tab
    await StreamHelper.runStep(page, "1. Open Accounts tab", async (page) => {
      await basePage.navigateToObjectList("Account", 'Recent');
      await expect(page).toHaveURL(/Account/);
    });

    // Step 2: 2. Click on New button
    await StreamHelper.runStep(page, "2. Click on New button", async (page) => {
      await LightningHelpers.clickButton(page, /New/i);
    });

    // Step 3: 3. Enter "Acme EMEA Regional Office" in Account Name
    await StreamHelper.runStep(page, "3. Enter \"Acme EMEA Regional Office\" in Account Name", async (page) => {
      const exactInput = page.getByRole('textbox', { name: /Account Name/i })
        .or(page.getByRole('spinbutton', { name: /Account Name/i }))
        .or(page.getByLabel(/^\W*(?:Account Name)\W*$/i))
        .filter({ visible: true });
      const nearbyInput = page.locator('records-record-layout-item, .slds-form-element, lightning-textarea, lightning-input').filter({ hasText: /Account Name/i }).locator('textarea, input').filter({ visible: true });
      await exactInput.or(nearbyInput).first().waitFor({ state: 'visible', timeout: 15000 });
      const input = (await exactInput.count()) > 0 ? exactInput.first() : nearbyInput.first();
      const fieldValue = "Acme EMEA Regional Office";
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

    // Step 4: 4. In Parent Account lookup, search and select "Acme Corporation"
    await StreamHelper.runStep(page, "4. In Parent Account lookup, search and select \"Acme Corporation\"", async (page) => {
      throw new Error("Orgwright does not understand this step: \"4. In Parent Account lookup, search and select \"Acme Corporation\"\". Rephrase it or edit the generated code.");
    });

    // Step 5: 5. Click on Save button
    await StreamHelper.runStep(page, "5. Click on Save button", async (page) => {
      await LightningHelpers.clickButton(page, /Save/i);
    });

    // Step 6: 6. Click on "View Account Hierarchy" icon next to the record name
    await StreamHelper.runStep(page, "6. Click on \"View Account Hierarchy\" icon next to the record name", async (page) => {
      await LightningHelpers.clickButton(page, /View Account Hierarchy/i);
    });

    // Step 7: 7. Verify hierarchy view displays "Acme Corporation" as root with "Acme EMEA Regional Office" as child
    await StreamHelper.runStep(page, "7. Verify hierarchy view displays \"Acme Corporation\" as root with \"Acme EMEA Regional Office\" as child", async (page) => {
      throw new Error("Orgwright does not understand this step: \"7. Verify hierarchy view displays \"Acme Corporation\" as root with \"Acme EMEA Regional Office\" as child\". Rephrase it or edit the generated code.");
    });

    await StreamHelper.holdForReview(page);
  });
});

import { BrowserContext, Dialog, Page } from '@playwright/test';

/**
 * Watches the browser while a test runs and answers one question after every step:
 * "what did that action actually do to the screen?"
 *
 * - New tab or window opened  -> later steps run on it automatically; closing it returns to the previous one.
 * - Browser alert / confirm   -> handled by policy (ORGWRIGHT_DIALOGS=accept|dismiss, default accept) and logged.
 * - Modal opened or closed, page navigated, error toast, field errors -> logged as step events.
 *
 * When a step fails, the error tells the tester what was on screen (e.g. an unexpected popup),
 * instead of a bare "timeout waiting for locator".
 */

export interface ScreenState {
  url: string;
  modals: string[];
  errorToasts: string[];
  fieldErrors: string[];
}

export type WatchEventKind =
  | 'new_tab'
  | 'tab_closed'
  | 'dialog'
  | 'modal_opened'
  | 'modal_closed'
  | 'navigated'
  | 'error_toast'
  | 'field_errors';

export interface WatchEvent {
  kind: WatchEventKind;
  detail: string;
}

const MODAL_SELECTOR = [
  'section[role="dialog"]',
  '[role="alertdialog"]',
  '.slds-modal.slds-fade-in-open',
  '.slds-modal__container',
  'lightning-quick-action-panel',
].join(', ');

const ERROR_TOAST_SELECTOR = '.slds-notify_toast.slds-theme_error, .forceToastMessage.slds-theme--error';

const FIELD_ERROR_SELECTOR = [
  'records-record-edit-error',
  '.slds-has-error .slds-form-element__help',
  '.pageLevelErrors',
  'force-record-edit-error-header',
].join(', ');

export class PageWatcher {
  /** Pages in the order they were opened; the last open one is where steps run. */
  private stack: Page[] = [];
  private pending: WatchEvent[] = [];
  private readonly dialogPolicy: 'accept' | 'dismiss';

  constructor(context: BrowserContext, first: Page, private readonly onSwitch?: (page: Page) => void | Promise<void>) {
    this.dialogPolicy = process.env.ORGWRIGHT_DIALOGS === 'dismiss' ? 'dismiss' : 'accept';
    this.track(first);
    context.on('page', (p) => void this.adopt(p));
  }

  /** The page the next step should act on. */
  get active(): Page {
    const open = this.stack.filter((p) => !p.isClosed());
    return open[open.length - 1] ?? this.stack[0];
  }

  /** Events since the last call (new tabs, dialogs, closed tabs). Cleared once read. */
  takeEvents(): WatchEvent[] {
    const out = this.pending;
    this.pending = [];
    return out;
  }

  private track(page: Page): void {
    this.stack.push(page);
    page.on('dialog', (d) => void this.handleDialog(d));
    page.on('close', () => {
      const wasTop = this.stack[this.stack.length - 1] === page;
      this.stack = this.stack.filter((p) => p !== page);
      if (wasTop && this.stack.length) {
        this.pending.push({ kind: 'tab_closed', detail: 'Tab closed; continuing on the previous tab' });
        void this.onSwitch?.(this.active);
      }
    });
  }

  private async adopt(page: Page): Promise<void> {
    this.track(page);
    try {
      await page.waitForLoadState('domcontentloaded', { timeout: 15000 });
    } catch {}
    let url = '';
    try {
      url = page.url();
    } catch {}
    this.pending.push({ kind: 'new_tab', detail: `New tab opened (${url || 'blank'}); next steps run there` });
    await this.onSwitch?.(page);
  }

  private async handleDialog(dialog: Dialog): Promise<void> {
    const verb = this.dialogPolicy === 'accept' ? 'accepted' : 'dismissed';
    this.pending.push({ kind: 'dialog', detail: `Browser ${dialog.type()} "${dialog.message().slice(0, 200)}" was ${verb}` });
    try {
      if (this.dialogPolicy === 'accept') await dialog.accept();
      else await dialog.dismiss();
    } catch {}
  }

  /** Cheap read of what is on screen right now. Never throws. */
  async snapshot(page: Page = this.active): Promise<ScreenState> {
    const empty: ScreenState = { url: '', modals: [], errorToasts: [], fieldErrors: [] };
    if (!page || page.isClosed()) return empty;
    try {
      return await page.evaluate(
        ({ modalSel, toastSel, fieldSel }) => {
          const visible = (el: Element) => {
            const r = (el as HTMLElement).getBoundingClientRect();
            const s = getComputedStyle(el as HTMLElement);
            return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
          };
          const text = (el: Element | null | undefined) => (el?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
          const modals: string[] = [];
          document.querySelectorAll(modalSel).forEach((el) => {
            if (!visible(el)) return;
            // Nested selectors match the same modal more than once; keep only the outermost
            if (el.parentElement?.closest(modalSel)) return;
            const title =
              text(el.querySelector('h1, h2, .slds-modal__title')) ||
              el.getAttribute('aria-label') ||
              text(el).slice(0, 60) ||
              'Untitled popup';
            modals.push(title);
          });
          const errorToasts = Array.from(document.querySelectorAll(toastSel)).filter(visible).map((e) => text(e));
          const fieldErrors = Array.from(document.querySelectorAll(fieldSel)).filter(visible).map((e) => text(e)).filter(Boolean);
          return { url: location.href, modals, errorToasts, fieldErrors };
        },
        { modalSel: MODAL_SELECTOR, toastSel: ERROR_TOAST_SELECTOR, fieldSel: FIELD_ERROR_SELECTOR }
      );
    } catch {
      try {
        return { ...empty, url: page.url() };
      } catch {
        return empty;
      }
    }
  }

  /** What changed between two snapshots, in tester language. */
  static diff(before: ScreenState, after: ScreenState): WatchEvent[] {
    const events: WatchEvent[] = [];
    const strip = (u: string) => u.split(/[?#]/)[0];
    if (before.url && after.url && strip(before.url) !== strip(after.url)) {
      events.push({ kind: 'navigated', detail: `Page changed to ${after.url}` });
    }
    for (const m of after.modals) if (!before.modals.includes(m)) events.push({ kind: 'modal_opened', detail: `Popup opened: "${m}"` });
    for (const m of before.modals) if (!after.modals.includes(m)) events.push({ kind: 'modal_closed', detail: `Popup closed: "${m}"` });
    for (const t of after.errorToasts) if (!before.errorToasts.includes(t)) events.push({ kind: 'error_toast', detail: `Error message: "${t}"` });
    const newFieldErrors = after.fieldErrors.filter((e) => !before.fieldErrors.includes(e));
    if (newFieldErrors.length) events.push({ kind: 'field_errors', detail: `Form errors: ${newFieldErrors.map((e) => `"${e}"`).join(', ')}` });
    return events;
  }

  /** Explains a failed step using what is on screen, so the tester sees the likely cause. */
  static explainFailure(state: ScreenState, events: WatchEvent[]): string {
    const hints: string[] = [];
    if (state.modals.length) hints.push(`A popup is open: "${state.modals[state.modals.length - 1]}". It may be blocking this step. Add a step to fill or close it.`);
    if (state.errorToasts.length) hints.push(`Salesforce shows an error: "${state.errorToasts[0]}".`);
    if (state.fieldErrors.length) hints.push(`The form has errors: ${state.fieldErrors.slice(0, 3).map((e) => `"${e}"`).join(', ')}.`);
    for (const e of events) if (e.kind === 'new_tab' || e.kind === 'dialog' || e.kind === 'tab_closed') hints.push(e.detail + '.');
    return hints.join('\n');
  }
}

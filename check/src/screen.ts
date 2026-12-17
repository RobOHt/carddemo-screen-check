import type { Page } from 'playwright';
import type { ScreenState } from './model.js';

/**
 * Reads the page as a screen. Every field the application renders carries data-field="NAME"
 * (inputs and display fields alike), the message line is ERRMSG with data-message-kind, the
 * field with the cursor is the input carrying autofocus, and a field in error carries
 * aria-invalid (inputs) or the in-error class (display fields).
 */
export async function readScreen(page: Page): Promise<ScreenState> {
  return page.evaluate(() => {
    const fields: Record<string, string> = {};
    const errors: string[] = [];
    const protectedFields: string[] = [];
    const inputFields: string[] = [];
    for (const el of Array.from(document.querySelectorAll('[data-field]'))) {
      const name = el.getAttribute('data-field');
      if (!name || name === 'ERRMSG') continue;
      if (el instanceof HTMLInputElement) {
        fields[name] = el.value;
        inputFields.push(name);
        if (el.readOnly) protectedFields.push(name);
        if (el.getAttribute('aria-invalid') === 'true') errors.push(name);
      } else {
        fields[name] = el.textContent ?? '';
        if (el.classList.contains('in-error')) errors.push(name);
      }
    }
    const message = document.querySelector('[data-field="ERRMSG"]');
    const cursor = document.querySelector('input[autofocus]');
    const buttons = Array.from(document.querySelectorAll('button[data-key]'));
    const keys = buttons.filter((b) => !b.closest('details')).map((b) => b.getAttribute('data-key') ?? '');
    const otherKeys = buttons.filter((b) => b.closest('details')).map((b) => b.getAttribute('data-key') ?? '');
    return {
      path: location.pathname,
      title: document.title,
      isScreen: document.querySelector('form[data-screen]') !== null,
      program: fields['PGMNAME']?.trim() ?? null,
      transaction: fields['TRNNAME']?.trim() ?? null,
      message: message?.textContent ?? '',
      messageKind: message?.getAttribute('data-message-kind') ?? null,
      cursor: cursor?.getAttribute('name') ?? null,
      fields,
      errors,
      protectedFields,
      inputFields,
      keys,
      otherKeys,
      text: document.body?.innerText ?? '',
      plainText: document.querySelector('[data-plain-text]')?.textContent ?? null,
    };
  });
}

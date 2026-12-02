import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { STEP_TEMPLATES, SLOTS, fillTemplate, templateSlots, parseStep, resolveTestSteps, analyzeSteps } = require('../dist/index.js');

const asList = (r) => (Array.isArray(r) ? r : r.steps);

// Every Notes template, filled with sample values, must resolve to the action its note promises
for (const section of STEP_TEMPLATES) {
  for (const t of section.templates) {
    test(`Notes template: ${t.template}`, () => {
      for (const slot of templateSlots(t.template)) assert.ok(SLOTS[slot], `unknown blank <${slot}>`);
      if (!t.expect) return;
      const step = fillTemplate(t.template);
      const [resolved] = asList(resolveTestSteps([step]));
      assert.equal(resolved.action?.type, t.expect, step);
      assert.notEqual(resolved.status, 'review_required', `low confidence: ${step}`);
    });
  }
}

test('No two Notes templates do the same thing', () => {
  const seen = new Map();
  for (const s of STEP_TEMPLATES) for (const t of s.templates) {
    assert.ok(!seen.has(t.template), `duplicate template ${t.template}`);
    seen.set(t.template, true);
  }
});

test('Step check suggests the record type step for "click the patient checkbox" after New', () => {
  const insight = analyzeSteps(asList(resolveTestSteps(['1. Click on New button', '2. click the patient checkbox'])), {})[1];
  assert.equal(insight.status, 'warning');
  assert.ok(insight.issues.some((i) => (i.suggestions || []).includes('2. Select record type "Patient"')));
});

test('Step check flags Click Next right after a record type step', () => {
  const insight = analyzeSteps(asList(resolveTestSteps(['1. Select record type "Patient"', '2. Click on Next button'])), {})[1];
  assert.ok(insight.issues.some((i) => /already clicks Next/.test(i.message)));
});

test('Record type step accepts several word orders', () => {
  for (const s of ['Select record type Patient', 'Choose "NJ Spine Patient" record type', 'Pick the Insurance Carrier record type and click Next']) {
    assert.equal(parseStep(s).actionType, 'select_record_type', s);
  }
});

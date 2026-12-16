import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  normalizeUnit,
  parseAndNormalizeExtractedCrop,
} from './voiceExtraction';

test('normalizeUnit maps singular and plural agricultural units accurately', () => {
  assert.equal(normalizeUnit('basket'), 'baskets');
  assert.equal(normalizeUnit('Baskets'), 'baskets');
  assert.equal(normalizeUnit('crates'), 'crates');
  assert.equal(normalizeUnit('bag'), 'bags');
  assert.equal(normalizeUnit('tons'), 'tonnes');
  assert.equal(normalizeUnit('pounds'), 'lbs');
  assert.equal(normalizeUnit('kilograms'), 'kg');
});

test('addDaysIso advances calendar dates across month and year boundaries', () => {
  assert.equal(addDaysIso('2026-12-16', 1), '2026-12-17');
  assert.equal(addDaysIso('2026-12-31', 1), '2027-01-01');
});

test('parseAndNormalizeExtractedCrop parses valid Gemini JSON output', () => {
  const json = JSON.stringify({
    crop: 'Tomatoes',
    quantity: 15,
    unit: 'baskets',
    location: 'Kaduna road',
    harvestDate: '2026-12-17',
    expectedPrice: 8000,
  });

  const result = parseAndNormalizeExtractedCrop(json, '2026-12-16');
  assert.deepEqual(result, {
    crop: 'Tomatoes',
    quantity: 15,
    unit: 'baskets',
    location: 'Kaduna road',
    harvestDate: '2026-12-17',
    expectedPrice: 8000,
  });
});

test('parseAndNormalizeExtractedCrop throws on invalid JSON or missing crop name', () => {
  assert.throws(() => parseAndNormalizeExtractedCrop('not json', '2026-12-16'));
  assert.throws(() =>
    parseAndNormalizeExtractedCrop(
      JSON.stringify({ crop: '', quantity: 5, unit: 'kg' }),
      '2026-12-16'
    )
  );
});

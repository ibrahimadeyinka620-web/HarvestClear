import test from 'node:test';
import assert from 'node:assert/strict';
import { computeEscrowSummary, createInitialSeedCrops } from './escrowLogic';
import {
  createInitialUssdState,
  parseUssdSellInput,
  processUssdInput,
} from './ussdLogic';

test('initial USSD menu displays *35678# options 1, 2, and 3', () => {
  const state = createInitialUssdState();
  const joined = state.screenLines.join('\n');
  assert.equal(state.step, 'menu');
  assert.match(joined, /\*35678#/);
  assert.match(joined, /1 = sell crop/);
  assert.match(joined, /2 = check pickup/);
  assert.match(joined, /3 = emergency pool/);
});

test('USSD option 1 allows submitting a crop listing via comma-separated text', () => {
  const crops = createInitialSeedCrops();
  const summary = computeEscrowSummary(crops);
  const menuState = createInitialUssdState();

  const step1 = processUssdInput(menuState, '1', crops, summary, '2026-12-16');
  assert.equal(step1.nextState.step, 'sell_crop');

  const step2 = processUssdInput(
    step1.nextState,
    'Tomatoes, 15 baskets, Kaduna road, 8000',
    crops,
    summary,
    '2026-12-16'
  );
  assert.equal(step2.nextState.step, 'sell_confirmed');
  assert.deepEqual(step2.newCropValues, {
    cropName: 'Tomatoes',
    quantity: '15',
    unit: 'baskets',
    location: 'Kaduna road',
    harvestDate: '2026-12-17',
    expectedPrice: '8000',
  });
});

test('USSD option 2 lists reserved pickup schedule from live crops', () => {
  const crops = createInitialSeedCrops();
  const summary = computeEscrowSummary(crops);
  const res = processUssdInput(
    createInitialUssdState(),
    '2',
    crops,
    summary,
    '2026-12-16'
  );
  assert.equal(res.nextState.step, 'check_pickup');
  assert.match(res.nextState.screenLines.join('\n'), /Highland Arabica Parchment/);
});

test('USSD option 3 shows emergency pool balance and supports payout simulation', () => {
  const crops = createInitialSeedCrops();
  const summary = computeEscrowSummary(crops);

  const poolStep = processUssdInput(
    createInitialUssdState(),
    '3',
    crops,
    summary,
    '2026-12-16'
  );
  assert.equal(poolStep.nextState.step, 'emergency_pool');
  assert.match(poolStep.nextState.screenLines.join('\n'), /\$404\.00/);

  const disburseStep = processUssdInput(
    poolStep.nextState,
    '1',
    crops,
    summary,
    '2026-12-16'
  );
  assert.equal(disburseStep.triggerShock, true);
  assert.equal(disburseStep.nextState.step, 'emergency_disbursed');
  assert.match(disburseStep.nextState.screenLines.join('\n'), /\$354\.00/);
});

test('parseUssdSellInput rejects incomplete lines with helpful error', () => {
  const parsed = parseUssdSellInput('Tomatoes', '2026-12-16');
  assert.ok(parsed.error);
  assert.equal(parsed.values, undefined);
});

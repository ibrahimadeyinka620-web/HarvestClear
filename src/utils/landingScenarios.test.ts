import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScenarioPreview, LANDING_SCENARIOS } from './landingScenarios';

test('computeScenarioPreview computes exact deposit, upfront payout, and resilience pool math', () => {
  const preview = computeScenarioPreview('tomatoes-kaduna', 340);

  assert.equal(preview.scenario.crop, 'Roma Tomatoes');
  assert.equal(preview.breakdown.depositAmount, 2000);
  assert.equal(preview.breakdown.upfrontPayoutReady, 4000);
  assert.equal(preview.breakdown.resilienceContribution, 160);
  assert.equal(preview.breakdown.farmerPayout, 7640);
  assert.equal(preview.poolAfterReservation, 500);
  assert.equal(preview.shockPreview.before, 500);
  assert.equal(preview.shockPreview.payout, 50);
  assert.equal(preview.shockPreview.after, 450);
});

test('computeScenarioPreview falls back cleanly to the primary scenario for unknown IDs', () => {
  const preview = computeScenarioPreview('unknown-id', 340);
  assert.equal(preview.scenario.id, LANDING_SCENARIOS[0].id);
});

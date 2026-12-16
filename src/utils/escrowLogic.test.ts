import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_RESILIENCE_POOL_BALANCE,
  DEFAULT_SHOCK_PAYOUT_AMOUNT,
  FARMER_PAYOUT_PERCENTAGE,
  calculateDepositAmount,
  calculateResilienceContribution,
  calculateUpfrontPayoutReady,
  computeEscrowSummary,
  createInitialSeedCrops,
  createListingFromForm,
  formatCurrency,
  reserveCropListing,
  settleCropListing,
  simulateResilienceShock,
  validateCropForm,
} from './escrowLogic';

test('validateCropForm returns errors when required fields are missing or invalid', () => {
  const errors = validateCropForm({
    cropName: ' ',
    quantity: '-5',
    unit: 'kg',
    location: '',
    harvestDate: '',
    expectedPrice: '0',
  });

  assert.ok(errors.cropName);
  assert.ok(errors.quantity);
  assert.ok(errors.location);
  assert.ok(errors.harvestDate);
  assert.ok(errors.expectedPrice);
});

test('validateCropForm passes for valid crop submission', () => {
  const errors = validateCropForm({
    cropName: 'Heirloom Roma Tomatoes',
    quantity: '450',
    unit: 'kg',
    location: 'Salinas Valley, CA',
    harvestDate: '2026-12-22',
    expectedPrice: '1800',
  });

  assert.deepEqual(errors, {});
});

test('deposit (25%), upfront payout ready (50%), and resilience pool (2%) calculations are accurate', () => {
  assert.equal(calculateDepositAmount(1800), 450);
  assert.equal(calculateUpfrontPayoutReady(1800), 900);
  assert.equal(calculateResilienceContribution(1800), 36);
});

test('reserving a crop transitions status, sets 50% upfront payout ready, and adds 2% to resilience pool', () => {
  const initialCrops = createInitialSeedCrops();
  const initialSummary = computeEscrowSummary(initialCrops);

  // Initial seed has 1 reserved crop (₦3,200 expected => ₦800 deposit, ₦1,600 upfront, ₦64 resilience)
  assert.equal(initialSummary.simulatedEscrowBalance, 800);
  assert.equal(initialSummary.upfrontPayoutReadyTotal, 1600);
  assert.equal(initialSummary.farmerPayoutPercentage, FARMER_PAYOUT_PERCENTAGE);
  assert.equal(
    initialSummary.resiliencePoolBalance,
    BASE_RESILIENCE_POOL_BALANCE + 64
  );

  // Add a newly submitted crop (₦1,800) and reserve it
  const newCrop = createListingFromForm(
    {
      cropName: 'Heirloom Roma Tomatoes',
      quantity: '450',
      unit: 'kg',
      location: 'Salinas Valley, CA',
      harvestDate: '2026-12-22',
      expectedPrice: '1800',
    },
    'lot-test-01',
    '2026-12-16T10:00:00.000Z'
  );

  const withNewCrop = [newCrop, ...initialCrops];
  const afterReserve = reserveCropListing(
    withNewCrop,
    'lot-test-01',
    '2026-12-16T10:05:00.000Z'
  );

  const reservedItem = afterReserve.find((c) => c.id === 'lot-test-01');
  assert.equal(reservedItem?.status, 'reserved');
  assert.equal(reservedItem?.depositPaid, 450);
  assert.equal(reservedItem?.upfrontPayoutReady, 900);
  assert.equal(reservedItem?.resilienceContribution, 36);

  const updatedSummary = computeEscrowSummary(afterReserve);
  assert.equal(updatedSummary.simulatedEscrowBalance, 1250);
  assert.equal(updatedSummary.upfrontPayoutReadyTotal, 2500);
  assert.equal(
    updatedSummary.resiliencePoolBalance,
    BASE_RESILIENCE_POOL_BALANCE + 64 + 36
  );
  assert.equal(updatedSummary.reservedCount, 2);
});

test('simulateResilienceShock computes before/after balances and deducts from pool summary', () => {
  const initialCrops = createInitialSeedCrops();
  const initialSummary = computeEscrowSummary(initialCrops);
  assert.equal(initialSummary.resiliencePoolBalance, 404);

  const shock = simulateResilienceShock(
    initialSummary.resiliencePoolBalance,
    DEFAULT_SHOCK_PAYOUT_AMOUNT,
    '2026-12-16T11:00:00.000Z'
  );

  assert.ok(shock);
  assert.equal(shock.beforeBalance, 404);
  assert.equal(shock.payoutAmount, 50);
  assert.equal(shock.afterBalance, 354);

  const afterShockSummary = computeEscrowSummary(initialCrops, [shock]);
  assert.equal(afterShockSummary.resiliencePoolBalance, 354);
  assert.equal(afterShockSummary.resiliencePoolDisbursedTotal, 50);
});

test('settling a reserved crop releases escrow balance while retaining resilience pool funds', () => {
  const initialCrops = createInitialSeedCrops();
  const settled = settleCropListing(initialCrops, 'lot-arabica-03');
  const summary = computeEscrowSummary(settled);

  assert.equal(summary.simulatedEscrowBalance, 0);
  assert.equal(summary.upfrontPayoutReadyTotal, 0);
  assert.equal(summary.settledCount, 1);
  assert.equal(
    summary.resiliencePoolBalance,
    BASE_RESILIENCE_POOL_BALANCE + 64
  );
});

test('formatCurrency formats crop and escrow amounts in Nigerian Naira (NGN)', () => {
  assert.equal(formatCurrency(8000), '₦8,000.00');
  assert.equal(formatCurrency(0), '₦0.00');
});

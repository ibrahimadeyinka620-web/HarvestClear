import type { CropListing, EscrowSummary, ShockEvent } from '../types/crop';
import {
  BASE_RESILIENCE_POOL_BALANCE,
  DEFAULT_SHOCK_PAYOUT_AMOUNT,
  formatCurrency,
  formatHarvestDate,
} from '../utils/escrowLogic';

interface EscrowDashboardProps {
  crops: CropListing[];
  summary: EscrowSummary;
  shockEvents: ShockEvent[];
  onSimulateShock: () => void;
  onSettleCrop: (cropId: string) => void;
  onGoToReservation: () => void;
}

export function EscrowDashboard({
  crops,
  summary,
  shockEvents,
  onSimulateShock,
  onSettleCrop,
  onGoToReservation,
}: EscrowDashboardProps) {
  const poolAddedFromCrops = Math.max(
    0,
    summary.resiliencePoolBalance +
      summary.resiliencePoolDisbursedTotal -
      BASE_RESILIENCE_POOL_BALANCE
  );
  const latestShock = shockEvents[0] ?? null;

  return (
    <section
      id="panel-dashboard"
      role="tabpanel"
      aria-labelledby="tab-dashboard"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-balance font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Escrow &amp; Resilience Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Live escrow deposits, 50% upfront payout readiness, farmer payout share, and resilience pool shock protection.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToReservation}
          className="cursor-pointer self-start whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:self-auto"
        >
          Browse Available Crops
        </button>
      </div>

      {/* Primary Metrics Strip */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div
          data-testid="metric-escrow-balance"
          className="rounded-lg border border-slate-200 bg-white p-6"
        >
          <p className="text-xs font-medium text-slate-500">Simulated Escrow Balance</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
            {formatCurrency(summary.simulatedEscrowBalance)}
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
            Held across {summary.reservedCount}{' '}
            {summary.reservedCount === 1 ? 'reserved lot' : 'reserved lots'}
          </p>
        </div>

        <div
          data-testid="metric-upfront-payout"
          className="rounded-lg border border-slate-200 bg-white p-6"
        >
          <p className="text-xs font-medium text-slate-500">Upfront Payout Ready (50%)</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-emerald-800">
            {formatCurrency(summary.upfrontPayoutReadyTotal)}
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
            50% of reserved crop value marked ready
          </p>
        </div>

        <div
          data-testid="metric-farmer-payout"
          className="rounded-lg border border-slate-200 bg-white p-6"
        >
          <p className="text-xs font-medium text-slate-500">Farmer Payout Percentage</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
            {summary.farmerPayoutPercentage.toFixed(1)}%
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
            Direct to grower · {summary.resiliencePoolPercentage.toFixed(1)}% pool ·{' '}
            {summary.clearingFeePercentage.toFixed(1)}% clearing
          </p>
        </div>

        <div
          data-testid="metric-resilience-pool"
          className="rounded-lg border border-slate-200 bg-white p-6"
        >
          <p className="text-xs font-medium text-slate-500">Resilience Pool Balance</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
            {formatCurrency(summary.resiliencePoolBalance)}
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
            +{formatCurrency(poolAddedFromCrops)} (2% lots) · −
            {formatCurrency(summary.resiliencePoolDisbursedTotal)} payouts
          </p>
        </div>
      </div>

      {/* Resilience Shock Simulation & Allocation */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Resilience Pool Shock Simulation
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Disburse a small {formatCurrency(DEFAULT_SHOCK_PAYOUT_AMOUNT)} relief payout from the resilience pool to buffer weather or transit delays.
              </p>
            </div>
            <button
              type="button"
              disabled={summary.resiliencePoolBalance <= 0}
              onClick={onSimulateShock}
              className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-amber-600 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              Simulate shock
            </button>
          </div>

          {latestShock ? (
            <div
              data-testid="shock-comparison"
              role="status"
              className="mt-5 border-t border-slate-100 pt-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Before balance</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900">
                    {formatCurrency(latestShock.beforeBalance)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Shock payout</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-amber-700">
                    −{formatCurrency(latestShock.payoutAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">After balance</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-emerald-800">
                    {formatCurrency(latestShock.afterBalance)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600">
                {latestShock.reason} ({shockEvents.length}{' '}
                {shockEvents.length === 1 ? 'simulation' : 'simulations'} recorded)
              </p>
            </div>
          ) : (
            <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
              Click &ldquo;Simulate shock&rdquo; to trigger a relief payout and inspect the before and after pool balance.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Contract Settlement Allocation
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Pipeline: {formatCurrency(summary.totalExpectedValue)}
            </p>
          </div>

          <div
            aria-label="Contract allocation split"
            className="mt-5 flex h-3 w-full overflow-hidden rounded bg-slate-100"
          >
            <div
              style={{ width: `${summary.farmerPayoutPercentage}%` }}
              className="bg-emerald-700"
              title={`Farmer Payout ${summary.farmerPayoutPercentage}%`}
            />
            <div
              style={{ width: `${summary.resiliencePoolPercentage}%` }}
              className="bg-teal-600"
              title={`Resilience Pool ${summary.resiliencePoolPercentage}%`}
            />
            <div
              style={{ width: `${summary.clearingFeePercentage}%` }}
              className="bg-slate-400"
              title={`Escrow Clearing ${summary.clearingFeePercentage}%`}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-700" aria-hidden="true" />
              Farmer Payout ({summary.farmerPayoutPercentage.toFixed(1)}%)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" aria-hidden="true" />
              Resilience Pool ({summary.resiliencePoolPercentage.toFixed(1)}%)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-400" aria-hidden="true" />
              Escrow Clearing ({summary.clearingFeePercentage.toFixed(1)}%)
            </span>
          </div>
        </div>
      </div>

      {/* Escrow Holdings Ledger */}
      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Escrow &amp; Reservation Ledger
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {summary.totalListingsCount} total lots
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th scope="col" className="px-6 py-3">
                  Crop Lot
                </th>
                <th scope="col" className="px-4 py-3">
                  Location &amp; Harvest
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Expected Price
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Escrow Deposit
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Upfront Payout (50%)
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Resilience (2%)
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {crops.map((crop) => (
                <tr
                  key={crop.id}
                  data-ledger-crop-id={crop.id}
                  className="transition-colors duration-100 hover:bg-slate-50/60"
                >
                  <td className="px-6 py-3.5 font-medium text-slate-900">
                    <div>{crop.cropName}</div>
                    <div className="text-xs font-normal text-slate-500 tabular-nums">
                      {crop.quantity.toLocaleString()} {crop.unit}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <div>{crop.location}</div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatHarvestDate(crop.harvestDate)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-900">
                    {formatCurrency(crop.expectedPrice)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-medium tabular-nums text-slate-900">
                    {crop.status === 'reserved'
                      ? formatCurrency(crop.depositPaid)
                      : crop.status === 'settled'
                        ? '₦0.00'
                        : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {crop.status === 'reserved' ? (
                      <div>
                        <div className="font-medium text-emerald-800">
                          {formatCurrency(crop.upfrontPayoutReady)}
                        </div>
                        <div className="font-sans text-[11px] font-medium text-emerald-700">
                          Upfront payout ready
                        </div>
                      </div>
                    ) : crop.status === 'settled' ? (
                      <span className="text-slate-500">Disbursed</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                    {crop.resilienceContribution > 0
                      ? formatCurrency(crop.resilienceContribution)
                      : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium">
                    {crop.status === 'reserved' && (
                      <span className="text-amber-700">Reserved · In Escrow</span>
                    )}
                    {crop.status === 'available' && (
                      <span className="text-emerald-700">Open</span>
                    )}
                    {crop.status === 'settled' && (
                      <span className="text-slate-600">Settled</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    {crop.status === 'reserved' ? (
                      <button
                        type="button"
                        onClick={() => onSettleCrop(crop.id)}
                        className="cursor-pointer whitespace-nowrap rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        Release Payout
                      </button>
                    ) : crop.status === 'available' ? (
                      <button
                        type="button"
                        onClick={onGoToReservation}
                        className="cursor-pointer whitespace-nowrap text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        Reserve Lot
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">Paid out</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

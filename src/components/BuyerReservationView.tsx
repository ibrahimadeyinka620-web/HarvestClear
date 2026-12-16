import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import type { CropListing, CropStatus } from '../types/crop';
import {
  calculateDepositAmount,
  formatCurrency,
  formatHarvestDate,
} from '../utils/escrowLogic';

interface BuyerReservationViewProps {
  crops: CropListing[];
  onReserveCrop: (cropId: string) => void;
  onGoToIntake: () => void;
  onGoToDashboard: () => void;
}

type FilterValue = 'all' | CropStatus;

const STATUS_LABELS: Record<CropStatus, string> = {
  available: 'Available for reservation',
  reserved: 'Reserved · Deposit in escrow',
  settled: 'Settled · Paid out',
};

export function BuyerReservationView({
  crops,
  onReserveCrop,
  onGoToIntake,
  onGoToDashboard,
}: BuyerReservationViewProps) {
  const [statusFilter, setStatusFilter] = useState<FilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentReservedId, setRecentReservedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let available = 0;
    let reserved = 0;
    let settled = 0;
    for (const crop of crops) {
      if (crop.status === 'available') available += 1;
      else if (crop.status === 'reserved') reserved += 1;
      else settled += 1;
    }
    return { all: crops.length, available, reserved, settled };
  }, [crops]);

  const filteredCrops = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return crops.filter((crop) => {
      if (statusFilter !== 'all' && crop.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        crop.cropName.toLowerCase().includes(query) ||
        crop.location.toLowerCase().includes(query)
      );
    });
  }, [crops, statusFilter, searchQuery]);

  const recentlyReservedCrop = useMemo(
    () => crops.find((crop) => crop.id === recentReservedId) ?? null,
    [crops, recentReservedId]
  );

  function handleReserveClick(cropId: string) {
    onReserveCrop(cropId);
    setRecentReservedId(cropId);
  }

  return (
    <section
      id="panel-reservation"
      role="tabpanel"
      aria-labelledby="tab-reservation"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-balance font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Buyer Crop Reservation
          </h1>
          <p className="mt-2 text-sm text-slate-600 tabular-nums">
            {counts.available} available lots · {counts.reserved} reserved in escrow ·{' '}
            {counts.settled} settled
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToIntake}
          className="cursor-pointer self-start whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:self-auto"
        >
          List New Crop
        </button>
      </div>

      {recentlyReservedCrop && (
        <div
          role="status"
          className="mt-6 flex flex-col justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50/70 px-5 py-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Deposit paid for &ldquo;{recentlyReservedCrop.cropName}&rdquo;
              </p>
              <p className="mt-0.5 text-xs text-slate-700 tabular-nums">
                {formatCurrency(recentlyReservedCrop.depositPaid)} moved to escrow ·{' '}
                {formatCurrency(recentlyReservedCrop.resilienceContribution)} allocated to
                the resilience pool.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToDashboard}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <span>View Escrow Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search and Segmented Filter Controls */}
      <div className="mt-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div
          role="group"
          aria-label="Filter lots by status"
          className="inline-flex w-fit items-center gap-1 rounded-md border border-slate-200 bg-slate-100/80 p-1"
        >
          {(
            [
              { value: 'all', label: `All (${counts.all})` },
              { value: 'available', label: `Available (${counts.available})` },
              { value: 'reserved', label: `Reserved (${counts.reserved})` },
            ] as const
          ).map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`cursor-pointer whitespace-nowrap shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-700 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="crop-search" className="sr-only">
            Search crop or location
          </label>
          <input
            id="crop-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crop or location..."
            className="block w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700"
          />
        </div>
      </div>

      {/* Crop Lot List */}
      {filteredCrops.length === 0 ? (
        <div className="mt-8 rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No crop lots match your current filter
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Clear your filters or submit a new unsold crop from Farmer Intake.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="cursor-pointer whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={onGoToIntake}
              className="cursor-pointer whitespace-nowrap rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
            >
              Submit Unsold Crop
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4" data-testid="crop-list">
          {filteredCrops.map((crop) => {
            const depositRequired =
              crop.status === 'available'
                ? calculateDepositAmount(crop.expectedPrice)
                : crop.depositPaid;
            const isAvailable = crop.status === 'available';

            return (
              <article
                key={crop.id}
                data-crop-id={crop.id}
                data-crop-status={crop.status}
                className="flex flex-col justify-between gap-5 rounded-lg border border-slate-200 bg-white p-5 transition-colors duration-150 hover:border-slate-300 sm:p-6 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      {crop.cropName}
                    </h2>
                    <span
                      className={`text-xs font-medium ${
                        crop.status === 'available'
                          ? 'text-emerald-700'
                          : crop.status === 'reserved'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {STATUS_LABELS[crop.status]}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
                    {crop.quantity.toLocaleString()} {crop.unit}
                    <span aria-hidden="true" className="mx-2 text-slate-300">
                      ·
                    </span>
                    {crop.location}
                    <span aria-hidden="true" className="mx-2 text-slate-300">
                      ·
                    </span>
                    Harvest {formatHarvestDate(crop.harvestDate)}
                  </p>
                </div>

                <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between lg:border-t-0 lg:pt-0 lg:gap-8">
                  <div className="flex items-center gap-8">
                    <div>
                      <p className="text-xs text-slate-500">Expected price</p>
                      <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                        {formatCurrency(crop.expectedPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">25% deposit</p>
                      <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-emerald-800">
                        {formatCurrency(depositRequired)}
                      </p>
                    </div>
                  </div>

                  {isAvailable ? (
                    <button
                      type="button"
                      onClick={() => handleReserveClick(crop.id)}
                      className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap shrink-0 rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 lg:w-[216px]"
                    >
                      Reserve and pay deposit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToDashboard}
                      className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 lg:w-[216px]"
                    >
                      {crop.status === 'reserved'
                        ? 'Held in Escrow · View'
                        : 'Settled · View Ledger'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

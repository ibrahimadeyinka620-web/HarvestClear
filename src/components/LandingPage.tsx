import { useMemo, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  PhoneCall,
  ShieldCheck,
  Sprout,
  Warehouse,
} from 'lucide-react';
import heroHarvestImg from '../assets/images/hero_harvest_corridor_1797420382407.jpg';
import voiceFarmerImg from '../assets/images/voice_farmer_field_1797420383120.jpg';
import buyerGradingImg from '../assets/images/buyer_market_grading_1797420385248.jpg';
import type { EscrowSummary, TabId } from '../types/crop';
import { formatCurrency } from '../utils/escrowLogic';
import {
  computeScenarioPreview,
  LANDING_SCENARIOS,
} from '../utils/landingScenarios';

interface LandingPageProps {
  summary: EscrowSummary;
  onEnterWorkspace: (targetTab?: TabId) => void;
}

const HERO_IMAGE_SRC = heroHarvestImg;
const VOICE_IMAGE_SRC = voiceFarmerImg;
const HUB_IMAGE_SRC = buyerGradingImg;

const WAVEFORM_HEIGHTS = [14, 24, 18, 32, 22, 36, 20, 28, 16, 30, 22, 14];

export function LandingPage({ summary, onEnterWorkspace }: LandingPageProps) {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    LANDING_SCENARIOS[0].id
  );
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [voiceImgFailed, setVoiceImgFailed] = useState(false);
  const [hubImgFailed, setHubImgFailed] = useState(false);

  const preview = useMemo(
    () =>
      computeScenarioPreview(
        selectedScenarioId,
        summary.resiliencePoolBalance || 340
      ),
    [selectedScenarioId, summary.resiliencePoolBalance]
  );

  return (
    <div data-testid="landing-cover" className="min-h-screen bg-[#F9FAF8] text-slate-900">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="border-b border-[#0B251C]/10 bg-[#F9FAF8]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-editorial whitespace-nowrap shrink-0 text-xl font-semibold tracking-tight text-[#0B251C] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
          >
            HarvestClear
          </a>

          {/* Zone 2: 4 single-line navigation links */}
          <nav
            aria-label="Landing page sections"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#how-it-works"
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors duration-150 hover:border-[#0B251C]/40 hover:text-[#0B251C]"
            >
              How It Works
            </a>
            <a
              href="#channels"
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors duration-150 hover:border-[#0B251C]/40 hover:text-[#0B251C]"
            >
              Voice &amp; USSD
            </a>
            <a
              href="#escrow-model"
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors duration-150 hover:border-[#0B251C]/40 hover:text-[#0B251C]"
            >
              Escrow Model
            </a>
            <a
              href="#resilience"
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors duration-150 hover:border-[#0B251C]/40 hover:text-[#0B251C]"
            >
              Resilience Pool
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterWorkspace('intake')}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#0B251C] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#13382B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B251C]"
            >
              <span>Enter HarvestClear</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section: Deep Canopy Forest canvas with editorial Fraunces headline & 16:9 harvest showcase */}
        <section className="relative overflow-hidden bg-[#0B251C] text-[#F9FAF8]">
          {/* Subtle topographic agricultural contour lines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 720"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M-60 560C180 480 340 590 580 510C820 430 980 280 1240 240C1360 220 1460 180 1520 140"
              stroke="#34D399"
              strokeWidth="1"
            />
            <path
              d="M-60 620C200 540 380 650 640 560C900 470 1040 340 1300 300C1400 285 1480 250 1520 220"
              stroke="#F3C669"
              strokeWidth="0.85"
            />
            <path
              d="M-40 480C170 400 310 500 530 430C750 360 900 210 1160 170C1300 150 1420 110 1510 60"
              stroke="#34D399"
              strokeWidth="0.75"
              strokeDasharray="6 6"
            />
          </svg>

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Hero Left Column */}
              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <p className="animate-fade-up text-xs font-medium tracking-wide text-[#A7C4B8]">
                    Harvest Intake · Escrow Liquidity · Mutual Climate Reserve
                  </p>

                  <h1 className="animate-fade-up-delay-1 font-editorial mt-5 text-[clamp(2.4rem,4.4vw,4rem)] leading-[1.06] font-semibold tracking-[-0.025em] text-balance text-[#F9FAF8]">
                    Turn unsold harvest into funded escrow{' '}
                    <em className="font-normal italic text-[#F3C669]">
                      before spoilage hits.
                    </em>
                  </h1>

                  <p className="animate-fade-up-delay-2 mt-6 max-w-xl text-base leading-relaxed text-[#D4E2DC] sm:text-lg">
                    Growers log perishable lots via WhatsApp voice notes, live
                    speech, or <span className="font-mono text-[#F3C669]">*35678#</span>{' '}
                    USSD. Verified buyers lock a 25% escrow deposit so 50% upfront
                    liquidity clears immediately.
                  </p>

                  <div className="animate-fade-up-delay-3 mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace('intake')}
                      className="inline-flex cursor-pointer items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md bg-[#F3C669] px-5 py-3 text-sm font-semibold text-[#0B251C] transition-colors duration-150 hover:bg-[#F7D488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3C669]"
                    >
                      <span>Enter HarvestClear</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <a
                      href="#escrow-model"
                      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b border-white/30 px-0.5 py-1.5 text-sm font-medium text-[#E6F0EC] transition-colors duration-150 hover:border-[#F3C669] hover:text-[#F3C669] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F3C669]"
                    >
                      <span>Inspect settlement math</span>
                    </a>
                  </div>
                </div>

                <div className="animate-fade-up-delay-4 mt-10 border-t border-white/15 pt-5 text-xs text-[#B5CBBF]">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                    <span>
                      Live Workspace: {summary.availableCount} open{' '}
                      {summary.availableCount === 1 ? 'lot' : 'lots'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {summary.reservedCount} reserved in escrow
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      Resilience pool {formatCurrency(summary.resiliencePoolBalance)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Hero Right Column: 16:9 Editorial Harvest Visual + Live Ledger Scrim */}
              <div className="animate-fade-up-delay-2 lg:col-span-6">
                <div className="relative h-full min-h-[340px] overflow-hidden rounded-xl border border-white/15 bg-[#123327] sm:min-h-[420px]">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_SRC}
                      alt="Harvest baskets of ripe tomatoes and produce staged along a sunlit farm feeder road beside a transport truck"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full min-h-[360px] flex-col items-center justify-center bg-gradient-to-br from-[#133A2C] to-[#0B251C] p-8 text-center">
                      <Sprout
                        className="h-10 w-10 text-[#F3C669]"
                        aria-hidden="true"
                      />
                      <p className="mt-3 font-editorial text-lg font-medium text-white">
                        Harvest Feeder Corridor
                      </p>
                      <p className="mt-1 text-xs text-[#B5CBBF]">
                        Direct field-to-escrow agricultural clearing
                      </p>
                    </div>
                  )}

                  {/* Measured contrast scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061711]/95 via-[#061711]/35 to-transparent"
                  />

                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <p className="text-xs font-medium text-[#D4E2DC]">
                      Active Clearing Ledger Snapshot
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-4 border-t border-white/20 pt-3">
                      <div>
                        <p className="text-[11px] text-[#B5CBBF]">Open Supply</p>
                        <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white sm:text-lg">
                          {summary.availableCount} lots
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#B5CBBF]">Escrow Held</p>
                        <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#F3C669] sm:text-lg">
                          {formatCurrency(summary.simulatedEscrowBalance)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#B5CBBF]">Shock Pool</p>
                        <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-emerald-300 sm:text-lg">
                          {formatCurrency(summary.resiliencePoolBalance)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Grain & Harvest Benchmark Ticker */}
            <div
              aria-label="Interactive commodity and grain price benchmarks"
              className="animate-fade-up-delay-4 mt-10 border-t border-white/15 pt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B5CBBF]">
                <span>
                  Interactive Grain &amp; Harvest Benchmarks — select a lot to preview escrow terms
                </span>
                <span className="font-mono tabular-nums text-[#F3C669]">
                  {preview.scenario.crop}: 50% upfront {formatCurrency(preview.breakdown.upfrontPayoutReady)}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {LANDING_SCENARIOS.map((item) => {
                  const isSelected = item.id === preview.scenario.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedScenarioId(item.id)}
                      className={`group cursor-pointer rounded-lg border px-4 py-3 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3C669] ${
                        isSelected
                          ? 'border-[#F3C669] bg-[#12372A] shadow-xs'
                          : 'border-white/15 bg-[#071B14]/80 hover:border-white/35 hover:bg-[#0F2F23]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {item.crop}
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${
                            isSelected ? 'text-[#F3C669]' : 'text-emerald-300'
                          }`}
                        >
                          {item.priceDelta} 7d
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                        <span className="text-[#B5CBBF]">
                          {item.category} · {item.quantityLabel}
                        </span>
                        <span className="font-semibold text-white">
                          {formatCurrency(item.expectedPrice)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Quantitative Proof Strip */}
        <section
          aria-label="Settlement contract terms"
          className="border-b border-slate-200 bg-white"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-slate-200 px-4 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="py-6 pr-4 lg:py-7 lg:pr-6">
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#0B251C] sm:text-3xl">
                25%
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                Buyer Escrow Deposit
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Locked on reservation before harvest pickup is dispatched.
              </p>
            </div>
            <div className="py-6 pl-4 lg:px-6 lg:py-7">
              <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-700 sm:text-3xl">
                50%
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                Upfront Payout Ready
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Half of expected crop value unlocked immediately for harvest labor.
              </p>
            </div>
            <div className="py-6 pr-4 lg:px-6 lg:py-7">
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#0B251C] sm:text-3xl">
                95.5%
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                Farmer Contract Share
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Transparent net clearing without opaque middleman deductions.
              </p>
            </div>
            <div className="py-6 pl-4 lg:py-7 lg:pl-6">
              <p className="font-mono text-2xl font-semibold tabular-nums text-amber-700 sm:text-3xl">
                2.0%
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                Climate Resilience Reserve
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Automatically funds rapid shock payouts during road or weather events.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: How It Works & Multi-Channel Access (Asymmetric Bento) */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <div id="channels" className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-emerald-800">
                Field-Ready Intake &amp; Buyer Clearing
              </p>
              <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                Built for the feeder road, not just the back office.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              Farmers do not need spreadsheets to list perishable inventory. Speak
              a note, start a live call, or dial a four-digit USSD shortcut.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 01. Spoken Voice & Audio Notes (Span 7) */}
            <article className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-12 lg:col-span-7">
              <div className="relative min-h-[230px] bg-slate-100 sm:col-span-5">
                {!voiceImgFailed ? (
                  <img
                    src={VOICE_IMAGE_SRC}
                    alt="Grower recording a harvest voice note beside fresh baskets of tomatoes in the field"
                    referrerPolicy="no-referrer"
                    onError={() => setVoiceImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-emerald-50 p-6">
                    <AudioLines className="h-8 w-8 text-emerald-700" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="flex flex-col justify-between p-6 sm:col-span-7">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    01. WhatsApp Voice &amp; Audio Notes
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Record directly from the field, upload a WhatsApp clip, or paste
                    a note like &ldquo;15 baskets of tomatoes, Kaduna road, harvest
                    tomorrow, ₦8,000&rdquo;. Structured JSON fields appear for
                    confirmation before publishing.
                  </p>

                  {/* Animated Waveform Visualization */}
                  <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-3.5 py-2.5">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {WAVEFORM_HEIGHTS.map((height, index) => (
                        <span
                          key={index}
                          style={{
                            height: `${height}px`,
                            animationDelay: `${index * 95}ms`,
                          }}
                          className="animate-audio-bar w-1 rounded-sm bg-emerald-700"
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-600">
                      6 fields extracted
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-2">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('intake')}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
                  >
                    <span>Try voice-note intake</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>

            {/* 02. Basic-Phone USSD (*35678#) (Span 5) */}
            <article className="flex flex-col justify-between rounded-xl border border-[#0B251C] bg-[#0B251C] p-6 text-[#F9FAF8] lg:col-span-5">
              <div>
                <h3 className="text-base font-semibold text-white">
                  02. Basic-Phone USSD (*35678#)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#C8DBD2]">
                  Zero smartphone or mobile-data requirement. Farmers dial{' '}
                  <span className="font-mono text-[#F3C669]">*35678#</span> to list
                  crops, inspect pickup dates, or check emergency pool reserves.
                </p>

                {/* Crisp Terminal Graphic */}
                <div className="mt-5 rounded-lg border border-white/15 bg-[#061711] p-4 font-mono text-xs leading-relaxed text-emerald-200">
                  <p className="text-[#F3C669]">USSD Session: *35678#</p>
                  <p className="mt-1">1 = sell crop</p>
                  <p>2 = check pickup</p>
                  <p>3 = emergency pool</p>
                </div>
              </div>

              <div className="mt-5 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('intake')}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#F3C669] hover:text-[#F7D488] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F3C669]"
                >
                  <span>Open USSD simulator</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* 03. Live Two-Way Voice Session (Span 5) */}
            <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  03. Live Conversational Voice
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Growers who prefer speaking naturally can open a live voice
                  session. HarvestClear asks only for missing harvest details,
                  reads confirmation aloud, and populates the form cleanly.
                </p>

                {/* Custom SVG Voice Flow Illustration */}
                <div className="mt-5 rounded-lg bg-slate-50 p-3.5">
                  <svg
                    viewBox="0 0 384 72"
                    fill="none"
                    className="h-auto w-full"
                    role="img"
                    aria-label="Diagram showing spoken audio flowing into structured harvest contract fields"
                  >
                    <rect
                      x="2"
                      y="10"
                      width="104"
                      height="52"
                      rx="6"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text
                      x="54"
                      y="33"
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="11"
                      fontWeight="600"
                    >
                      Live Speech
                    </text>
                    <text
                      x="54"
                      y="48"
                      textAnchor="middle"
                      fill="#475569"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      16 kHz PCM
                    </text>

                    <line
                      x1="106"
                      y1="36"
                      x2="138"
                      y2="36"
                      stroke="#059669"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <circle
                      cx="122"
                      cy="36"
                      r="3.5"
                      fill="#059669"
                      className="animate-ledger-pulse"
                    />

                    <rect
                      x="138"
                      y="10"
                      width="110"
                      height="52"
                      rx="6"
                      fill="#0B251C"
                    />
                    <text
                      x="193"
                      y="33"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="600"
                    >
                      Field Parser
                    </text>
                    <text
                      x="193"
                      y="48"
                      textAnchor="middle"
                      fill="#F3C669"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      6 Contract Keys
                    </text>

                    <line
                      x1="248"
                      y1="36"
                      x2="280"
                      y2="36"
                      stroke="#059669"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />

                    <rect
                      x="280"
                      y="10"
                      width="102"
                      height="52"
                      rx="6"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text
                      x="331"
                      y="33"
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="11"
                      fontWeight="600"
                    >
                      Review Card
                    </text>
                    <text
                      x="331"
                      y="48"
                      textAnchor="middle"
                      fill="#047857"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      Confirm &amp; Post
                    </text>
                  </svg>
                </div>
              </div>

              <div className="mt-5 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('intake')}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start live voice intake</span>
                </button>
              </div>
            </article>

            {/* 04. Verified Buyer Aggregation & Dispatch (Span 7) */}
            <article className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-12 lg:col-span-7">
              <div className="flex flex-col justify-between p-6 sm:col-span-7">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    04. Buyer Reservation &amp; Escrow Locking
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Wholesale buyers inspect live harvest lots sorted by pickup
                    date and location. Clicking &ldquo;Reserve and pay deposit&rdquo;
                    commits 25% into escrow, unlocks 50% upfront farmer liquidity,
                    and routes 2% into the resilience reserve.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                    <span>Available lots: {summary.availableCount}</span>
                    <span aria-hidden="true">·</span>
                    <span>Reserved contracts: {summary.reservedCount}</span>
                  </div>
                </div>

                <div className="mt-5 pt-2">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('reservation')}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-emerald-800 hover:text-emerald-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
                  >
                    <span>Browse buyer reservation board</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="relative min-h-[230px] bg-slate-100 sm:col-span-5">
                {!hubImgFailed ? (
                  <img
                    src={HUB_IMAGE_SRC}
                    alt="Sorted crates of heirloom tomatoes, yellow maize, and cassava in a bright regional aggregation hub"
                    referrerPolicy="no-referrer"
                    onError={() => setHubImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-slate-100 p-6">
                    <Warehouse className="h-8 w-8 text-slate-600" aria-hidden="true" />
                  </div>
                )}
              </div>
            </article>
          </div>
        </section>

        {/* Section 3: Interactive Settlement Model & Climate Resilience Simulation */}
        <section
          id="escrow-model"
          className="border-y border-slate-200 bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wide text-emerald-800">
                  Interactive Clearing Architecture
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-balance text-slate-900 sm:text-4xl">
                  See how every reserved contract splits across escrow and shock protection.
                </h2>
              </div>

              {/* Interactive Scenario Tabs */}
              <div
                role="tablist"
                aria-label="Harvest settlement scenarios"
                className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 sm:w-fit sm:flex-nowrap sm:shrink-0"
              >
                {LANDING_SCENARIOS.map((item) => {
                  const isActive = item.id === preview.scenario.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedScenarioId(item.id)}
                      className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left: Live Animated SVG Escrow Flow & Breakdown */}
              <div className="rounded-xl border border-slate-200 bg-[#F9FAF8] p-6 sm:p-7 lg:col-span-7">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {preview.scenario.intakeChannel} · {preview.scenario.corridor}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">
                      {preview.scenario.crop} ({preview.scenario.quantityLabel})
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Expected Contract Value</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#0B251C]">
                      {formatCurrency(preview.scenario.expectedPrice)}
                    </p>
                  </div>
                </div>

                {/* Animated Settlement Path SVG */}
                <div className="mt-6">
                  <svg
                    viewBox="0 0 640 164"
                    fill="none"
                    className="h-auto w-full"
                    role="img"
                    aria-label="Escrow settlement flow separating buyer deposit into upfront liquidity, farmer settlement, and resilience pool"
                  >
                    {/* Buyer Deposit Node */}
                    <rect
                      x="4"
                      y="46"
                      width="156"
                      height="72"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text x="20" y="72" fill="#475569" fontSize="11" fontWeight="500">
                      Buyer Deposit (25%)
                    </text>
                    <text
                      x="20"
                      y="98"
                      fill="#0B251C"
                      fontSize="16"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {formatCurrency(preview.breakdown.depositAmount)}
                    </text>

                    {/* Flow paths */}
                    <path
                      d="M160 82 H224"
                      stroke="#059669"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <circle
                      cx="192"
                      cy="82"
                      r="4"
                      fill="#059669"
                      className="animate-ledger-pulse"
                    />

                    {/* Escrow Hub Node */}
                    <rect
                      x="224"
                      y="38"
                      width="160"
                      height="88"
                      rx="8"
                      fill="#0B251C"
                    />
                    <text x="242" y="66" fill="#A7C4B8" fontSize="11" fontWeight="500">
                      Upfront Ready (50%)
                    </text>
                    <text
                      x="242"
                      y="92"
                      fill="#F3C669"
                      fontSize="17"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {formatCurrency(preview.breakdown.upfrontPayoutReady)}
                    </text>
                    <text x="242" y="112" fill="#D4E2DC" fontSize="10">
                      Released on pickup lock
                    </text>

                    {/* Branch paths to right outputs */}
                    <path
                      d="M384 64 C420 64 420 34 452 34"
                      stroke="#059669"
                      strokeWidth="1.75"
                    />
                    <path
                      d="M384 98 C420 98 420 128 452 128"
                      stroke="#D97706"
                      strokeWidth="1.75"
                    />

                    {/* Farmer Net Settlement */}
                    <rect
                      x="452"
                      y="6"
                      width="184"
                      height="62"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text x="468" y="30" fill="#475569" fontSize="11" fontWeight="500">
                      Farmer Net (95.5%)
                    </text>
                    <text
                      x="468"
                      y="52"
                      fill="#047857"
                      fontSize="15"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {formatCurrency(preview.breakdown.farmerPayout)}
                    </text>

                    {/* Resilience Pool */}
                    <rect
                      x="452"
                      y="94"
                      width="184"
                      height="62"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                    />
                    <text x="468" y="118" fill="#475569" fontSize="11" fontWeight="500">
                      Resilience Pool (+2.0%)
                    </text>
                    <text
                      x="468"
                      y="140"
                      fill="#B45309"
                      fontSize="15"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      +{formatCurrency(preview.breakdown.resilienceContribution)}
                    </text>
                  </svg>
                </div>

                {/* Clean horizontal allocation bar */}
                <div className="mt-6">
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      style={{ width: '95.5%' }}
                      className="bg-emerald-700"
                      title="Farmer net payout (95.5%)"
                    />
                    <div
                      style={{ width: '2.0%' }}
                      className="bg-amber-500"
                      title="Resilience pool (2.0%)"
                    />
                    <div
                      style={{ width: '2.5%' }}
                      className="bg-slate-400"
                      title="Escrow clearing fee (2.5%)"
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                    <span>
                      95.5% Farmer Payout ({formatCurrency(preview.breakdown.farmerPayout)})
                    </span>
                    <span>
                      2.0% Resilience Pool ({formatCurrency(preview.breakdown.resilienceContribution)})
                    </span>
                    <span>
                      2.5% Clearing Fee ({formatCurrency(preview.breakdown.platformFee)})
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Resilience Pool & Shock Protection Proof */}
              <div
                id="resilience"
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F9FAF8] p-6 sm:p-7 lg:col-span-5"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Mutual Climate &amp; Transit Protection</span>
                  </div>

                  <h3 className="font-editorial mt-3 text-2xl font-semibold tracking-tight text-slate-900">
                    Automatic shock buffer built into every trade.
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    When flash flooding or a transport delay strikes, farmers do
                    not wait weeks for an insurance claim. HarvestClear’s mutual
                    pool disburses immediate relief and records exact before/after
                    balances.
                  </p>

                  {/* Concrete Quantitative Before/After Preview */}
                  <div className="mt-6 border-t border-slate-200 pt-5">
                    <p className="text-xs font-medium text-slate-500">
                      Simulated Shock Relief Preview ({preview.scenario.crop})
                    </p>
                    <dl className="mt-3 grid grid-cols-3 gap-3">
                      <div>
                        <dt className="text-[11px] text-slate-500">Before Shock</dt>
                        <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                          {formatCurrency(preview.shockPreview.before)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">Relief Payout</dt>
                        <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-amber-700">
                          -{formatCurrency(preview.shockPreview.payout)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-500">After Shock</dt>
                        <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-emerald-700">
                          {formatCurrency(preview.shockPreview.after)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('dashboard')}
                    className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#0B251C] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#13382B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B251C]"
                  >
                    <span>Open Escrow Dashboard</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    Current pool: {formatCurrency(summary.resiliencePoolBalance)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Call-to-Action Band */}
        <section className="bg-[#0B251C] py-16 text-[#F9FAF8]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-editorial text-3xl font-semibold tracking-tight text-balance text-white sm:text-4xl">
                Move from spoken harvest notes to verified escrow in under a minute.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#C8DBD2] sm:text-base">
                Submit a crop lot via voice or USSD, reserve inventory as a
                buyer, and trigger a resilience shock payout inside the live
                workspace.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onEnterWorkspace('intake')}
                className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-[#F3C669] px-5 py-3 text-sm font-semibold text-[#0B251C] transition-colors duration-150 hover:bg-[#F7D488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3C669]"
              >
                <span>Launch HarvestClear</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-editorial text-base font-semibold text-[#0B251C]">
              HarvestClear
            </span>
            <span aria-hidden="true">·</span>
            <span>Agricultural Harvest Intake &amp; Escrow Clearing</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onEnterWorkspace('intake')}
              className="cursor-pointer whitespace-nowrap font-medium text-slate-700 hover:text-[#0B251C] hover:underline"
            >
              Farmer Intake
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('reservation')}
              className="cursor-pointer whitespace-nowrap font-medium text-slate-700 hover:text-[#0B251C] hover:underline"
            >
              Buyer Reservation
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="cursor-pointer whitespace-nowrap font-medium text-slate-700 hover:text-[#0B251C] hover:underline"
            >
              Escrow Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

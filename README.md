# HarvestClear

> **Fifteen baskets of ripe tomatoes don't wait for a web form.**  
> Voice, audio, and `*35678#` USSD harvest intake paired with instant buyer escrow and a mutual climate shock-relief pool for smallholder farmers.

**Live Application:** [HarvestClear Live Demo](https://ais-pre-glfusz55wjrpdt2lfvnkln-224750546802.europe-west2.run.app)  
**Track:** AI and Agents (`#zurahack` · `@zura_hack`)

---

## Why HarvestClear Exists: The 4:15 PM Feeder Road Problem

Imagine standing beside **15 woven baskets of Roma tomatoes** on a dusty feeder road outside Kaduna at 4:15 PM.

Months of planting, weeding, irrigation, and sunrise picking sit in those crates. By tomorrow afternoon in thirty-four-degree heat, soft spots will spread. By the day after, half the harvest will be unsellable.

Three kilometers away, a wholesale buyer has a half-empty cold truck and cash ready to buy—but won't send an advance without confirmed quantities, pickup coordinates, and escrow protection. Meanwhile, the typical "digital agriculture marketplace" asks that farmer to download an app, verify an email address, select dropdown categories on a cracked screen, and type out an invoice while swatting away flies.

**So the trade never happens. Good food rots on the roadside, and a family absorbs a loss that wipes out a season.**

**HarvestClear** was built around one conviction: **a farmer should never lose a harvest because a software form stood in the way.** If a grower can leave a 10-second WhatsApp voice note, talk naturally to a voice assistant, or punch `1` on a basic feature-phone `*35678#` menu, AI can turn their spoken reality into a verifiable escrow contract before the sun goes down.

---

## 1. Project Overview (3W1H)

| Question | Answer |
| :--- | :--- |
| **What problem does it solve?** | Eliminates post-harvest spoilage and buyer counterparty distrust by turning raw farmer speech, audio notes, and USSD replies into structured escrow listings with instant upfront liquidity and mutual shock protection. |
| **Who is it for?** | **Smallholder farmers** selling perishable produce and grains (Roma tomatoes, yellow maize, white sorghum, paddy rice) without web-form friction, and **wholesale buyers / aggregators** locking pickup lots with verifiable escrow terms. |
| **Why does it matter?** | Liquidity on harvest day decides whether a farmer sells at fair value or dumps spoiled crates at a loss. Locking a **25% buyer deposit** unlocks **50% immediate upfront payout readiness** while automatically routing **2%** into a community climate and transit shock reserve. |
| **How does it work?** | An editorial cover page previews live commodity & grain benchmarks synced to an interactive settlement diagram, leading into a three-tab operational workspace: **Farmer Intake (Tab 1)**, **Buyer Reservation (Tab 2)**, and **Escrow & Resilience Dashboard (Tab 3)**. |

---

## 2. What Makes HarvestClear Stand Out

- **Three Zero-Barrier Intake Paths Wired to One Ledger**
  - **Real-Time Two-Way Voice Agent**: Farmers speak naturally; an interactive voice agent asks only for missing fields and populates the listing live via tool calling while speaking back warm confirmation.
  - **WhatsApp Voice-Note & Audio Extractor**: Farmers paste a message like *"15 baskets of tomatoes, Kaduna road, harvest tomorrow, ₦8,000"*—or record/upload an actual audio clip—and review structured JSON before confirming.
  - **`*35678#` USSD Simulator**: Basic-phone keypad workflow (`1 = sell crop`, `2 = check pickup`, `3 = emergency pool`) operating without any external telecom gateway.
- **Interactive Grain & Produce Benchmark Preview**
  - Right on the landing hero, buyers and reviewers can toggle live benchmark lots (**Roma Tomatoes**, **Yellow Maize**, **White Sorghum**, **Paddy Rice**) and watch the upfront liquidity readout, SVG settlement pipeline, and `$50.00` shock-relief math recalculate in sync.
- **Built-In Mutual Climate & Transit Shock Pool**
  - Every buyer reservation automatically contributes **2% of expected contract value** into a shared resilience buffer, allowing immediate shock disbursements (demonstrated with an auditable **Before / Payout / After** `$50.00` relief trigger).
- **Human-in-the-Loop AI Verification**
  - No AI extraction is ever published blindly. Every parsed listing (`crop`, `quantity`, `unit`, `location`, `harvestDate`, `expectedPrice`) is rendered explicitly for farmer confirmation before entering the buyer reservation marketplace.

---

## 3. AI, Agents & Technical Architecture

HarvestClear uses `@google/genai` strictly server-side behind Express HTTP routes and a WebSocket proxy so `GEMINI_API_KEY` never leaves the server.

### Explicit Gemini Model Pipeline

| Capability | Model / API | Exact Implementation |
| :--- | :--- | :--- |
| **Voice-Note JSON Extraction** | `gemini-3.5-flash-lite` (`ai.interactions.create`) | Enforces a strict JSON schema (`crop`, `quantity`, `unit`, `location`, `harvestDate`, `expectedPrice`), strips currency symbols, and resolves relative dates like `"today"` or `"tomorrow"` against the farmer's local ISO date (`POST /api/extract-crop`). |
| **Recorded / Uploaded Audio** | `gemini-3.5-transcribe` → `gemini-3.5-flash-lite` | Transcribes browser-recorded `MediaRecorder` clips or uploaded audio files (`audio/webm`, `audio/mp3`, etc.), then extracts and normalizes structured crop fields (`POST /api/extract-crop-audio`). |
| **Conversational Voice Agent** | `gemini-4-live` (`liveAi.live.connect` over `/live` WS) | Streams bidirectional 16 kHz / 24 kHz PCM audio via Web Audio API, supports spoken barge-in interruptions, asks brief follow-up questions for missing details, and invokes the **`fillHarvestFields`** `FunctionDeclaration` tool to populate the farmer's confirmation card in real time. |

### Deterministic Settlement Math

Every contract reservation uses pure, unit-tested arithmetic in `src/utils/escrowLogic.ts`:

| Allocation Line | Formula | Purpose |
| :--- | :--- | :--- |
| **Buyer Reservation Deposit** | `25.0%` of expected lot price | Locked into simulated escrow when a buyer clicks **Reserve and pay deposit**. |
| **Upfront Liquidity Ready** | `50.0%` of expected lot price | Marked ready immediately upon reservation so the grower gets harvest-day cash flow. |
| **Estimated Farmer Payout** | `95.5%` of expected lot price | Net share committed to the grower upon settlement. |
| **Resilience Pool Allocation** | `2.0%` of expected lot price | Automatically seeds the mutual weather and transit shock reserve. |
| **Escrow Clearing Fee** | `2.5%` of expected lot price | Covers verification and clearing operations. |
| **Shock Relief Disbursement** | `$50.00` default payout | Deducted transparently from the resilience pool with immutable before/after audit rows. |

### Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, Web Audio API PCM capture & playback
- **Backend & Real-Time Proxy:** Node.js, Express, `ws` WebSocket Server
- **AI SDK:** `@google/genai` (`ai.interactions.create` + `liveAi.live.connect` function calling)
- **Testing:** Built-in `node:test` + `node:assert/strict` executed via `tsx` across escrow math, voice/date normalization, PCM audio encoding, USSD state transitions, and landing scenario calculations

---

## 4. Two-Minute Judge Walkthrough

1. **Cover Page & Grain Benchmarks (`/`)**  
   Inspect the hero section and toggle between **Roma Tomatoes**, **Yellow Maize**, **White Sorghum**, and **Paddy Rice**. Watch the upfront liquidity headline and `#escrow-model` settlement SVG update dynamically, then click **Enter HarvestClear** (or append `?autostart=1` to jump straight into the workspace).
2. **Farmer Intake (`Tab 1`)**  
   - **WhatsApp Voice Note:** Click **Use sample note** (`"15 baskets of tomatoes, Kaduna road, harvest tomorrow, ₦8,000"`), or record/upload audio, click **Extract Crop Details**, inspect the JSON preview, and confirm.
   - **Live Voice Agent:** Switch to **Live Voice**, start a session, speak or send a test message, and watch `fillHarvestFields` populate the fields live.
   - **USSD `*35678#`:** Reply `1` to list a crop (`Tomatoes, 15 baskets, Kaduna road, 8000`), `2` to check pickup status, or `3` to inspect or trigger the emergency pool.
3. **Buyer Reservation (`Tab 2`)**  
   Filter or search listings and click **Reserve and pay deposit** on any available crop lot.
4. **Escrow & Resilience Dashboard (`Tab 3`)**  
   Confirm that **Simulated Escrow Balance** increased by 25%, **Upfront Payout Ready** shows 50%, and **Resilience Pool Balance** grew by 2%. Click **Simulate shock** to disburse `$50.00` and inspect the **Before balance / Shock payout / After balance** audit comparison.

---

## 5. Running Locally & Verifying Tests

### Prerequisites
- Node.js 20+
- A Gemini API key configured as `GEMINI_API_KEY` (only required for live AI voice/audio/text extraction endpoints; manual intake, USSD, buyer reservation, and escrow simulation run deterministically out of the box).

### Setup & Commands

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and set GEMINI_API_KEY="your-key-here"

# 3. Start full-stack dev server (Express + Vite + /live WebSocket on port 3000)
npm run dev

# 4. Run the unit test suite (19 tests covering escrow math, voice parsing, USSD, PCM audio & scenarios)
npm test

# 5. Typecheck and build for production
npm run lint
npm run build
```

### API Endpoints

- `GET /api/health` — Returns service readiness, configured model aliases, and whether `GEMINI_API_KEY` is present.
- `POST /api/extract-crop` — Accepts `{ transcript, referenceDate }` and returns normalized JSON via `gemini-3.5-flash-lite`.
- `POST /api/extract-crop-audio` — Accepts `{ audioBase64, mimeType, referenceDate }`, transcribes with `gemini-3.5-transcribe`, and extracts structured JSON via `gemini-3.5-flash-lite`.
- `WS /live` — Bidirectional PCM audio & text proxy to `gemini-4-live` with `fillHarvestFields` tool calling.

---

## Links & Contact

- **Live App:** https://ais-pre-glfusz55wjrpdt2lfvnkln-224750546802.europe-west2.run.app
- **Contact:** ibrahimadeyinka620@gmail.com

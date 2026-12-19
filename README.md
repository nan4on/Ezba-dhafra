# Ezba (عزبة) — AI Smart Farming Assistant

> Bilingual Arabic/English farm app for small camel and date palm farms in Al Dhafra, UAE.

**Tatweer Hackathon Edition 2 · Track 1 — Environment · Team Medtech Pioneers**
🌐 **Live demo: https://ezba-app.onrender.com** (free hosting: the first load can take 30–60 seconds while the server wakes up)

---

## The Problem

Camel farming is a big part of life and heritage in Al Dhafra, from the Liwa oases to Madinat Zayed and Ghayathi. Herds graze far from towns, often with weak or no mobile signal, and the daily care is often done by hired workers rather than the owner. Early signs of illness (eating less, limping, swelling, losing condition) are easy to miss, and the nearest vet can be far away. Most farm apps are in English, need a constant connection and are made for city users.

**Target users:** owners of small camel and date palm farms in Al Dhafra, and the workers who look after the animals every day.

---

## Solution

Ezba (عزبة, the Emirati word for a desert farm where camels are kept) is a bilingual web app that installs on any phone from the browser, with no app store. It combines a photo health check, herd and grove records, and a simple daily log for workers.

### Core Features

| Feature | Detail |
|---|---|
| 🐪 Camel photo check | Our own YOLOv8 classification model (5.6 MB, ONNX) runs on the phone, even offline. It gives a risk level (Low, Medium or High), not a disease name. An online check of the photo (Qwen via Groq) rejects wrong or blank photos and lists visible signs. |
| 🌴 Palm photo check | MobileNetV2 model on the FastAPI backend labels a palm healthy or diseased, with the same online photo check. The palm model was trained on few photos, so when the photo check is confident it decides. |
| 👷 Worker daily log | **New since Milestone 3.** Arabic-first screen for workers: mark which camels ate and drank, log litres of water, report a problem with a photo, and send the day's report to the owner on WhatsApp. |
| 🤖 Farming chatbot | GPT-OSS 120B via Groq, with farm context, for questions about camels, palms and the Al Dhafra climate |
| 📊 Herd records | Farm health score (0–100), weight trend, vaccine reminders, breeding calendar |
| 🌾 Grove records | Irrigation log (litres per session), harvest season by variety, daily care checklists |
| 💰 Expenses | Spending by category (feed, water, medicine, vaccine, labour, equipment) in AED |
| 🌤️ Weather warnings | Live Liwa weather from Open-Meteo, with heat, wind and sandstorm warnings |
| 📱 Offline | Service worker caches the app shell and the camel model, so records and the camel check work without signal |
| 🇦🇪 Bilingual | Full Arabic (right to left) and English, switchable at any time |
| 🚨 WhatsApp | Daily farm summary through CallMeBot, emergency contacts (Al Dhafra agricultural and veterinary services, 800 555) |
| 🖨️ Health passport | Printable one-page record per camel, with a QR code, for vet visits |

---

## How Real People Tested It

We tested the working core with two camel owners outside the team (roles only, no names).

1. **A camel owner who runs his farm through hired workers.** He found it easy to use. His camels correctly came back Low risk, but he had no sick animals to test. He said the Arabic option means he can hand it to his workers so they log daily food and water while he follows the farm remotely, without visiting every day.
2. **An owner of camels and date palms.** His palm came back healthy. His camel came back "Needs a vet" for very poor body condition and a visible rib cage, which he confirmed was right. He said the expense breakdown would help him decide where to spend.

**What we learned and changed**

- Arabic is essential, not a bonus: it lets owners hand the app to the workers who do the daily care. Our users are workers as well as owners. **We built the worker daily log** (see below) because of this.
- Expense tracking matters to farmers, so it stays a core feature.

---

## Changes Since Milestone 3

- **Worker daily log** (`naqa/src/pages/Worker.js`, `naqa/src/utils/workerLink.js`), built from tester 1's feedback:
  - Opens in Arabic, with big buttons: "أكلت" (ate) and "شربت" (drank) for each camel, plus "all ate / all drank".
  - Litres of water given today.
  - Problem report: which camel, what the worker saw, and a photo from the camera.
  - One button sends the day's report to the owner on WhatsApp. With photos, the phone's share sheet sends the photos too. Offline, WhatsApp sends it when the signal comes back.
  - The owner sends a **worker link** once. It sets up the worker's phone with the same camel names and the owner's WhatsApp number, with no account and no server.
  - Ticks from the worker log feed the same daily care records as the rest of the app, so the farm health score and today's jobs update.
- **README corrected:** removed claims the demo can't back up, fixed the track name and the run instructions, and added the sections below.

---

## Existing Solutions and How Ezba Differs

| What exists | What it does | Gap Ezba fills |
|---|---|---|
| General herd apps (e.g. HerdHelp, HerdView) | Livestock records and tracking, mainly for cattle | English only, cloud-based, no camel health check |
| AI livestock health apps (e.g. Uhuru Herd Health) and cattle disease apps | Photo-based health insights | Built for cattle; many send the photo to a server, so they fail with no signal |
| Drone camel monitoring (KAUST research, Saudi Arabia) | Counts and locates camel herds from the air | Needs a drone; does not check individual health or support daily care |
| Plant disorder apps (e.g. Dr. Nabat, ICBA) | Detect disorders in crops such as tomato, capsicum and cucumber | Not for date palms or camels |
| Palm pest detection (e.g. Palmear) | Red palm weevil detection using acoustics | Needs special hardware; one pest only |

**What is new in Ezba:** one Arabic-first app for both camels and date palms; a camel risk check that runs on the phone with no signal; two models checking each photo and saying "not sure" instead of guessing; and a worker-to-owner daily report over WhatsApp, made for farms where hired workers do the daily care.

---

## Feasibility

| Question | Answer |
|---|---|
| Who runs it | Team Medtech Pioneers maintains the code and hosting during the pilot. The app needs no farm-side setup: owners and workers open a link. |
| What it costs | Free for farmers. Hosting is on Render's free tier; the chatbot and online photo check use Groq's free tier. Weather (Open-Meteo) and WhatsApp links cost nothing. |
| Infrastructure | No database: farm data stays on the phone (localStorage), which also keeps it private. The camel check and records work offline. |
| Limits we know about | Free hosting sleeps when idle (30–60 s first load). Free API tiers have rate limits. Data does not sync between phones yet; the worker link and the WhatsApp report bridge owner and worker for now. |
| Hardware | Any recent smartphone with a browser. |

---

## Impact

- **Who benefits:** camel and date palm owners in Al Dhafra, and their workers.
- **Earlier vet visits:** a camel flagged "Needs a vet" from a photo gets seen sooner; in testing, the app correctly flagged a camel in very poor body condition.
- **Less driving out to check:** owners follow daily food, water and problems through the worker report instead of visiting every day.
- **Water:** the worker log and the palm irrigation log record litres used per day. This gives a baseline for water use per farm. We have not yet measured litres saved; that needs a few weeks of logs on real farms.

---

## AI Tools Used

| Tool | Used for |
|---|---|
| Claude (Anthropic) | Coding help. The 10 commits authored as "Claude" were made with Claude as a coding assistant, then reviewed and merged by team member **Siraj El Andary** through pull requests #1–#5. |
| YOLOv8 (Ultralytics) | Training our camel risk model |
| MobileNetV2 (TensorFlow) | Training our palm model |
| Groq: GPT-OSS 120B | The in-app farming chatbot |
| Groq: Qwen | The online photo check |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (from a CDN, no build step), htm, plain CSS |
| AI — Camel | ONNX Runtime Web, `camel_triage_model.onnx` (YOLOv8 classification) |
| AI — Palm | FastAPI + ONNX Runtime (Python), MobileNetV2 converted with tf2onnx |
| AI — Photo check | Groq API, Qwen |
| AI — Chatbot | Groq API, GPT-OSS 120B |
| Weather | Open-Meteo API (no key, no cost) |
| WhatsApp | wa.me links (worker report), CallMeBot (daily summary) |
| Backend | FastAPI + Uvicorn, Python 3.12 |
| Deployment | Render (free tier), auto-deploy from GitHub |
| Offline | Service worker cache |

---

## How to Run

### Option 1 — Live (no setup)
Open **https://ezba-app.onrender.com** in any browser.
> The first load can take 30–60 seconds while the free server wakes up.

To try worker mode: **More → Worker daily log**, or the "Open worker log" button on the home page.

### Option 2 — Local
```bash
git clone https://github.com/nan4on/Ezba-dhafra.git
cd Ezba-dhafra
cd backend && pip install -r requirements.txt && python -m uvicorn main:app --port 8000
```
Then open **http://localhost:8000** (the backend also serves the frontend).

> The chatbot and online photo check need a `GROQ_API_KEY` in a `.env` file at the repo root (see `.env.example`). Without it, everything else works, the chatbot shows an error, and photo checks use our own models only.

---

## About the Models

- **Camel model:** YOLOv8 classification, exported to ONNX. It gives a risk level (Low, Medium, High), not a disease name: the dataset was too small to name diseases reliably, so 7 conditions were grouped into 3 levels. About 83% accuracy on a held-out test set, and no High-risk case was ever rated Low. It is a screening aid for a vet, not a diagnosis.
- **Palm model:** MobileNetV2, healthy or diseased. It was trained on few photos and tends to call healthy palms diseased, so the app does not show its confidence number and lets a confident online photo check decide.

---

## Team

Abdallah M. H. Qudaih · Hanan Zyad Aljaber · Siraj El Andary · Sama Yahya

**Institution:** Abu Dhabi University
**Hackathon:** Tatweer Hackathon Edition 2 · Al Dhafra · Track 1 — Environment

For feedback and bug reports, contact Medtech Pioneers.

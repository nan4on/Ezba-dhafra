# Ezba (عزبة): Notes for the Judges

Tatweer Hackathon Edition 2, Al Dhafra. Track 1: Environment. Team Medtech Pioneers.

- Live app: https://ezba-app.onrender.com (free hosting, so the first load can take 30 to 60 seconds while the server wakes up)
- Code: https://github.com/nan4on/Ezba-dhafra
- Project overview: [README.md](README.md)

This file collects the evidence in one place: the app working on real farms, how the data flows, how to run the code, what is new, and which parts are live and which use sample data.

## 1. The system working

Ezba has no custom hardware. It runs in the browser of any smartphone and can be installed from the browser like an app, so the proof below is the app running on phones and on real animals.

### Testing with camel owners

Two camel owners outside the team used the live app on their own animals and sent us their results on WhatsApp. We have hidden their names and profile photos.

**Tester 1** runs his farm through hired workers. His camel came back Low risk, which matched: his animals were healthy. He asked for Arabic so that his workers could log daily food and water while he follows the farm from home. The worker daily log was built in response.

<img src="docs/user-testing/tester1-1-invite-and-reply.png" width="260"> <img src="docs/user-testing/tester1-2-camel-scan-and-arabic-request.png" width="260">

**Tester 2** keeps camels and date palms. He scanned a thin camel, and the app answered "Needs a vet", listing very poor body condition and a visible rib cage. He confirmed this was correct. His palm came back healthy. He also said the expense breakdown would help him plan his spending. The amounts on that screen are the app's demo farm, not his own figures (see section 5).

<img src="docs/user-testing/tester2-1-invite-and-first-scans.png" width="250"> <img src="docs/user-testing/tester2-2-camel-needs-vet-palm-healthy.png" width="250"> <img src="docs/user-testing/tester2-3-expenses-and-health-score.png" width="250">

### The live app on a phone

Screenshots of the deployed app at phone size, taken on 19 December 2026.

| Home | Camel herd | Camel record with QR code | Photo scan |
|---|---|---|---|
| <img src="docs/app-screenshots/01-home.png" width="190"> | <img src="docs/app-screenshots/02-camels.png" width="190"> | <img src="docs/app-screenshots/03-camel-profile.png" width="190"> | <img src="docs/app-screenshots/04-scan.png" width="190"> |
| **Palm grove** | **Worker daily log** | **Home in Arabic** | **Offline** |
| <img src="docs/app-screenshots/05-palms.png" width="190"> | <img src="docs/app-screenshots/06-worker-log-arabic.png" width="190"> | <img src="docs/app-screenshots/07-home-arabic.png" width="190"> | <img src="docs/app-screenshots/08-offline-home.png" width="190"> |

### Offline test

We opened the live app once so it could save itself to the phone, then cut the network and reloaded it. The app opened with 196 files served from its offline cache, and the "You are offline" banner showed (last screenshot). With no connection, we ran the camel model on a photo from tester 2's farm. It returned Medium risk with 90% confidence, computed entirely on the device.

### Trying it yourself

1. Open https://ezba-app.onrender.com on a phone.
2. Tap Scan, choose Camel, take or pick a photo of a camel, and tap Run Diagnosis. A photo of a wall or a blank surface is rejected instead of being scored.
3. Do the same with Palm and a palm photo.
4. Open More, then Worker daily log. Mark which camels ate and drank and send the report; WhatsApp opens with the report written in Arabic.
5. Tap العربية at the top to switch the whole app to Arabic.
6. After the first visit, switch on airplane mode and open the app again. Records and the camel scan keep working.

## 2. How it works

### Data flow

```mermaid
flowchart LR
    subgraph Phone["Phone, works offline"]
        UI["Ezba web app"]
        LS[("Farm records<br/>localStorage")]
        CM["Camel model<br/>YOLOv8, ONNX Runtime Web"]
        SW["Service worker<br/>offline cache"]
        UI <--> LS
        UI -->|"photo"| CM
        CM -->|"Low, Medium or High risk"| UI
        SW -.->|"app, model, runtime"| UI
    end

    subgraph Server["FastAPI backend on Render"]
        PM["Palm model<br/>MobileNetV2, ONNX"]
        PC["Photo check"]
        CH["Farming chatbot"]
    end

    subgraph Services["Outside services"]
        GV["Groq vision model"]
        GT["Groq language model"]
        OM["Open-Meteo weather"]
        WA["WhatsApp"]
    end

    UI -->|"palm photo"| PM
    UI -->|"photo"| PC --> GV
    UI -->|"question and farm summary"| CH --> GT
    UI --> OM
    UI -->|"worker report"| WA
```

### What happens during a photo scan

The logic is in `naqa/src/utils/diagnosis.js` and `naqa/src/utils/photoCheck.js`.

1. The phone first checks that the photo is not blank or too dark.
2. Two checks then run at the same time. Our own trained model scores the photo (the camel model on the phone, the palm model on the server), and a vision model on the server reports whether the photo really shows a camel or a palm and which signs it can see.
3. The two answers are combined. A photo that does not show the right subject is rejected. When both agree, the result is shown with the visible signs. Clear urgent signs always produce "Needs a vet". When the two disagree, or our model is less than 60% sure, the app asks for another photo instead of guessing.
4. When the phone is offline, our own model's answer is used on its own, provided it is at least 60% sure.

### Owner and worker without a server

```mermaid
sequenceDiagram
    participant O as Owner's phone
    participant W as Worker's phone
    O->>W: Worker link on WhatsApp, carrying the camel names and the owner's number
    Note over W: Opens in Arabic with the same herd list, no account needed
    W->>W: Marks food and water, litres used, problems with a photo
    W->>O: Daily report in Arabic on WhatsApp
```

The farm setup travels inside the link itself (`naqa/src/utils/workerLink.js`), so nothing is stored on a server.

### Data structure

All farm data stays on the phone in `localStorage`, managed by `naqa/src/core/store.js`. The keys start with `naqa.`, the app's earlier name, so farms saved before the rename still load.

```mermaid
erDiagram
    CAMEL ||--o{ WEIGHT_ENTRY : weightLog
    CAMEL ||--o{ VACCINE : vaccines
    CAMEL ||--o{ DAILY_CARE : "per day"
    PALM  ||--o{ GROWTH_ENTRY : growthLog
    PALM  ||--o{ IRRIGATION : irrigationLog
    PALM  ||--o{ DAILY_CARE : "per day"
    EXPENSE }o--o| CAMEL : "linked"
    EXPENSE }o--o| PALM : "linked"
    REMINDER }o--o| CAMEL : "linked"
    REMINDER }o--o| PALM : "linked"
    WORKER_LOG }o--o| CAMEL : "about"

    CAMEL {
        string id
        string name
        string tagNumber
        string breed
        number age
        number weight
        string status "healthy, attention or sick"
        number bodyCondition "1 to 5"
        string gps
        bool pregnant
    }
    PALM {
        string id
        string code
        string variety "Khalas, Barhi and others"
        number age
        string status
        string section
        date lastInspection
    }
    DAILY_CARE {
        object water
        object food
    }
    VACCINE {
        string name
        date date
        date next
    }
    WEIGHT_ENTRY {
        date date
        number kg
    }
    GROWTH_ENTRY {
        date date
        number height "metres"
    }
    IRRIGATION {
        date date
        number litres
    }
    REMINDER {
        string title
        datetime when
        string linkType "camel or palm"
    }
    EXPENSE {
        date date
        string category
        number amount "AED"
        string linkType "general, camel or palm"
    }
    WORKER_LOG {
        date day
        string kind "problem, water or sent"
        number litres
        string note
        string photo
    }
```

The farm health score (0 to 100) is calculated from these records: daily checklists (30 points), vaccines up to date (20), palm irrigation (20), weights recorded in the last 14 days (15) and palm inspections in the last 30 days (15). See `naqa/src/utils/health.js`.

## 3. Technical notes

### Running it

The live app needs nothing installed. To run it locally (Python 3.9 to 3.12):

```bash
git clone https://github.com/nan4on/Ezba-dhafra.git
cd Ezba-dhafra/backend
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```

Then open http://localhost:8000. The backend serves the app as well as the API.

Without a `GROQ_API_KEY`, the camel model, the palm model, the farm records, the weather and the worker log all work, and the chatbot and photo check reply that they are not set up. To enable them, copy `.env.example` to `.env` and add a free key from console.groq.com.

Offline mode is best tested on the live site. The service worker skips `localhost:8000` and `localhost:8001` on purpose, so that local development always loads fresh files.

### Code map

| Part | Files | Notes |
|---|---|---|
| App and navigation | `naqa/index.html`, `naqa/src/app.js` | React 18 through an import map, with `htm` in place of JSX, so there is no build step |
| Farm data | `naqa/src/core/store.js` | All records, saved to `localStorage` |
| Camel model | `naqa/src/utils/camelModel.js`, `naqa/models/camel/` | YOLOv8 classifier exported to ONNX (5.6 MB), run in the browser with ONNX Runtime Web from `naqa/vendor/` |
| Palm model | `backend/main.py`, `palm_model.onnx` | MobileNetV2 converted with `backend/convert_palm_to_onnx.py`, run with ONNX Runtime in Python |
| Photo check | `backend/main.py`, `naqa/src/utils/photoCheck.js` | The vision model returns structured JSON, which `combine()` merges with our model's answer |
| Chatbot | `backend/main.py`, `naqa/src/components/Chatbot.js` | Sends the question with a short summary of the farm records, so answers can refer to animals by name |
| Worker mode | `naqa/src/pages/Worker.js`, `naqa/src/utils/workerLink.js` | Worker link, Arabic daily report, WhatsApp hand-off |
| Jobs and health score | `naqa/src/utils/jobs.js`, `naqa/src/utils/health.js` | Turns the records into today's jobs and the 0 to 100 score |
| Weather | `naqa/src/utils/weather.js`, `naqa/src/utils/alerts.js` | Live weather for Liwa (23.13 N, 53.77 E), with heat, wind and sandstorm warnings |
| Offline | `naqa/sw.js` | Saves the app, the camel model and the runtime on the first visit |
| Health passport | `naqa/src/utils/passport.js` | Printable camel record with a QR code that opens the camel's profile |
| Deployment | `render.yaml` | Render, deployed automatically from `main` |

### The models

The camel model reached about 83% accuracy on a held-out test set. When it was wrong, it was off by one level only: no high-risk camel was ever rated low. It reports a risk level rather than a disease name, because the dataset was too small to separate individual diseases reliably, so seven conditions were grouped into three levels. It is meant as a screening aid before a vet visit. More detail is in `naqa/models/camel/HOW_THE_CAMEL_MODEL_WORKS.txt`.

The palm model was trained on a small set of photos and tends to flag healthy palms. For that reason the app does not show its confidence figure, and when the photo check is confident, the photo check decides the palm result.

## 4. What is new

1. **A camel health check that works without signal.** Our own model runs inside the browser, and the service worker keeps the model and its runtime on the phone. Many farms in Al Dhafra have weak or no coverage. See `naqa/src/utils/camelModel.js` and `naqa/sw.js`.
2. **Two independent checks on every photo.** Our trained model and a vision model look at each photo, and the app combines them with fixed rules: urgent signs are never hidden, wrong photos are rejected, and disagreement leads to a request for a new photo rather than a guess. See `combine()` in `naqa/src/utils/photoCheck.js`.
3. **One app for camels and date palms.** These are the two main farm assets in Al Dhafra, and the app is fully bilingual with a right-to-left Arabic layout.
4. **Owner-to-worker reporting without accounts or a database.** The setup travels in a link and the daily report returns over WhatsApp, which suits farms where hired workers do the daily care. This came directly from tester 1's feedback. See `naqa/src/pages/Worker.js`.
5. **Farm records stay on the phone.** There is no login and no central database. Only scan photos, chatbot questions and weather requests go online.

## 5. What is live and what is sample data

| Part | Status |
|---|---|
| Camel model | Live. Runs on every camel scan, online or offline. |
| Palm model | Live. Runs on the server for every palm scan. |
| Photo check | Live on the deployed app. Needs a connection. |
| Farming chatbot | Live on the deployed app. Needs a connection. |
| Liwa weather and warnings | Live, from Open-Meteo. |
| Offline mode | Live, tested as described in section 1. |
| Worker log and WhatsApp report | Live. The report opens in WhatsApp and the user presses send. |
| Daily WhatsApp summary | Works with the farmer's own free CallMeBot key. Off by default. |
| Demo farm | Sample data. On a first visit the app loads a demo farm (3 camels, 3 palms, 6 expenses, reminders and a vet contact) so every screen has something to show. The farm health score, the expense totals and today's jobs on a first visit come from this demo farm (`naqa/src/utils/seed.js`). Everything a user adds or edits is their own and saved on their phone. |
| Weather history chart | The first 12 days are sample readings so the chart is not empty on a first visit (`naqa/src/utils/weatherLog.js`). Real readings are added on each visit after that. |
| Harvest timing | Rule-based. Harvest months by date variety, not a trained model (`naqa/src/utils/yieldPredict.js`). |
| Water savings | Not measured yet. The app records the litres used each day; measuring savings needs several weeks of logs from real farms. |

## 6. History of the work

This repository started on 10 December 2026 from our earlier hackathon version of the project, adapted from Al Ain to Al Dhafra. Changes since then are in the commit history and in pull requests #1 to #7, each reviewed and merged by a team member.

| Date | Work |
|---|---|
| 10 Dec | Adapted to Al Dhafra: Liwa weather, Arabic text, local emergency number. Deployed on Render. |
| 15 Dec | New home screen, navigation and theme. Update fix for returning visitors. Online photo check and "not sure" results. Renamed to Ezba. (PR #1 to #5) |
| 19 Dec | Worker daily log with WhatsApp report, built from tester feedback. README update. (PR #6 and #7) |
| 19 Dec | This file, testing evidence and app screenshots. |

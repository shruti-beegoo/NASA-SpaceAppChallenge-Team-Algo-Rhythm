# Algo-Rhythm Astronaut Health Monitor

An offline-first, responsive health-monitoring web app for astronauts on long-duration space missions. The project is being developed for the **NASA International Space Apps Challenge 2026** challenge **Create Health Monitoring Software for Astronauts on Space Missions**.

> Our app helps astronauts identify cardiovascular deterioration by monitoring blood pressure, heart rate, symptoms, and activity context, comparing them with a personal in-mission baseline, and providing explainable actions when risk increases.

## The problem

Long-duration missions expose astronauts to altered gravity, radiation, isolation, confinement, and delayed communication with Earth. These conditions can contribute to cardiovascular changes and other health risks while making astronauts increasingly responsible for recognizing changes in their own health.

A useful onboard system must do more than display readings. It should help an astronaut understand:

- what has changed;
- whether the change is becoming a trend;
- why an alert was generated; and
- what safe next step to take.

## Our solution

The first version focuses on cardiovascular monitoring. It records or receives blood-pressure and heart-rate readings, combines them with symptoms and measurement context, and compares the results with the astronaut's individual baseline.

The app follows a simple loop:

**Monitor -> Detect -> Explain -> Act -> Follow up**

The prototype will use realistic simulated data. It will represent readings supplied by a validated cuff or wearable; the web app itself does **not** claim to measure blood pressure.

## MVP features

- Responsive dashboard for desktop and mobile
- Interactive mission calendar with launch, Earth, return, duration, and mission-progress views
- Manual or simulated blood-pressure and heart-rate readings
- Symptom check-in, including dizziness, headache, fatigue, and chest discomfort
- Measurement context such as resting, after exercise, or after waking
- Comparison with a personal in-mission baseline
- Seven-day and thirty-day health trends
- Explainable **Stable**, **Observe**, and **Action Required** states
- Recommended-action checklist and follow-up reminder
- Mission simulation showing a gradual change across several days
- Offline access and local-first data storage
- Dermatological image triage with structured uncertainty, offline fallback guidance, and contextual follow-up
- Mandatory exercise planning, completion logging, compliance tracking, and in-app smart reminders
- Immune-surveillance trends for IgM repertoire, T-cell function, cytokine activity, and latent-virus reactivation
- **Orbital Reset** offline wellness mini-game with guided breathing rings, gentle movement, and optional mood check-ins
- Habitat environment monitoring for cabin atmosphere, ECLSS status, health correlations, and scheduled safety checks

## Initial dashboard layout

```text
+-----------------------------------------------------------+
| Mission status              Astronaut profile   Offline OK |
+-----------------------------------------------------------+
| Overall health status       | Latest measurement           |
| STABLE / OBSERVE / ACTION   | Blood pressure + heart rate  |
+-----------------------------+-----------------------------+
| Cardiovascular trend                                      |
| 7-day chart + personal baseline                           |
+-----------------------------------------------------------+
| Why this status?            | Recommended next actions     |
| Changes and contributing    | Repeat reading / rest /      |
| indicators                  | report symptoms / escalate   |
+-----------------------------------------------------------+
| [Record assessment] [View history] [Run mission scenario] |
+-----------------------------------------------------------+
```

On mobile, these panels will stack vertically, with the overall status and primary action shown first.

## Planned user journey

1. The astronaut opens the dashboard and sees the current health status.
2. They record a blood-pressure reading, heart rate, measurement context, and any symptoms.
3. The app compares the assessment with their personal baseline and recent trend.
4. If a meaningful change is detected, the app explains which indicators contributed.
5. The astronaut follows a recommended action and records a follow-up assessment.
6. The result remains available locally and can later be shared with the crew medical officer or ground team.

## Demo scenario

Astronaut Maya begins with stable readings. Over several mission days, her readings move away from her established baseline and she reports dizziness. The app changes her status from **Stable** to **Observe**, explains the combined trend, asks her to rest and repeat the measurement, and escalates to **Action Required** if the concerning pattern or symptoms persist.

## Proposed technology

- **React + TypeScript + Vite** for the web application
- **Tailwind CSS** for responsive styling
- **Recharts** for health trends
- **IndexedDB** for local-first storage
- **Progressive Web App (PWA)** support for installation and offline use
- **Vitest + Testing Library** for automated tests
- **Vercel or Netlify** for the public demo

The initial prototype will avoid an unnecessary cloud dependency. Optional synchronization can be added after the complete offline workflow is working.

## Run the prototype

Install [Node.js 22 LTS](https://nodejs.org/) and then run:

```powershell
npm install
npm run dev
```

Open **http://localhost:3000** to view the responsive AstraPulse homepage. Choose **Open health console** to enter the monitoring app at **http://localhost:3000/dashboard**. Use **Record reading** to enter a blood-pressure assessment. Saved readings are stored locally in IndexedDB and update the status cards and seven-day chart.

The skin-monitoring module is available at **http://localhost:3000/dashboard/skin**. Without an API key, its interface and offline contingency state still work, but remote image analysis and follow-up chat remain unavailable.

The optional Orbital Reset wellness game is available at **http://localhost:3000/dashboard/wellness**. It includes a 45-second presentation mode plus two- and three-minute sessions; check-ins are stored only in local browser storage.

The **Crew Companion** is available at **http://localhost:3000/dashboard/companion**. Astronauts pick a cute pet (moon bunny, star kitten, baby alien, water bear or pocket robot) whose health follows their exercise logs and whose mood follows their check-ins and Orbital Reset results. It suggests calming activities that match how they feel, and a presentation mode can show each state on stage. A small version of the pet also floats on the dashboard.

**Innerstellar** is available at **http://localhost:3000/dashboard/innerstellar**. It is a dim observatory with four moments (restless, overloaded, want company, want quiet) and five tiny experiences: send a thought into orbit (never saved), tune a moon (wind, static, radio and lo-fi, all generated offline with Web Audio), tend a drifting garden, listen for a fictional signal, and a guided or freeform breathing constellation.

The Habitat Environment & Crew Safety module is available at **http://localhost:3000/dashboard/environment**. It uses simulated cabin telemetry, includes a localized CO₂ demonstration scenario, and does not connect to or control real ECLSS hardware.

### Enable Gemini image review

1. Copy `.env.example` to `.env.local`.
2. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
3. Set the server-only value:

   ```dotenv
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.8-flash
   ```

4. Restart `npm run dev` after changing the environment file.

Never prefix the key with `NEXT_PUBLIC_`, place it in frontend code, or commit `.env.local`. Uploaded images are sent to the configured Gemini API for the current request and are not stored by this prototype.

Because the skin-analysis endpoint uses a server Route Handler, deployment now requires a Next.js-capable host such as Vercel rather than static-only GitHub Pages.

To check the production build:

```powershell
npm run typecheck
npm run build
```

## High-level architecture

```text
Simulated device or manual entry
              |
              v
      Validation and storage
              |
              v
 Personal baseline + trend engine
              |
              v
 Explainable status and action rules
              |
              v
 Dashboard, alerts, and follow-up
```

## Four-day build plan

### Day 1 - Define and design

- Validate the medical scenario and safety language
- Finalize the data fields and alert states
- Create mobile and desktop wireframes
- Set up the web app, repository workflow, and sample mission data

### Day 2 - Complete the core journey

- Build the dashboard and assessment form
- Add local storage, baseline comparison, and initial status rules
- Connect the mission simulation from input to follow-up

### Day 3 - Strengthen and test

- Add charts, explanations, offline/PWA support, and responsive polish
- Test medical edge cases and different screen sizes
- Document scientific and NASA resources

### Day 4 - Present and submit

- Fix critical issues and improve accessibility
- Finalize the README, architecture diagram, pitch, and demonstration
- Rehearse the full story and submit with time to spare

## Suggested team responsibilities

1. Project lead and integration
2. Medical research and clinical-rule validation
3. UI/UX and responsive design
4. Frontend dashboard and navigation
5. Data model, baseline logic, and mission simulation
6. Charts, testing, documentation, and presentation

## Medical and privacy principles

- The prototype is a decision-support and educational tool, not a medical device or diagnosis system.
- Alert rules and response guidance must be reviewed by the team's medical student and supported by credible sources.
- Symptoms and trends should be evaluated together; a single reading should not be presented as a diagnosis.
- Health information should remain on the device by default and use synthetic data during development and demonstrations.
- Any future device integration must use validated hardware and clearly communicate data quality or connection failures.

## Project status

The responsive product homepage, blood-pressure dashboard, dermatological triage, exercise tracker, and immune-surveillance module are implemented. The current prototype includes local cardiovascular assessment, baseline-relative health and immune trends, an explainable status preview, IndexedDB persistence, a server-side multimodal analysis route, contextual skin follow-up, and basic PWA/offline support. Medical-rule validation and team review are the next milestones.

## Team

**Algo-Rhythm** - a six-person multidisciplinary team, including a medical student.

## Disclaimer

This hackathon prototype is not intended for clinical use. It does not replace a qualified medical professional, validated medical hardware, or official mission medical procedures.

Skin-image results describe visible patterns and possible contributors; they do not establish a diagnosis. Treatment, isolation, and evacuation decisions must follow official mission procedures and qualified medical review.

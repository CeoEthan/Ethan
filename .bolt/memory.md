# Project memory

## Product intent & audience

- **NewWave** — professional Canadian AI business automation company. Founder is a beginner, building from iPhone, continuing later on laptop/other devices.
- First product: AI receptionist that answers business phone calls naturally, answers approved business questions, captures lead details (name, phone, service, job details, urgency), and notifies the owner via SMS/email.
- Roadmap (phased): AI receptionist platform → private CEO dashboard → secure per-customer dashboards → onboarding & subscriptions → additional automation products.
- Explicit scope constraint: **finish the receptionist demo first.** Strict **$0** budget — no purchases, no payment details, no paid services.

## Brand personality & voice

- Professional, honest, beginner-friendly: plain language, step-by-step, no hype.
- Strong trust stance: never claim integrations (calls, SMS, email) work until connected and tested; simulated features clearly labeled "simulated"; never claim completeness without testing.

## Visual design & UX direction

- Mobile-first, fully responsive (bottom nav on iPhone, top nav on laptop).
- Demo layout: four views — **Call**, **Leads**, **Inbox**, **Business** (editable settings).
- Call tab offers two modes, switchable mid-call:
  - **Voice Call**: full-screen phone-call experience with a glowing orb — pulsing while the receptionist speaks, red while listening; live transcript of what was heard; mute button. Hands-free turn-taking: receptionist speaks replies aloud (browser TTS, device's built-in voice), pauses, then auto-listens.
  - **Text Call**: original chat-style conversation, kept as backup.
- Voice input via browser speech recognition (Web Speech API); speech starts immediately on tap (Safari requirement); listening restarts with a fresh instance each turn (Safari quirk); graceful mic-blocked error with retry button; "Try again" appears if mic drops (screen lock/app switch).
- Receptionist flow: professional small-business call flow → answers from business profile → captures name/phone/service/job details/urgency → read-back confirmation → saves lead only after caller confirms.
- Inbox notifications include caller info, urgency, job details, full transcript, stamped "Simulated — no real SMS or email was sent."
- Lead management UI: status (new / contacted / booked / archived) + delete.
- Fictional preloaded business: **Bright Path Plumbing**, fully editable; receptionist behavior derives from this profile.

## Decisions, constraints & rationale

- Stack: Vite + React, JSX, Tailwind, lucide-react; `@/` path alias. No extra UI/icon packages.
- **Step 1 built and passing build:** demo + secure Supabase email/password auth, strict row-level security (per-account isolation, zero-findings check), persistent leads/calls/transcripts, rules-based receptionist engine (scripted, keeps $0 budget), simulated inbox, editable business profile.
- **Voice upgrade built without removing anything:** spoken replies via browser TTS + speech recognition, both free/built-in. Voice mode designed around iPhone Safari constraints (audio started from tap; mic and speaker can't be active simultaneously — receptionist finishes speaking before listening, matching real call-AI behavior).
- Lead saving only after read-back confirmation. Demo inbox simulated until real services connect.
- Planned (not connected): Twilio (voice + SMS), LLM (pay-as-you-go), Resend (email free tier), Stripe (later). Estimated small-launch cost: $10–30 CAD/month plus per-call cents.
- No purchases/accounts without explicit founder approval.
- Build order: (1) demo + auth ✅ → (1.5) voice call demo ✅ → (2) real email (Resend) → (3) real SMS (Twilio trial) → (4) real calls (Twilio + LLM) → (5) onboarding/subscriptions/dashboards.
- Known resolved code fixes: JSX typos in call demo, malformed DemoInbox structure; build compiles cleanly.

## Open questions & assumptions

- Exact approved Q&A content per real business not yet defined (demo uses editable FAQs).
- Owner notification preference (SMS vs email vs both) not chosen per customer.
- Final LLM provider pending founder approval.
- Twilio requires Canadian identity verification — founder must complete this.
- Password reset by email not yet set up (blocked until email service connected).
- Real launch with real caller data needs privacy policy and data-retention rules (PIPEDA).
- Voice limitations to keep communicating: Voice Call button greyed out in unsupported browsers; mic unavailable in in-app browsers on iPhone (must use Safari proper); device voice differs across platforms; not a real phone number — nobody can dial in from outside.
- Founder approval gates each step; next proposed step: real email notifications via Resend free tier.
# Elite_Cricket_Fitness
# 🏏 Elite Cricket Fitness

A full-stack cricket conditioning, workout tracking, and coaching web platform designed to help cricketers build athletic endurance, track daily training sessions, and receive personalized feedback from coaches.

---

## 🚀 Key Features

- **Customized Training Plans (`plan.html`):** Role-specific cricket fitness routines tailored for fast bowlers, batters, and all-rounders.
- **Daily Workout Tracker (`tracker.html`):** Interactive session logging to monitor exercises, sets, reps, and daily training consistency.
- **Performance Analytics (`analytics.html`):** Visual progress tracking and training metrics overview to measure fitness improvements over time.
- **Athlete Journey & Milestones (`journey.html`):** Structured progression roadmap highlighting fitness benchmarks and athletic development.
- **Coach Directory & Review Workflow (`coaches.html`, `approval.html`):** Dedicated coach profiles with an automated review submission and approval pipeline.
- **Automated Email Notifications:** Serverless backend endpoints (`api/review-submission.js` and `api/send-approval-email.js`) to handle coach reviews and send approval alerts.
- **Cloud Data Persistence:** Integrated with **Supabase** for real-time athlete data storage and synchronization.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend & Serverless APIs:** Node.js
- **Database & Auth:** Supabase (`supabase-config.js`)
- **Tools & Deployment:** Git, GitHub, Vercel / Local PowerShell Server (`serve.ps1`)

---

## 📂 Project Structure

```text
elite_cricket_fitness/
├── api/
│   ├── review-submission.js      # Serverless handler for workout/form review submissions
│   └── send-approval-email.js    # Automated email notification trigger upon approval
├── assets/
│   └── elite-cricket-logo.png    # Platform branding assets
├── index.html                    # Landing page & platform overview
├── plan.html                     # Structured cricket fitness & conditioning plans
├── tracker.html                  # Daily workout & session logger
├── analytics.html                # Athlete performance & progress analytics
├── coaches.html                  # Coaching staff directory
├── journey.html                  # Fitness progression & milestones
├── approval.html                 # Coach review & approval interface
├── contact.html                  # Athlete support & inquiry form
├── script.js                     # Core client-side logic & Supabase integration
├── style.css                     # Responsive UI styling
├── supabase-config.js            # Supabase client initialization
├── SUPABASE_SETUP.md             # Database schema & setup instructions
├── package.json                  # Project dependencies & scripts
└── serve.ps1                     # Local development server script

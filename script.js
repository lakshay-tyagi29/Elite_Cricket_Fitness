const STORAGE_KEY = "eliteCricketFitnessPlan";
const TRACKER_KEY = "eliteCricketFitnessTracker";
const COACH_RATINGS_KEY = "eliteCricketCoachRatings";
const ANALYTICS_HISTORY_KEY = "eliteCricketProgressHistory";
const AUTH_EVENT = "elite-auth-changed";
const LEADER_EMAIL = window.ELITE_LEADER_EMAIL || "elitecrickfitness07@gmail.com";
const TRACKER_REFRESH_MS = 30000;

const rolePlans = {
  "Fast Bowler": {
    strength: ["Trap bar deadlifts - 4 x 5", "Rear-foot elevated split squats - 3 x 8", "Medicine ball slam series - 4 x 10"],
    agility: ["20m acceleration sprints - 6 reps", "Lateral hurdle bounds - 3 x 8", "Cone deceleration drill - 4 rounds"],
    skill: ["Run-up rhythm work", "Front-leg bracing mechanics", "Core anti-rotation holds"],
    recovery: ["Contrast shower after high-intensity day", "Calf and hamstring mobility for 10 minutes"]
  },
  "Fast Bowling All-Rounder": {
    strength: ["Goblet squats - 4 x 8", "Pull-ups or assisted pull-ups - 4 x 6", "Kettlebell swings - 4 x 12"],
    agility: ["Shuttle repeats - 5 rounds", "Tempo runs - 8 x 60m", "Single-leg balance reach series - 3 x 8"],
    skill: ["Batting stance transitions", "Bowling workload control", "Rotational power throws"],
    recovery: ["Light jog and stretch on alternate day", "Sleep target of 8 hours for workload balance"]
  },
  Batsman: {
    strength: ["Push press - 4 x 6", "Single-arm rows - 3 x 10", "Rotational cable chops - 3 x 12"],
    agility: ["Reaction ball catches - 4 rounds", "Split-step footwork ladder - 5 rounds", "Short burst crease movements - 6 reps"],
    skill: ["Hand-eye reaction drills", "Upper-body stability for stroke control", "Hip rotation mobility work"],
    recovery: ["Forearm release and shoulder mobility", "Breathing reset for 5 minutes post session"]
  },
  Spinner: {
    strength: ["Landmine squats - 4 x 8", "Single-leg Romanian deadlifts - 3 x 8", "Cable wrist curls - 3 x 15"],
    agility: ["Balance beam walks - 3 rounds", "Carioca steps - 4 rounds", "Controlled direction change drill - 5 reps"],
    skill: ["Wrist conditioning series", "Flexibility flow for hips and thoracic spine", "Spin release balance holds"],
    recovery: ["Longer mobility cool-down for lower back", "Gentle wrist and finger recovery work"]
  },
  Wicketkeeper: {
    strength: ["Front squats - 4 x 6", "Reverse lunges - 3 x 10", "Farmer carries - 4 x 20m"],
    agility: ["Low stance shuffle drill - 6 rounds", "Reflex tennis ball catches - 4 rounds", "Drop-step recovery drill - 5 reps"],
    skill: ["Explosive squat-hold transitions", "Glove reaction practice", "Ankle mobility and landing control"],
    recovery: ["Quad and hip flexor stretching", "Compression and hydration after squat-heavy days"]
  }
};

const trackerDefaults = [
  { category: "Warm-up", task: "Warm-up and mobility flow" },
  { category: "Strength", task: "Primary strength session" },
  { category: "Agility", task: "Agility or movement drill block" },
  { category: "Skill", task: "Skill-specific training" },
  { category: "Recovery", task: "Recovery and cooldown" }
];

let authMode = "signin";

function safeParse(value, fallback) {
  try {
    return JSON.parse(value || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function getStoredPlan() {
  return safeParse(localStorage.getItem(STORAGE_KEY), null);
}

function setStoredPlan(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getStoredTracker() {
  return safeParse(localStorage.getItem(TRACKER_KEY), []);
}

function setStoredTracker(data) {
  localStorage.setItem(TRACKER_KEY, JSON.stringify(data));
}

function getStoredCoachRatings() {
  return safeParse(localStorage.getItem(COACH_RATINGS_KEY), {});
}

function setStoredCoachRatings(data) {
  localStorage.setItem(COACH_RATINGS_KEY, JSON.stringify(data));
}

function getStoredAnalyticsHistory() {
  return safeParse(localStorage.getItem(ANALYTICS_HISTORY_KEY), {});
}

function setStoredAnalyticsHistory(data) {
  localStorage.setItem(ANALYTICS_HISTORY_KEY, JSON.stringify(data));
}

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getFormattedToday() {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());
}

function formatHistoryDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short"
  }).format(new Date(year, month - 1, day));
}

function formatDateTime(value) {
  if (!value) return "Just now";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "plan";
}

function sanitizeFileName(value) {
  return String(value || "proof.mp4").replace(/[^a-zA-Z0-9.\-_]/g, "-");
}

function isSupabaseConfigured() {
  return Boolean(window.supabase?.createClient && window.ELITE_SUPABASE_URL && window.ELITE_SUPABASE_ANON_KEY);
}

function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (!window.__eliteSupabaseClient) {
    window.__eliteSupabaseClient = window.supabase.createClient(
      window.ELITE_SUPABASE_URL,
      window.ELITE_SUPABASE_ANON_KEY
    );
  }
  return window.__eliteSupabaseClient;
}

async function getCurrentUser() {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient) return null;
  const { data } = await supabaseClient.auth.getUser();
  return data?.user || null;
}

async function getRemotePlanForUser() {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user) return null;
  const { data, error } = await supabaseClient
    .from("user_plans")
    .select("*")
    .order("generated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return null;
  }
  return data;
}

function normalizeRemotePlan(remotePlan) {
  if (!remotePlan) return null;
  return {
    role: remotePlan.role,
    level: remotePlan.level,
    age: String(remotePlan.age),
    time: String(remotePlan.time_minutes),
    generatedAt: remotePlan.generated_at,
    focus: remotePlan.focus,
    summary: remotePlan.summary,
    timeLabel: remotePlan.time_label
  };
}

async function hydratePlanFromCloud() {
  const remotePlan = normalizeRemotePlan(await getRemotePlanForUser());
  const localPlan = getStoredPlan();
  if (!remotePlan) return localPlan;
  if (!localPlan || new Date(remotePlan.generatedAt).getTime() >= new Date(localPlan.generatedAt || 0).getTime()) {
    setStoredPlan(remotePlan);
    return remotePlan;
  }
  return localPlan;
}

async function syncPlanToSupabase(plan) {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user || !plan) return;

  await supabaseClient.from("user_plans").insert({
    user_id: user.id,
    role: plan.role,
    level: plan.level,
    age: Number(plan.age),
    time_minutes: Number(plan.time),
    time_label: plan.timeLabel,
    summary: plan.summary,
    focus: plan.focus,
    generated_at: plan.generatedAt
  });
}

function getTrackerTasks(plan) {
  if (!plan || !plan.focus) return trackerDefaults;
  return [
    ...plan.focus.strength.map((task) => ({ category: "Strength", task })),
    ...plan.focus.agility.map((task) => ({ category: "Agility", task })),
    ...plan.focus.skill.map((task) => ({ category: "Skill", task })),
    ...plan.focus.recovery.map((task) => ({ category: "Recovery", task }))
  ];
}

function getTrackerSignature(tasks) {
  return tasks.map(({ category, task }) => `${category}:${task}`).join("|");
}

function getTrackerIcon(category) {
  if (category === "Strength") {
    return '<svg viewBox="0 0 24 24"><path d="M3 10h2V8h2v8H5v-2H3v-4zm4-1h3v6H7V9zm4 1h2V8h2v8h-2v-2h-2v-4zm4-1h3v6h-3V9zm3 1h2v4h-2v-4z"/></svg>';
  }
  if (category === "Agility") {
    return '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>';
  }
  if (category === "Skill") {
    return '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 4a6 6 0 110 12 6 6 0 010-12zm0 3a3 3 0 100 6 3 3 0 000-6z"/></svg>';
  }
  return '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-9.5-8A5.7 5.7 0 0112 5a5.7 5.7 0 019.5 8c-2.5 3.5-9.5 8-9.5 8z"/></svg>';
}

function groupTrackerTasks(tasks) {
  const order = ["Strength", "Agility", "Skill", "Recovery", "Warm-up"];
  const groups = new Map();
  tasks.forEach((task, index) => {
    if (!groups.has(task.category)) {
      groups.set(task.category, []);
    }
    groups.get(task.category).push({ ...task, index });
  });
  return order.filter((category) => groups.has(category)).map((category) => ({
    category,
    items: groups.get(category)
  }));
}

function getStatusMeta(status) {
  if (status === "approved") {
    return { label: "Approved", className: "approved", detail: "Coach approved this proof." };
  }
  if (status === "pending") {
    return { label: "Pending Review", className: "pending", detail: "Waiting for leader approval." };
  }
  if (status === "do_again") {
    return { label: "Do Again", className: "redo", detail: "Upload a fresh video for this task." };
  }
  if (status === "uploading") {
    return { label: "Uploading", className: "uploading", detail: "Proof is being uploaded now." };
  }
  return { label: "Not Submitted", className: "idle", detail: "Upload your workout proof to start review." };
}

function markActiveNav() {
  const page = document.body.dataset.page;
  document.querySelectorAll(".site-nav a").forEach((link) => {
    const href = link.getAttribute("href") || "";
    if ((page === "home" && href === "index.html") || href.includes(page)) {
      link.classList.add("active");
    }
  });
}

function setupNavToggle() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    nav.classList.toggle("open");
  });
}

function setupReveal() {
  const elements = document.querySelectorAll(".reveal");
  if (!elements.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  elements.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index * 80, 320)}ms`;
    observer.observe(element);
  });
}

function showToast(message, variant = "info") {
  let region = document.getElementById("toastRegion");
  if (!region) {
    region = document.createElement("div");
    region.id = "toastRegion";
    region.className = "toast-region";
    document.body.appendChild(region);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${variant}`;
  toast.textContent = message;
  region.appendChild(toast);
  window.setTimeout(() => {
    toast.classList.add("toast-out");
    window.setTimeout(() => toast.remove(), 250);
  }, 3400);
}

function injectAuthUi() {
  const navWrap = document.querySelector(".nav-wrap");
  if (navWrap && !navWrap.querySelector(".auth-entry")) {
    const authEntry = document.createElement("div");
    authEntry.className = "auth-entry";
    authEntry.innerHTML = `
      <button type="button" class="auth-button" id="authActionButton">Sign In</button>
    `;
    navWrap.appendChild(authEntry);
  }

  if (document.getElementById("authModal")) return;

  const modal = document.createElement("div");
  modal.className = "auth-modal-shell";
  modal.id = "authModal";
  modal.hidden = true;
  modal.innerHTML = `
    <div class="auth-backdrop" data-auth-close="true"></div>
    <div class="auth-modal-card">
      <button type="button" class="auth-close" data-auth-close="true" aria-label="Close account modal">+</button>
      <span class="eyebrow">Athlete Access</span>
      <h2>Track your own verified progress</h2>
      <p>Sign in to upload video proof, send it for leader review, and keep your analytics private to your account.</p>
      <div class="auth-tabs">
        <button type="button" class="auth-tab active" data-auth-mode="signin">Sign In</button>
        <button type="button" class="auth-tab" data-auth-mode="signup">Create Account</button>
      </div>
      <form id="authForm" class="auth-form-grid">
        <input class="text-input" type="text" id="authFullName" placeholder="Full Name" autocomplete="name" hidden>
        <input class="text-input" type="email" id="authEmail" placeholder="Email Address" autocomplete="email" required>
        <input class="text-input" type="password" id="authPassword" placeholder="Password" autocomplete="current-password" required minlength="6">
        <button type="submit" class="btn btn-primary" id="authSubmitButton">Sign In</button>
      </form>
      <p class="helper-text auth-helper" id="authHelperText">Use the same account on every device to keep your proof approvals and progress synced.</p>
      <p class="contact-success-message" id="authFeedback" hidden></p>
    </div>
  `;
  document.body.appendChild(modal);
}

function setAuthMode(mode) {
  authMode = mode;
  const fullName = document.getElementById("authFullName");
  const password = document.getElementById("authPassword");
  const submit = document.getElementById("authSubmitButton");
  const helper = document.getElementById("authHelperText");
  document.querySelectorAll(".auth-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.authMode === mode);
  });

  if (!fullName || !password || !submit || !helper) return;

  fullName.hidden = mode !== "signup";
  password.autocomplete = mode === "signin" ? "current-password" : "new-password";
  submit.textContent = mode === "signin" ? "Sign In" : "Create Account";
  helper.textContent = mode === "signin"
    ? "Use the same account on every device to keep your proof approvals and progress synced."
    : "A personal account lets each athlete keep uploads, approvals, and analytics separate.";
}

function openAuthModal(mode = "signin") {
  const modal = document.getElementById("authModal");
  if (!modal) return;
  modal.hidden = false;
  modal.style.display = "grid";
  modal.removeAttribute("aria-hidden");
  modal.removeAttribute("inert");
  document.body.classList.add("modal-open");
  setAuthMode(mode);
}

function closeAuthModal() {
  const modal = document.getElementById("authModal");
  if (!modal) return;
  modal.hidden = true;
  modal.style.display = "none";
  document.body.classList.remove("modal-open");
  modal.setAttribute("aria-hidden", "true");
  modal.setAttribute("inert", "");
}

function resetAuthModalState() {
  const feedback = document.getElementById("authFeedback");
  const form = document.getElementById("authForm");
  if (feedback) {
    feedback.hidden = true;
    feedback.textContent = "";
  }
  if (form) {
    form.reset();
  }
  setAuthMode("signin");
}

function handleSuccessfulAuth(mode) {
  resetAuthModalState();
  closeAuthModal();
  const currentPage = document.body.dataset.page || "";
  const trackerUrl = `${window.location.origin}/tracker.html?auth=success`;

  if (mode === "signin" || mode === "signup") {
    if (currentPage !== "tracker") {
      window.location.replace(trackerUrl);
      return;
    }
    window.location.reload();
  }
}

async function renderAuthButton() {
  const button = document.getElementById("authActionButton");
  if (!button) return;
  if (!isSupabaseConfigured()) {
    button.textContent = "Cloud Setup";
    button.classList.add("disabled");
    button.disabled = true;
    return;
  }

  const user = await getCurrentUser();
  if (user) {
    closeAuthModal();
  }
  button.disabled = false;
  button.classList.remove("disabled");
  button.textContent = user ? `Sign Out ${user.email}` : "Sign In";
}

async function setupAuthUi() {
  injectAuthUi();
  await renderAuthButton();

  const button = document.getElementById("authActionButton");
  const modal = document.getElementById("authModal");
  const form = document.getElementById("authForm");
  const feedback = document.getElementById("authFeedback");
  const authTabs = document.querySelectorAll(".auth-tab");
  const supabaseClient = getSupabaseClient();

  if (button && !button.dataset.bound) {
    button.dataset.bound = "true";
    button.addEventListener("click", async () => {
      const user = await getCurrentUser();
      if (user && supabaseClient) {
        await supabaseClient.auth.signOut();
        showToast("Signed out successfully.", "info");
        document.dispatchEvent(new CustomEvent(AUTH_EVENT));
        return;
      }
      openAuthModal("signin");
    });
  }

  if (modal && !modal.dataset.bound) {
    modal.dataset.bound = "true";
    modal.addEventListener("click", (event) => {
      if (event.target instanceof HTMLElement && event.target.dataset.authClose === "true") {
        closeAuthModal();
      }
    });
  }

  authTabs.forEach((tab) => {
    if (tab.dataset.bound === "true") return;
    tab.dataset.bound = "true";
    tab.addEventListener("click", () => {
      setAuthMode(tab.dataset.authMode || "signin");
    });
  });

  if (form && !form.dataset.bound) {
    form.dataset.bound = "true";
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!supabaseClient || !feedback) return;

      const email = document.getElementById("authEmail")?.value?.trim();
      const password = document.getElementById("authPassword")?.value;
      const fullName = document.getElementById("authFullName")?.value?.trim();
      const submit = document.getElementById("authSubmitButton");
      if (!email || !password) return;

      feedback.hidden = true;
      if (submit) {
        submit.disabled = true;
        submit.textContent = authMode === "signin" ? "Signing In..." : "Creating...";
      }

      try {
        let response;
        if (authMode === "signup") {
          response = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName || ""
              }
            }
          });
        } else {
          response = await supabaseClient.auth.signInWithPassword({
            email,
            password
          });
        }

        if (response.error) {
          throw response.error;
        }

        showToast(authMode === "signup" ? "Account created." : "Welcome back.", "success");
        handleSuccessfulAuth(authMode);
        document.dispatchEvent(new CustomEvent(AUTH_EVENT));
      } catch (error) {
        feedback.hidden = false;
        feedback.textContent = error?.message || "Authentication failed. Please try again.";
      } finally {
        if (submit) {
          submit.disabled = false;
          submit.textContent = authMode === "signin" ? "Sign In" : "Create Account";
        }
      }
    });
  }

  if (supabaseClient && !window.__eliteAuthListenerBound) {
    window.__eliteAuthListenerBound = true;
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        closeAuthModal();
      }
      renderAuthButton();
      document.dispatchEvent(new CustomEvent(AUTH_EVENT));
    });
  }
}

function setupJourneyBuilder() {
  const form = document.getElementById("journeyForm");
  if (!form) return;

  const state = { role: "", level: "", age: "", time: "" };
  const statuses = {
    role: document.getElementById("roleStatus"),
    level: document.getElementById("levelStatus"),
    age: document.getElementById("ageStatus"),
    time: document.getElementById("timeStatus")
  };
  const progressBar = document.getElementById("journeyProgress");
  const progressLabel = document.getElementById("progressLabel");
  const hint = document.getElementById("journeyHint");
  const submitBtn = document.getElementById("generatePlanBtn");
  const ageInput = document.getElementById("ageInput");

  document.querySelectorAll(".option-grid").forEach((group) => {
    group.addEventListener("click", (event) => {
      const button = event.target.closest(".option-pill");
      if (!button) return;
      group.querySelectorAll(".option-pill").forEach((pill) => pill.classList.remove("active"));
      button.classList.add("active");
      state[group.dataset.field] = button.dataset.value;
      updateJourneyState();
    });
  });

  ageInput.addEventListener("input", () => {
    state.age = ageInput.value.trim();
    updateJourneyState();
  });

  function updateJourneyState() {
    statuses.role.textContent = state.role ? state.role : "Pending";
    statuses.level.textContent = state.level ? state.level : "Pending";
    statuses.age.textContent = state.age ? `${state.age} years` : "Pending";
    statuses.time.textContent = state.time ? `${state.time} mins` : "Pending";

    const completeCount = Object.values(state).filter(Boolean).length;
    const percent = Math.round((completeCount / 4) * 100);
    progressBar.style.width = `${percent}%`;
    progressLabel.textContent = `${percent}% complete`;
    submitBtn.disabled = completeCount !== 4;
    hint.textContent = completeCount === 4
      ? "All set. Your plan is ready to generate."
      : "Complete all selections to generate your personalized plan.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (Object.values(state).some((value) => !value)) return;

    const rolePlan = rolePlans[state.role];
    const intensityNote = state.level === "Advanced"
      ? "High-performance loading with sharper power and conditioning targets."
      : state.level === "Intermediate"
        ? "Progressive conditioning with balanced skill and strength focus."
        : "Foundational movement quality with manageable progression and recovery.";

    const timeLabel = `${state.time} minutes`;
    const data = {
      ...state,
      generatedAt: new Date().toISOString(),
      focus: rolePlan,
      summary: intensityNote,
      timeLabel
    };

    setStoredPlan(data);
    setStoredTracker([]);
    await syncPlanToSupabase(data);
    window.location.href = "plan.html";
  });
}

function createList(items) {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function setupPlanPage() {
  const emptyState = document.getElementById("emptyPlanState");
  const results = document.getElementById("planResults");
  const summary = document.getElementById("planSummary");
  const trackerCta = document.getElementById("trackerPlanCta");
  if (!emptyState || !results || !summary || !trackerCta) return;

  const data = getStoredPlan();
  if (!data || !data.focus) {
    emptyState.style.display = "block";
    results.innerHTML = "";
    summary.classList.remove("visible");
    trackerCta.classList.remove("visible");
    return;
  }

  emptyState.style.display = "none";
  summary.classList.add("visible");
  trackerCta.classList.add("visible");
  summary.innerHTML = `
    <span class="eyebrow">Generated Profile</span>
    <h2>${escapeHtml(data.role)} Plan</h2>
    <p>${escapeHtml(data.summary)}</p>
    <div class="plan-summary-grid">
      <div class="metric-tile"><span>Level</span><strong>${escapeHtml(data.level)}</strong></div>
      <div class="metric-tile"><span>Age</span><strong>${escapeHtml(data.age)}</strong></div>
      <div class="metric-tile"><span>Daily Time</span><strong>${escapeHtml(data.timeLabel)}</strong></div>
      <div class="metric-tile"><span>Priority</span><strong>${escapeHtml(planPriority(data.role))}</strong></div>
    </div>
  `;

  results.innerHTML = [
    { title: "Strength Workouts", items: data.focus.strength },
    { title: "Agility Drills", items: data.focus.agility },
    { title: "Skill-Specific Training", items: data.focus.skill },
    { title: "Recovery Tips", items: data.focus.recovery }
  ].map((section) => `
    <article class="glass-card result-card reveal in-view">
      <span class="tag">${escapeHtml(section.title)}</span>
      <h3>${escapeHtml(section.title)}</h3>
      ${createList(section.items)}
    </article>
  `).join("");
}

function planPriority(role) {
  if (role === "Fast Bowler") return "Sprint + leg strength + core";
  if (role === "Fast Bowling All-Rounder") return "Balanced strength + endurance";
  if (role === "Batsman") return "Reaction drills + upper body";
  if (role === "Spinner") return "Wrist + flexibility + balance";
  return "Reflex + squats + agility";
}

async function fetchDailySubmissionRecords(trackerDate, trackerSignature) {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user) return [];

  const { data, error } = await supabaseClient
    .from("workout_submissions")
    .select("*")
    .eq("tracker_date", trackerDate)
    .eq("plan_signature", trackerSignature)
    .order("task_index", { ascending: true });

  if (error) {
    return [];
  }

  return data || [];
}

async function fetchSubmissionHistory() {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user) return [];

  const { data, error } = await supabaseClient
    .from("workout_submissions")
    .select("tracker_date, status, total_tasks_snapshot")
    .order("tracker_date", { ascending: true });

  if (error) {
    return [];
  }

  return data || [];
}

function createReviewToken() {
  return `${crypto.randomUUID()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isSleepTask(task) {
  return /sleep/i.test(task?.task || "");
}

async function sendApprovalEmail(submissionId) {
  const response = await fetch("/api/send-approval-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ submissionId, leaderEmail: LEADER_EMAIL })
  });

  if (!response.ok) {
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new Error(payload?.error || "Email delivery failed");
  }
}

async function upsertSleepCompletion({ index, task, trackerDate, trackerSignature, plan, totalTasks }) {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user) {
    throw new Error("Please sign in before logging sleep completion.");
  }

  const payload = {
    user_id: user.id,
    athlete_email: user.email,
    role: plan?.role || "General",
    tracker_date: trackerDate,
    plan_signature: trackerSignature,
    task_index: index,
    task_category: task.category,
    task_label: task.task,
    status: "approved",
    video_path: `self-check/${trackerDate}/sleep-check`,
    original_filename: "Sleep self-check",
    review_token: createReviewToken(),
    review_notes: "Athlete self-completed the sleep target.",
    total_tasks_snapshot: totalTasks,
    leader_email: LEADER_EMAIL,
    updated_at: new Date().toISOString()
  };

  const { error } = await supabaseClient
    .from("workout_submissions")
    .upsert(payload, {
      onConflict: "user_id,tracker_date,plan_signature,task_index"
    });

  if (error) {
    throw error;
  }
}

async function clearSleepCompletion({ index, trackerDate, trackerSignature }) {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user) {
    throw new Error("Please sign in before updating sleep completion.");
  }

  const { error } = await supabaseClient
    .from("workout_submissions")
    .delete()
    .eq("user_id", user.id)
    .eq("tracker_date", trackerDate)
    .eq("plan_signature", trackerSignature)
    .eq("task_index", index);

  if (error) {
    throw error;
  }
}

async function uploadWorkoutProof({ file, index, task, trackerDate, trackerSignature, plan, totalTasks }) {
  const supabaseClient = getSupabaseClient();
  const user = await getCurrentUser();
  if (!supabaseClient || !user) {
    throw new Error("Please sign in before uploading proof.");
  }

  const filePath = [
    user.id,
    trackerDate,
    slugify(trackerSignature),
    `${index + 1}-${Date.now()}-${sanitizeFileName(file.name)}`
  ].join("/");

  const { error: uploadError } = await supabaseClient
    .storage
    .from("workout-proofs")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false
    });

  if (uploadError) {
    throw uploadError;
  }

  const reviewToken = createReviewToken();
  const payload = {
    user_id: user.id,
    athlete_email: user.email,
    role: plan?.role || "General",
    tracker_date: trackerDate,
    plan_signature: trackerSignature,
    task_index: index,
    task_category: task.category,
    task_label: task.task,
    status: "pending",
    video_path: filePath,
    original_filename: file.name,
    review_token: reviewToken,
    total_tasks_snapshot: totalTasks,
    leader_email: LEADER_EMAIL,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabaseClient
    .from("workout_submissions")
    .upsert(payload, {
      onConflict: "user_id,tracker_date,plan_signature,task_index"
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  let emailSent = true;
  let emailError = "";

  try {
    await sendApprovalEmail(data.id);
  } catch (error) {
    emailSent = false;
    emailError = error?.message || "Email delivery failed";
  }

  return {
    submission: data,
    emailSent,
    emailError
  };
}

function buildTrackerCardTitle(category) {
  if (category === "Skill") return "Skill Development";
  if (category === "Agility") return "Agility & Speed";
  if (category === "Recovery") return "Recovery Protocol";
  return `${category} Training`;
}

function getTrackerGateMessage({ isConfigured, user }) {
  if (!isConfigured) {
    return "Connect Supabase in supabase-config.js to enable athlete accounts, video uploads, and approval tracking.";
  }
  if (!user) {
    return "Sign in to upload workout proof. Each athlete account keeps approvals and progress private.";
  }
  return "";
}

async function setupTrackerPage() {
  const list = document.getElementById("trackerChecklist");
  const label = document.getElementById("trackerPercentLabel");
  const summaryText = document.getElementById("trackerSummaryText");
  const planSource = document.getElementById("trackerPlanSource");
  const dateBadge = document.getElementById("trackerDateBadge");
  const trackerCircle = document.getElementById("trackerCircle");
  const trackerCirclePercent = document.getElementById("trackerCirclePercent");
  if (!list || !label || !summaryText || !planSource || !dateBadge || !trackerCircle || !trackerCirclePercent) return;

  const plan = getStoredPlan();
  const tasks = getTrackerTasks(plan);
  const trackerSignature = getTrackerSignature(tasks);
  const trackerDate = getTodayKey();
  const uploading = new Set();

  const render = async () => {
    const isConfigured = isSupabaseConfigured();
    const user = await getCurrentUser();
    const records = isConfigured && user ? await fetchDailySubmissionRecords(trackerDate, trackerSignature) : [];
    const recordMap = new Map(records.map((record) => [Number(record.task_index), record]));
    const approvedCount = tasks.filter((_, index) => recordMap.get(index)?.status === "approved").length;
    const pendingCount = tasks.filter((_, index) => recordMap.get(index)?.status === "pending").length;
    const redoCount = tasks.filter((_, index) => recordMap.get(index)?.status === "do_again").length;
    const percent = tasks.length ? Math.round((approvedCount / tasks.length) * 100) : 0;

    dateBadge.textContent = getFormattedToday();
    planSource.textContent = plan
      ? `Proof uploads are linked to your ${plan.role} ${plan.level.toLowerCase()} plan for ${plan.timeLabel} per day.`
      : "No generated plan found yet, so the tracker is showing the default training proof flow.";

    const gateMessage = getTrackerGateMessage({ isConfigured, user });

    list.innerHTML = groupTrackerTasks(tasks).map((group) => `
      <article class="glass-card tracker-card">
        <div class="tracker-card-header">
          <div class="tracker-card-icon" aria-hidden="true">${getTrackerIcon(group.category)}</div>
          <div>
            <h3>${escapeHtml(buildTrackerCardTitle(group.category))}</h3>
          </div>
        </div>
        <div class="tracker-card-list">
          ${group.items.map((task) => {
            const record = recordMap.get(task.index);
            const sleepTask = isSleepTask(task);
            const meta = sleepTask
              ? (record?.status === "approved"
                ? { label: "Completed", className: "approved", detail: "Sleep target self-logged." }
                : { label: "Pending", className: "idle", detail: "Tick this once the sleep target is completed." })
              : getStatusMeta(uploading.has(task.index) ? "uploading" : record?.status);
            return `
              <div class="tracker-proof-item">
                <div class="tracker-proof-copy">
                  <span>${escapeHtml(task.task)}</span>
                  <small>${escapeHtml(record?.original_filename || meta.detail)}</small>
                  ${record?.updated_at ? `<small>Last update: ${escapeHtml(formatDateTime(record.updated_at))}</small>` : ""}
                  ${record?.review_notes ? `<small>${escapeHtml(record.review_notes)}</small>` : ""}
                </div>
                <div class="tracker-proof-actions">
                  <span class="proof-status ${meta.className}">${escapeHtml(meta.label)}</span>
                  ${sleepTask
                    ? `<label class="sleep-check-toggle ${!isConfigured || !user ? "disabled" : ""}">
                        <input type="checkbox" data-sleep-index="${task.index}" ${record?.status === "approved" ? "checked" : ""} ${!isConfigured || !user ? "disabled" : ""}>
                        <span>Mark Complete</span>
                      </label>`
                    : `<label class="btn btn-secondary proof-upload-button ${!isConfigured || !user || uploading.has(task.index) ? "disabled" : ""}">
                        ${record ? "Upload Again" : "Upload Video"}
                        <input type="file" accept="video/*" data-index="${task.index}" ${!isConfigured || !user || uploading.has(task.index) ? "disabled" : ""} hidden>
                      </label>`
                  }
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </article>
    `).join("");

    if (isConfigured && user) {
      const analyticsHistory = getStoredAnalyticsHistory();
      analyticsHistory[trackerDate] = {
        completed: approvedCount,
        total: tasks.length,
        percent,
        role: plan?.role || "General"
      };
      setStoredAnalyticsHistory(analyticsHistory);
    }

    label.textContent = `${percent}%`;
    trackerCirclePercent.textContent = `${percent}%`;
    trackerCircle.style.background = `conic-gradient(var(--primary-bright) 0deg ${(percent / 100) * 360}deg, rgba(255, 255, 255, 0.08) ${(percent / 100) * 360}deg 360deg)`;

    if (gateMessage) {
      summaryText.innerHTML = `${escapeHtml(gateMessage)} <button type="button" class="inline-link-button" id="trackerAuthPrompt">Open account access</button>`;
    } else if (approvedCount === tasks.length) {
      summaryText.textContent = "Every proof is approved for today. The session is fully validated.";
    } else if (pendingCount > 0 || redoCount > 0) {
      summaryText.textContent = `${approvedCount} approved, ${pendingCount} pending review, ${redoCount} marked do again.`;
    } else {
      summaryText.textContent = `${approvedCount} of ${tasks.length} training blocks approved today. Upload proof for the remaining tasks.`;
    }

    const authPrompt = document.getElementById("trackerAuthPrompt");
    if (authPrompt) {
      authPrompt.addEventListener("click", () => openAuthModal("signin"));
    }
  };

  list.onchange = async (event) => {
    const sleepInput = event.target.closest("input[type='checkbox'][data-sleep-index]");
    if (sleepInput) {
      const index = Number(sleepInput.dataset.sleepIndex);
      try {
        if (sleepInput.checked) {
          await upsertSleepCompletion({
            index,
            task: tasks[index],
            trackerDate,
            trackerSignature,
            plan,
            totalTasks: tasks.length
          });
          showToast("Sleep task marked complete.", "success");
        } else {
          await clearSleepCompletion({
            index,
            trackerDate,
            trackerSignature
          });
          showToast("Sleep task unchecked.", "info");
        }
      } catch (error) {
        sleepInput.checked = !sleepInput.checked;
        showToast(error?.message || "Could not update sleep completion.", "error");
      } finally {
        await render();
        document.dispatchEvent(new CustomEvent("elite-tracker-updated"));
      }
      return;
    }

    const input = event.target.closest("input[type='file']");
    if (!input || !input.files?.length) return;

    const index = Number(input.dataset.index);
    const file = input.files[0];
    uploading.add(index);
    await render();

    try {
      const result = await uploadWorkoutProof({
        file,
        index,
        task: tasks[index],
        trackerDate,
        trackerSignature,
        plan,
        totalTasks: tasks.length
      });
      showToast(
        result.emailSent
          ? "Video uploaded and sent for leader review."
          : "Video uploaded. Review email could not be sent automatically.",
        result.emailSent ? "success" : "info"
      );
    } catch (error) {
      showToast(error?.message || "Proof upload failed.", "error");
    } finally {
      uploading.delete(index);
      input.value = "";
      await render();
      document.dispatchEvent(new CustomEvent("elite-tracker-updated"));
    }
  };

  await render();

  if (window.__eliteTrackerPoll) {
    window.clearInterval(window.__eliteTrackerPoll);
  }

  if (isSupabaseConfigured()) {
    window.__eliteTrackerPoll = window.setInterval(async () => {
      await render();
    }, TRACKER_REFRESH_MS);
  }
}

function groupAnalyticsEntries(rows) {
  const grouped = new Map();
  rows.forEach((row) => {
    const key = row.tracker_date;
    if (!grouped.has(key)) {
      grouped.set(key, {
        date: key,
        completed: 0,
        total: Number(row.total_tasks_snapshot) || 0
      });
    }
    const entry = grouped.get(key);
    entry.total = Math.max(entry.total, Number(row.total_tasks_snapshot) || 0);
    if (row.status === "approved") {
      entry.completed += 1;
    }
  });

  return Array.from(grouped.values())
    .map((entry) => ({
      ...entry,
      percent: entry.total ? Math.round((entry.completed / entry.total) * 100) : 0
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);
}

async function setupAnalyticsPage() {
  const chartWrap = document.getElementById("lineChartWrap");
  const summary = document.getElementById("analyticsSummary");
  const empty = document.getElementById("analyticsEmptyState");
  const lineChartCard = document.getElementById("lineChartCard");
  if (!chartWrap || !summary || !empty || !lineChartCard) return;

  let entries = [];
  if (isSupabaseConfigured() && await getCurrentUser()) {
    entries = groupAnalyticsEntries(await fetchSubmissionHistory());
  } else {
    const localHistory = getStoredAnalyticsHistory();
    entries = Object.entries(localHistory)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, value]) => ({ date, ...value }));
  }

  if (!entries.length) {
    lineChartCard.hidden = true;
    summary.innerHTML = "";
    empty.hidden = false;
    const message = empty.querySelector("p");
    if (message && isSupabaseConfigured() && !await getCurrentUser()) {
      message.textContent = "Sign in and start uploading approved workout proof to build your personal analytics line chart.";
    }
    return;
  }

  empty.hidden = true;
  lineChartCard.hidden = false;

  const average = Math.round(entries.reduce((sum, item) => sum + item.percent, 0) / entries.length);
  const best = Math.max(...entries.map((item) => item.percent));
  const latest = entries[entries.length - 1];

  summary.innerHTML = `
    <div class="analytics-summary-card">
      <span>Latest Day</span>
      <strong>${latest.percent}%</strong>
    </div>
    <div class="analytics-summary-card">
      <span>7-Day Average</span>
      <strong>${average}%</strong>
    </div>
    <div class="analytics-summary-card">
      <span>Best Day</span>
      <strong>${best}%</strong>
    </div>
  `;

  const width = 100;
  const height = 100;
  const step = entries.length > 1 ? width / (entries.length - 1) : 0;
  const points = entries.map((entry, index) => {
    const x = entries.length > 1 ? index * step : width / 2;
    const y = height - entry.percent;
    return { ...entry, x, y };
  });
  const polylinePoints = points.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPoints = `0,100 ${polylinePoints} ${width},100`;

  chartWrap.innerHTML = `
    <div class="line-chart-grid">
      <div class="line-chart-labels">
        <span>100%</span>
        <span>75%</span>
        <span>50%</span>
        <span>25%</span>
        <span>0%</span>
      </div>
      <svg class="line-chart-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Daily progress line chart">
        <polygon class="line-chart-area" points="${areaPoints}"></polygon>
        <polyline class="line-chart-line" points="${polylinePoints}"></polyline>
        ${points.map((point) => `<circle class="line-chart-point" cx="${point.x}" cy="${point.y}" r="2.8"></circle>`).join("")}
      </svg>
      <div class="line-chart-xlabels" style="grid-template-columns: repeat(${entries.length}, minmax(0, 1fr));">
        ${entries.map((entry) => `<span>${escapeHtml(formatHistoryDate(entry.date))}<br>${entry.completed}/${entry.total}</span>`).join("")}
      </div>
    </div>
  `;
}

async function setupHomeReadiness() {
  const scoreEl = document.getElementById("homeReadinessScore");
  const stateEl = document.getElementById("homeReadinessState");
  const roleEl = document.getElementById("homeReadinessRole");
  const focusEl = document.getElementById("homeReadinessFocus");
  const recoveryEl = document.getElementById("homeReadinessRecovery");
  const modeEl = document.getElementById("homeReadinessMode");
  const ringEl = document.getElementById("homeReadinessRing");
  if (!scoreEl || !stateEl || !roleEl || !focusEl || !recoveryEl || !modeEl || !ringEl) return;

  const plan = getStoredPlan();
  const tasks = getTrackerTasks(plan);
  const trackerSignature = getTrackerSignature(tasks);
  const todayKey = getTodayKey();
  const role = plan?.role || "No plan yet";
  const firstRecovery = tasks.find((task) => task.category === "Recovery");
  let approvedCount = 0;
  let firstPending = tasks[0];

  if (isSupabaseConfigured() && await getCurrentUser()) {
    const records = await fetchDailySubmissionRecords(todayKey, trackerSignature);
    const recordMap = new Map(records.map((record) => [Number(record.task_index), record]));
    approvedCount = tasks.filter((_, index) => recordMap.get(index)?.status === "approved").length;
    firstPending = tasks.find((_, index) => recordMap.get(index)?.status !== "approved");
  } else {
    const trackerState = getStoredTracker();
    const checkedItems = Array.isArray(trackerState?.checked) &&
      trackerState?.date === todayKey &&
      trackerState?.signature === trackerSignature
      ? trackerState.checked
      : tasks.map(() => false);
    approvedCount = checkedItems.filter(Boolean).length;
    firstPending = tasks.find((_, index) => !checkedItems[index]);
  }

  const percent = tasks.length ? Math.round((approvedCount / tasks.length) * 100) : 0;
  let state = "Build your plan";
  let mode = "Elite Mode";
  let recovery = "Awaiting tracker data";

  if (plan) {
    if (percent === 100) {
      state = "Match fit";
      mode = "Ready";
      recovery = "Recovery completed";
    } else if (percent >= 70) {
      state = "Almost ready";
      mode = "Sharp";
      recovery = "Cool-down pending";
    } else if (percent >= 35) {
      state = "In progress";
      mode = "Training";
      recovery = firstRecovery ? "Recovery remaining" : "Recovery tracked";
    } else {
      state = "Getting started";
      mode = "Focus";
      recovery = firstRecovery ? "Recovery not started" : "Awaiting work";
    }
  }

  scoreEl.textContent = `${percent}%`;
  stateEl.textContent = state;
  roleEl.textContent = role;
  focusEl.textContent = firstPending ? firstPending.task : "All tasks approved";
  recoveryEl.textContent = recovery;
  modeEl.textContent = mode;
  ringEl.style.background = `conic-gradient(#ffffff 0deg ${(percent / 100) * 360}deg, rgba(255, 255, 255, 0.08) ${(percent / 100) * 360}deg 360deg)`;
}

function setupContactForm() {
  const form = document.getElementById("contactForm");
  const successMessage = document.getElementById("contactSuccessMessage");
  if (!form || !successMessage) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    successMessage.hidden = true;
    successMessage.textContent = "Your request has been sent successfully. The team will get back to you soon.";

    const submitButton = form.querySelector("button[type='submit']");
    const originalLabel = submitButton ? submitButton.textContent : "";
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Sending...";
    }

    try {
      const formData = new FormData(form);
      formData.append("_subject", "Elite Cricket Fitness Consultation Request");
      formData.append("_captcha", "false");
      formData.append("_template", "table");

      const response = await fetch("https://formsubmit.co/ajax/elitecrickfitness07@gmail.com", {
        method: "POST",
        headers: {
          Accept: "application/json"
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error("Submission failed");
      }

      successMessage.hidden = false;
      form.reset();
    } catch {
      successMessage.hidden = false;
      successMessage.textContent = "Your request could not be sent right now. Please try again in a moment or call directly.";
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalLabel;
      }
    }
  });
}

function setupCoachRatings() {
  const coachCards = document.querySelectorAll(".coach-card[data-coach-id]");
  if (!coachCards.length) return;

  const storedRatings = getStoredCoachRatings();

  const renderSummary = (card) => {
    const coachId = card.dataset.coachId;
    const ratings = storedRatings[coachId] || [];
    const valueEl = card.querySelector("[data-rating-value]");
    const countEl = card.querySelector("[data-rating-count]");
    if (!valueEl || !countEl) return;

    if (!ratings.length) {
      valueEl.textContent = "New";
      countEl.textContent = "No ratings yet";
      return;
    }

    const average = (ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length).toFixed(1);
    valueEl.textContent = `${average}/5`;
    countEl.textContent = `${ratings.length} rating${ratings.length > 1 ? "s" : ""}`;
  };

  coachCards.forEach((card) => {
    renderSummary(card);

    const toggleBtn = card.querySelector(".rate-toggle-btn");
    const form = card.querySelector("[data-rating-form]");
    const starsWrap = card.querySelector("[data-stars]");
    const ratingInput = form?.querySelector("input[name='rating']");
    const messageEl = card.querySelector("[data-rating-message]");
    if (!toggleBtn || !form || !starsWrap || !ratingInput || !messageEl) return;

    toggleBtn.addEventListener("click", () => {
      form.hidden = !form.hidden;
      messageEl.textContent = "";
    });

    starsWrap.addEventListener("click", (event) => {
      const button = event.target.closest(".coach-star");
      if (!button) return;
      const rating = Number(button.dataset.star);
      ratingInput.value = String(rating);
      starsWrap.querySelectorAll(".coach-star").forEach((star) => {
        star.classList.toggle("active", Number(star.dataset.star) <= rating);
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const rating = Number(ratingInput.value);
      const review = String(new FormData(form).get("review") || "").trim();
      if (!rating) {
        messageEl.textContent = "Please select a star rating before submitting.";
        return;
      }

      const coachId = card.dataset.coachId;
      if (!storedRatings[coachId]) {
        storedRatings[coachId] = [];
      }

      storedRatings[coachId].push({
        rating,
        review,
        submittedAt: new Date().toISOString()
      });
      setStoredCoachRatings(storedRatings);
      renderSummary(card);
      form.reset();
      ratingInput.value = "";
      starsWrap.querySelectorAll(".coach-star").forEach((star) => star.classList.remove("active"));
      messageEl.textContent = "Thanks. Your consultation rating has been saved.";
    });
  });
}

async function fetchApprovalSubmission(token) {
  const response = await fetch(`/api/review-submission?token=${encodeURIComponent(token)}`);
  if (!response.ok) {
    throw new Error("Review link is invalid or has expired.");
  }
  return response.json();
}

async function submitApprovalDecision(token, action) {
  const response = await fetch("/api/review-submission", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ token, action })
  });
  if (!response.ok) {
    throw new Error("Could not update review status.");
  }
  return response.json();
}

async function setupApprovalPage() {
  if (document.body.dataset.page !== "approval") return;
  const shell = document.getElementById("approvalShell");
  if (!shell) return;

  const token = new URLSearchParams(window.location.search).get("token");
  if (!token) {
    shell.innerHTML = `
      <div class="glass-card approval-card">
        <span class="eyebrow">Review Link</span>
        <h1>Approval link missing</h1>
        <p>This page needs a valid review token from the leader email.</p>
      </div>
    `;
    return;
  }

  shell.innerHTML = `
    <div class="glass-card approval-card">
      <span class="eyebrow">Coach Review</span>
      <h1>Loading proof review...</h1>
      <p>Fetching the athlete submission and secure video preview.</p>
    </div>
  `;

  try {
    const payload = await fetchApprovalSubmission(token);
    const submission = payload.submission;
    const meta = getStatusMeta(submission.status);
    shell.innerHTML = `
      <div class="glass-card approval-card">
        <div class="approval-header">
          <div>
            <span class="eyebrow">Coach Review</span>
            <h1>${escapeHtml(submission.task_label)}</h1>
            <p>${escapeHtml(submission.role)} athlete on ${escapeHtml(submission.tracker_date)}.</p>
          </div>
          <span class="proof-status ${meta.className}">${escapeHtml(meta.label)}</span>
        </div>
        <div class="approval-meta-grid">
          <div class="metric-tile"><span>Athlete</span><strong>${escapeHtml(submission.athlete_email || "Private athlete")}</strong></div>
          <div class="metric-tile"><span>Category</span><strong>${escapeHtml(submission.task_category)}</strong></div>
          <div class="metric-tile"><span>Uploaded</span><strong>${escapeHtml(formatDateTime(submission.updated_at || submission.created_at))}</strong></div>
          <div class="metric-tile"><span>Leader Inbox</span><strong>${escapeHtml(submission.leader_email || LEADER_EMAIL)}</strong></div>
        </div>
        <div class="approval-video-wrap">
          <video controls playsinline class="approval-video" src="${escapeHtml(submission.video_url)}"></video>
        </div>
        <div class="approval-actions">
          <button type="button" class="btn btn-primary" id="approveSubmissionButton">Approve</button>
          <button type="button" class="btn btn-secondary" id="redoSubmissionButton">Do Again</button>
        </div>
        <p class="contact-success-message" id="approvalFeedback" hidden></p>
      </div>
    `;

    const feedback = document.getElementById("approvalFeedback");
    const approveButton = document.getElementById("approveSubmissionButton");
    const redoButton = document.getElementById("redoSubmissionButton");

    approveButton?.addEventListener("click", async () => {
      if (!feedback) return;
      approveButton.disabled = true;
      redoButton.disabled = true;
      try {
        await submitApprovalDecision(token, "approved");
        feedback.hidden = false;
        feedback.textContent = "Submission approved. The athlete tracker will update on the website.";
        showToast("Submission approved.", "success");
      } catch (error) {
        feedback.hidden = false;
        feedback.textContent = error?.message || "Approval failed.";
      } finally {
        approveButton.disabled = false;
        redoButton.disabled = false;
      }
    });

    redoButton?.addEventListener("click", async () => {
      if (!feedback) return;
      approveButton.disabled = true;
      redoButton.disabled = true;
      try {
        await submitApprovalDecision(token, "do_again");
        feedback.hidden = false;
        feedback.textContent = "Marked as do again. The athlete will see that a fresh upload is needed.";
        showToast("Submission sent back.", "info");
      } catch (error) {
        feedback.hidden = false;
        feedback.textContent = error?.message || "Status update failed.";
      } finally {
        approveButton.disabled = false;
        redoButton.disabled = false;
      }
    });
  } catch (error) {
    shell.innerHTML = `
      <div class="glass-card approval-card">
        <span class="eyebrow">Coach Review</span>
        <h1>Review link unavailable</h1>
        <p>${escapeHtml(error?.message || "This proof review link could not be opened.")}</p>
      </div>
    `;
  }
}

async function refreshDynamicViews() {
  await hydratePlanFromCloud();
  setupPlanPage();
  await setupTrackerPage();
  await setupAnalyticsPage();
  await setupHomeReadiness();
}

async function initApp() {
  markActiveNav();
  setupNavToggle();
  setupReveal();
  await setupAuthUi();
  await hydratePlanFromCloud();
  setupJourneyBuilder();
  setupPlanPage();
  await setupTrackerPage();
  await setupAnalyticsPage();
  setupContactForm();
  await setupHomeReadiness();
  setupCoachRatings();
  await setupApprovalPage();

  document.addEventListener(AUTH_EVENT, async () => {
    await renderAuthButton();
    await refreshDynamicViews();
  });

  document.addEventListener("elite-tracker-updated", async () => {
    await setupAnalyticsPage();
    await setupHomeReadiness();
  });

  document.addEventListener("visibilitychange", async () => {
    if (!document.hidden) {
      await refreshDynamicViews();
    }
  });
}

initApp();

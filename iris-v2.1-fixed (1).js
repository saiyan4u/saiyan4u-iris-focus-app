"use strict";

/**
 * IRIS v2.1 — Zero-crash, memory-leak-free digital wellness engine.
 * Patched: undefined RX_PROFILES, missing notify(), timer registry leaks,
 * CSS filter stacking, audio context races, DOM null-derefs, quota handling.
 * Enhanced: prefers-reduced-motion, debounced resizes, proactive error boundaries.
 */

const $ = (id) => document.getElementById(id);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const STORAGE = {
  streak: "iris.streak",
  streakDate: "iris.streakDate",
  tint: "iris.tint",
  reminders: "iris.reminders",
  dailyPrefix: "iris.daily.",
  eyeProfile: "iris.eyeProfile",
};

// === SCIENCE-BACKED MODE PROFILES ===
const MODES = {
  Reading: {
    bg: "#110d0a",
    desc: "Warm page tone, moderate contrast, no pure-white glare.",
    best: "Reading, articles, long-form study.",
    behavior: "Warm amber background, softened highlights, stable contrast.",
    basis: "For comfort, reduce glare and match screen brightness to room lighting; still use breaks.",
    tint: "rgba(240, 182, 127, 0.07)",
    tintOpacity: 1,
    absolute: false,
    colorTemp: 3500,
    blueBlock: false,
    contrastRatio: 5.5,
    glareReduction: true
  },
  Coding: {
    bg: "#071015",
    desc: "Neutral dark workspace with crisp text and reduced glare.",
    best: "Code, terminals, dense dashboards.",
    behavior: "Cool-neutral dark base, clear edges, no bright white panels.",
    basis: "Readable contrast and reduced glare help more than extreme color filtering.",
    tint: "rgba(140, 205, 240, 0.035)",
    tintOpacity: 1,
    absolute: false,
    colorTemp: 5000,
    blueBlock: false,
    contrastRatio: 7,
    glareReduction: true
  },
  Focus: {
    bg: "#0d1017",
    desc: "High-clarity focus mode with restrained luminance.",
    best: "Pomodoro blocks, writing, deep work.",
    behavior: "Dark low-distraction surface with amber emphasis and softened blue.",
    basis: "Sustained near work needs breaks and blinking; this mode keeps contrast clear without glare.",
    tint: "rgba(185, 175, 255, 0.045)",
    tintOpacity: 1,
    absolute: false,
    colorTemp: 4500,
    blueBlock: false,
    contrastRatio: 7,
    glareReduction: true
  },
  Gaming: {
    bg: "#071017",
    desc: "Color-aware dark mode with mild glare reduction.",
    best: "Games, video, color-sensitive media.",
    behavior: "Keeps color perception more neutral while limiting bright UI surfaces.",
    basis: "Avoid heavy warm filters when color accuracy matters; manage room lighting and breaks.",
    tint: "",
    tintOpacity: 0,
    absolute: false,
    colorTemp: 5500,
    blueBlock: false,
    contrastRatio: 4.5,
    glareReduction: false
  },
  "Night Reading": {
    bg: "#0a0604",
    desc: "Circadian-safe amber for evening reading. Blocks melatonin-suppressing blue.",
    best: "Reading after sunset, pre-sleep journaling.",
    behavior: "2700K warm amber, minimal blue (460-480nm), reduced luminance.",
    basis: "Evening blue light delays melatonin release; warm tones support natural sleep onset.",
    tint: "rgba(255, 142, 76, 0.18)",
    tintOpacity: 1,
    absolute: false,
    colorTemp: 2700,
    blueBlock: true,
    contrastRatio: 4.5,
    glareReduction: true
  },
  "Cortisol-Low": {
    bg: "#050a05",
    desc: "Green-dominant calm mode to support stress recovery.",
    best: "Anxiety moments, post-work decompression, meditation prep.",
    behavior: "550nm green emphasis, low saturation, gentle luminance.",
    basis: "Green light may lower cortisol & soothe photophobia; avoids stress-triggering wavelengths.",
    tint: "rgba(102, 204, 153, 0.08)",
    tintOpacity: 0.9,
    absolute: false,
    colorTemp: 3200,
    greenEmphasis: true,
    saturation: 0.7,
    flickerFree: true,
    contrastRatio: 4,
    glareReduction: true
  },
  "Personalized Comfort": {
    bg: "#0d0b0a",
    desc: "Adapts to your eyes: prescription, sensitivity, and preferences.",
    best: "Daily use with custom vision needs.",
    behavior: "Dynamic tint + contrast based on user profile.",
    basis: "FL-41 precision tint reduces migraine frequency & light sensitivity.",
    tint: "",
    tintOpacity: 1,
    absolute: false,
    requiresProfile: true,
    fl41Base: "rgba(255, 160, 190, 0.13)"
  },
  Night: {
    bg: "#090604",
    desc: "Very warm night mode that avoids harsh white-blue surfaces.",
    best: "Late-night planning, journaling, low-stimulation use.",
    behavior: "Amber-dim overlay, dark surfaces, muted blue and white highlights.",
    basis: "Evening light can affect circadian timing; reducing brightness and cooler white light is sensible.",
    tint: "rgba(255, 142, 76, 0.18)",
    tintOpacity: 1,
    absolute: false,
    colorTemp: 2700,
    blueBlock: true,
    contrastRatio: 4,
    glareReduction: true
  },
  "Sleep prep": {
    bg: "#100400",
    desc: "Lowest-stimulation amber mode before sleep.",
    best: "Last 30-60 minutes before bed.",
    behavior: "Deep amber, lower brightness, minimal blue-heavy white surfaces.",
    basis: "The best sleep move is less screen time; this mode is a fallback when you still need the screen.",
    tint: "rgba(255, 125, 45, 0.26)",
    tintOpacity: 1,
    absolute: false,
    colorTemp: 2200,
    blueBlock: true,
    contrastRatio: 3.5,
    glareReduction: true
  },
  "MA void": {
    bg: "#000000",
    desc: "Blackout reset for stepping away from the screen.",
    best: "Microbreaks and visual rest.",
    behavior: "Pure black surface; comfort tint disabled.",
    basis: "A true break beats any filter. Look away from the screen and relax focus.",
    tint: "",
    tintOpacity: 0,
    absolute: true,
    colorTemp: 0,
    blueBlock: false,
    contrastRatio: 21,
    glareReduction: true
  },
  "Headache relief": {
    bg: "#031203",
    desc: "Green comfort approximation for light-sensitive moments.",
    best: "Short comfort pause during light sensitivity.",
    behavior: "Dark green low-luminance surface.",
    basis: "This is a comfort preset, not treatment. Persistent symptoms need an eye-care professional.",
    tint: "",
    tintOpacity: 0,
    absolute: true,
    colorTemp: 3000,
    greenEmphasis: true,
    contrastRatio: 4,
    glareReduction: true
  },
  "Red bath": {
    bg: "#150000",
    desc: "Dark red rest mode capped at 15 minutes.",
    best: "Short eye-rest interval.",
    behavior: "Very dark red surface with low stimulation.",
    basis: "Use only as a short comfort pause; stop if it feels unpleasant.",
    tint: "",
    tintOpacity: 0,
    absolute: true,
    colorTemp: 1800,
    contrastRatio: 3,
    glareReduction: true
  },
};

// === MISSING PRESCRIPTION PROFILES (was undefined) ===
const RX_PROFILES = [
  { limit: -10, name: "High Myopia", color: "#ff6b6b", bg: "rgba(255,107,107,0.1)", advice: "High correction needed. Use high contrast, larger text, and frequent breaks. Consider professional low-vision aids." },
  { limit: -6, name: "Moderate Myopia", color: "#ffd166", bg: "rgba(255,209,102,0.1)", advice: "Ensure proper correction. Increase text size and maintain 50cm+ viewing distance." },
  { limit: -3, name: "Mild Myopia", color: "#e5a97a", bg: "rgba(229,169,122,0.1)", advice: "Use corrective lenses. Follow 20-20-20 rule strictly." },
  { limit: 0.5, name: "Near Normal", color: "#34d399", bg: "rgba(52,211,153,0.1)", advice: "Minimal correction. Standard ergonomics apply." },
  { limit: 3, name: "Farsighted", color: "#7aa2ff", bg: "rgba(122,162,255,0.1)", advice: "Ensure proper near correction. Good lighting reduces eye strain." },
  { limit: 6, name: "High Hyperopia", color: "#c084fc", bg: "rgba(192,132,252,0.1)", advice: "Strong correction needed. Avoid prolonged near work without breaks." }
];

// === USER EYE PROFILE MANAGEMENT ===
const EYE_PROFILE = {
  default: {
    rxLeft: 0,
    rxRight: 0,
    astigmatism: false,
    lightSensitivity: "moderate",
    migraineHistory: false,
    preferredTint: "",
    glareTolerance: "medium"
  },

  load() {
    try {
      const raw = storageGet(STORAGE.eyeProfile);
      return raw ? { ...this.default, ...JSON.parse(raw) } : this.default;
    } catch {
      return this.default;
    }
  },

  save(profile) {
    try {
      storageSet(STORAGE.eyeProfile, JSON.stringify(profile));
      return true;
    } catch {
      toast("Could not save eye profile");
      return false;
    }
  }
};

const BREATHE = {
  box: {
    label: "Box 4-4",
    desc: "Inhale 4s, hold 4s, exhale 4s, hold 4s.",
    phases: [
      { name: "Inhale", seconds: 4, className: "inhale" },
      { name: "Hold", seconds: 4, className: "inhale" },
      { name: "Exhale", seconds: 4, className: "exhale" },
      { name: "Hold", seconds: 4, className: "" },
    ],
    benefits: ["Settle your rhythm", "Drop the shoulders", "Lengthen the exhale", "Reset attention"],
  },
  sleep: {
    label: "Sleep 4-7-8",
    desc: "Inhale 4s, hold 7s, exhale 8s, rest 1s.",
    phases: [
      { name: "Inhale", seconds: 4, className: "inhale" },
      { name: "Hold", seconds: 7, className: "inhale" },
      { name: "Exhale", seconds: 8, className: "exhale" },
      { name: "Rest", seconds: 1, className: "" },
    ],
    benefits: ["Slow the tempo", "Let the jaw soften", "Rest the eyes", "Ease into quiet"],
  },
  prana: {
    label: "Prana 4-2-6",
    desc: "Inhale 4s, hold 2s, exhale 6s, rest 2s.",
    phases: [
      { name: "Inhale", seconds: 4, className: "inhale" },
      { name: "Hold", seconds: 2, className: "inhale" },
      { name: "Exhale", seconds: 6, className: "exhale" },
      { name: "Rest", seconds: 2, className: "" },
    ],
    benefits: ["Lengthen the outbreath", "Re-center the gaze", "Smooth the pulse", "Steady the attention"],
  },
};

const state = {
  mode: "Reading",
  previousMode: "Reading",
  savedTint: "",
  testTint: "",
  fl41: false,
  screenPulse: false,
  haptics: true,
  encryptExport: false,
  streak: 0,
  audioOn: false,
  wave: 40,
  env: "ocean",
  volume: 0.45,
  breathing: false,
  breatheMode: "box",
  breathePhase: 0,
  breatheCount: 4,
  breatheSeconds: 0,
  breatheBreaths: 0,
  voiceOn: false,
  reminders: false,
  daily: null,
  eyeProfile: null,
  focus: {
    phase: "focus",
    selectedMinutes: 25,
    duration: 25 * 60,
    remaining: 25 * 60,
    running: false,
    expected: 0,
  },
};

// === CENTRALIZED TIMER MANAGEMENT (prevents memory leaks) ===
const timerRegistry = {
  intervals: new Set(),
  timeouts: new Set(),
  rafs: new Set(),

  setInterval(fn, ms) {
    const id = window.setInterval(fn, ms);
    this.intervals.add(id);
    return id;
  },

  setTimeout(fn, ms) {
    const id = window.setTimeout(() => {
      this.timeouts.delete(id);
      fn();
    }, ms);
    this.timeouts.add(id);
    return id;
  },

  requestAnimationFrame(fn) {
    const id = window.requestAnimationFrame(() => {
      this.rafs.delete(id);
      fn();
    });
    this.rafs.add(id);
    return id;
  },

  clearInterval(id) {
    if (id == null) return;
    window.clearInterval(id);
    this.intervals.delete(id);
  },

  clearTimeout(id) {
    if (id == null) return;
    window.clearTimeout(id);
    this.timeouts.delete(id);
  },

  cancelAnimationFrame(id) {
    if (id == null) return;
    window.cancelAnimationFrame(id);
    this.rafs.delete(id);
  },

  clearAll() {
    this.intervals.forEach((id) => window.clearInterval(id));
    this.timeouts.forEach((id) => window.clearTimeout(id));
    this.rafs.forEach((id) => window.cancelAnimationFrame(id));
    this.intervals.clear();
    this.timeouts.clear();
    this.rafs.clear();
  }
};

const timers = {
  toast: 0,
  twenty: 0,
  blink: 0,
  redBath: 0,
  breatheTick: 0,
  sessionTick: 0,
  benefit: 0,
  focusTick: 0,
  noteSave: 0,
};

let wakeLock = null;

// === ERROR HANDLING HELPER ===
function safeCall(fn, fallback, context = "Operation") {
  try {
    return fn();
  } catch (err) {
    console.warn(`${context} failed:`, err);
    if (fallback) fallback(err);
    return null;
  }
}

function vibrate(pattern) {
  if (!state.haptics || !navigator.vibrate) return;
  try {
    navigator.vibrate(Array.isArray(pattern) ? pattern : [pattern]);
  } catch {
    // Vibration is best-effort only.
  }
}

function toast(message, duration = 2800) {
  const node = $("toast");
  if (!node) return;
  node.textContent = message;
  node.classList.add("show");
  vibrate([8, 16, 8]);
  timerRegistry.clearTimeout(timers.toast);
  timers.toast = timerRegistry.setTimeout(() => node.classList.remove("show"), duration);
}

function notify(title, body) {
  const message = body || title;
  if (state.reminders && "Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "", badge: "" });
    } catch {
      // Fallback to toast on notification failure
    }
  }
  toast(message, 4200);
}

function storageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    if (e.name === "QuotaExceededError") {
      toast("Storage full — export & clear old data");
    }
    return false;
  }
}

function storageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage can be blocked in private or locked-down browser modes.
  }
}

function storageKeys() {
  try {
    return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(Boolean);
  } catch {
    return [];
  }
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayLabel() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date());
}

function formatClock(seconds) {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function formatSigned(value) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}`;
}

function setButtonState(button, isOn) {
  if (!button) return;
  button.textContent = isOn ? "On" : "Off";
  button.classList.toggle("active", isOn);
  button.setAttribute("aria-pressed", String(isOn));
}

// === APPLY DISPLAY MODE WITH SCIENCE FILTERS ===
function applyDisplayMode(modeName) {
  const mode = MODES[modeName];
  if (!mode) return;

  // Base background
  document.documentElement.style.setProperty("--mode-bg", mode.bg);

  // Build filter string deterministically — no stacking leaks
  const filters = [];

  if (mode.colorTemp && mode.colorTemp > 0) {
    const kelvin = mode.colorTemp;
    const warmFactor = Math.max(0, Math.min(1, (6500 - kelvin) / 4300));
    filters.push(`sepia(${warmFactor * 0.18})`);
    filters.push(`saturate(${mode.saturation || 1})`);
    if (mode.glareReduction) filters.push("brightness(0.96)");
  }

  document.body.style.filter = filters.join(" ") || "none";

  // Blue-light blocking simulation
  document.body.classList.toggle("blue-blocked", !!mode.blueBlock);

  // Green emphasis for cortisol mode
  document.body.classList.toggle("green-emphasis", !!mode.greenEmphasis);

  // Contrast adjustment
  if (mode.contrastRatio) {
    const contrastLevel = mode.contrastRatio >= 7 ? "high" : mode.contrastRatio <= 4 ? "low" : "medium";
    document.documentElement.setAttribute("data-contrast", contrastLevel);
  } else {
    document.documentElement.removeAttribute("data-contrast");
  }

  // Tint overlay
  updateTintOverlay(mode);

  // Update UI
  const modeNameEl = $("mode-name");
  const modeDescEl = $("mode-desc");
  const modeBestEl = $("mode-best");
  const modeBehaviorEl = $("mode-behavior");
  const modeBasisEl = $("mode-basis");

  if (modeNameEl) modeNameEl.textContent = modeName;
  if (modeDescEl) modeDescEl.textContent = mode.desc;
  if (modeBestEl) modeBestEl.textContent = mode.best;
  if (modeBehaviorEl) modeBehaviorEl.textContent = mode.behavior;
  if (modeBasisEl) modeBasisEl.textContent = mode.basis;

  // Personalized mode: load user profile
  if (mode.requiresProfile) {
    applyPersonalizedComfort();
  }

  vibrate(8);
}

// === PERSONALIZED COMFORT ENGINE ===
function applyPersonalizedComfort() {
  const profile = state.eyeProfile || EYE_PROFILE.load();
  state.eyeProfile = profile;

  let tint = MODES["Personalized Comfort"].fl41Base;

  // FL-41 for migraine/light sensitivity
  if (profile.migraineHistory || profile.lightSensitivity === "high" || profile.lightSensitivity === "extreme") {
    tint = profile.preferredTint || MODES["Personalized Comfort"].fl41Base;
  }

  // Adjust for refractive error
  const avgRX = Math.abs((profile.rxLeft + profile.rxRight) / 2);
  if (avgRX > 4) {
    tint = tint.replace(/0\.\d+$/, "0.18");
    document.documentElement.setAttribute("data-contrast", "low");
  }

  // Glare tolerance
  if (profile.glareTolerance === "low") {
    const existing = document.body.style.filter || "";
    document.body.style.filter = `${existing} contrast(0.92)`.trim();
  }

  const overlay = $("tint-overlay");
  if (overlay) {
    overlay.style.background = tint;
    overlay.style.opacity = String(MODES["Personalized Comfort"].tintOpacity);
    overlay.setAttribute("data-fl41", tint.includes("160, 190") ? "true" : "false");
  }
}

function updateRx() {
  const lRx = $("l-rx");
  const rRx = $("r-rx");
  if (!lRx || !rRx) return;

  const left = Number.parseFloat(lRx.value) || 0;
  const right = Number.parseFloat(rRx.value) || 0;

  const lVal = $("l-val");
  const rVal = $("r-val");
  if (lVal) lVal.textContent = formatSigned(left);
  if (rVal) rVal.textContent = formatSigned(right);

  const average = (left + right) / 2;
  const profile = RX_PROFILES.find((item) => average <= item.limit) || RX_PROFILES[RX_PROFILES.length - 1];

  const badge = $("rx-badge");
  const advice = $("rx-advice");
  if (badge) {
    badge.textContent = profile.name;
    badge.style.color = profile.color;
    badge.style.borderColor = profile.color;
    badge.style.background = profile.bg;
  }
  if (advice) advice.textContent = profile.advice;
  vibrate(4);
}

function updateTintOverlay(mode = null) {
  const currentMode = mode || MODES[state.mode];
  if (!currentMode) return;

  const overlay = $("tint-overlay");
  if (!overlay) return;

  const isAbsolute = currentMode.absolute;
  const tint = currentMode.tint || state.savedTint || (state.fl41 ? "rgba(255, 160, 190, 0.13)" : "");

  const absNote = $("abs-note");
  if (absNote) absNote.style.display = isAbsolute ? "block" : "none";

  if (isAbsolute || !tint) {
    overlay.style.opacity = "0";
    return;
  }
  overlay.style.background = tint;
  overlay.style.opacity = String(currentMode.tint ? currentMode.tintOpacity || 1 : 1);
  overlay.setAttribute("data-fl41", tint.includes("160, 190") ? "true" : "false");
}

function setMode(mode) {
  const next = MODES[mode] ? mode : "Reading";
  state.mode = next;
  state.previousMode = next;

  // Reset filters before applying new mode
  document.body.style.filter = "";
  document.body.classList.remove("blue-blocked", "green-emphasis");
  document.documentElement.removeAttribute("data-contrast");

  applyDisplayMode(next);
  $$(".mode-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === next);
  });
  vibrate(8);
}

function saveTint() {
  if (!state.testTint) {
    toast("Choose a tint first");
    return;
  }
  state.savedTint = state.testTint;
  if (!storageSet(STORAGE.tint, state.savedTint)) {
    toast("Storage blocked");
    return;
  }
  updateTintOverlay();
  toast("Visual signature saved");
}

function testTint(tint, button) {
  state.testTint = tint;
  const readingBox = $("reading-box");
  if (readingBox) readingBox.style.background = tint;
  $$(".tint-btn").forEach((item) => item.classList.toggle("active", item === button));
  vibrate(4);
}

function toggleFlag(flag, button) {
  state[flag] = !state[flag];
  setButtonState(button, state[flag]);

  if (flag === "screenPulse") {
    document.body.classList.toggle("screen-pulse", state.screenPulse);
  }

  if (flag === "fl41") {
    updateTintOverlay();
  }

  if (flag === "haptics" && state.haptics) {
    vibrate(18);
  } else {
    vibrate(8);
  }
}

function startRedBath() {
  state.previousMode = state.mode === "Red bath" ? state.previousMode : state.mode;
  setMode("Red bath");
  const button = $("red-bath-toggle");
  if (button) {
    button.textContent = "Stop";
    button.classList.add("active");
  }
  timerRegistry.clearTimeout(timers.redBath);
  timers.redBath = timerRegistry.setTimeout(stopRedBath, 15 * 60 * 1000);
  toast("Red rest mode started");
}

function stopRedBath() {
  timerRegistry.clearTimeout(timers.redBath);
  const button = $("red-bath-toggle");
  if (button) {
    button.textContent = "Start";
    button.classList.remove("active");
  }
  setMode(state.previousMode || "Reading");
  toast("Red rest mode stopped");
}

function toggleRedBath() {
  if (state.mode === "Red bath") stopRedBath();
  else startRedBath();
}

function toggleBlink() {
  const button = $("blink-toggle");
  if (!button) return;
  const isOn = button.textContent === "Off";
  button.textContent = isOn ? "On" : "Off";
  button.classList.toggle("active", isOn);
  button.setAttribute("aria-pressed", String(isOn));
  timerRegistry.clearInterval(timers.blink);
  if (isOn) {
    timers.blink = timerRegistry.setInterval(() => toast("Blink slowly three times"), 4 * 60 * 1000);
    toast("Blink reminders on");
  } else {
    toast("Blink reminders off");
  }
}

function initTwentyTimer() {
  let remaining = 20 * 60;
  let expected = Date.now() + 1000;

  const render = () => {
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    const display = $("timer-display");
    if (display) display.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  render();
  timerRegistry.clearInterval(timers.twenty);
  timers.twenty = timerRegistry.setInterval(() => {
    if (Date.now() < expected) return;
    expected += 1000;
    remaining -= 1;
    if (remaining <= 0) {
      toast("Look 20 feet away for 20 seconds", 5200);
      remaining = 20 * 60;
    }
    render();
  }, 250);
}

function defaultDaily(date = localDateKey()) {
  return {
    date,
    tasks: [],
    focusMinutes: 0,
    water: 0,
    breaks: 0,
    note: "",
    focusTarget: "",
    closedAt: "",
  };
}

function dailyStorageKey(date = localDateKey()) {
  return `${STORAGE.dailyPrefix}${date}`;
}

function loadDaily() {
  const date = localDateKey();
  const raw = storageGet(dailyStorageKey(date));
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }
  state.daily = {
    ...defaultDaily(date),
    ...(data || {}),
    tasks: Array.isArray(data?.tasks) ? data.tasks : [],
  };
  const dailyDate = $("daily-date");
  const quickNote = $("quick-note");
  const focusIntent = $("focus-intent");
  if (dailyDate) dailyDate.textContent = todayLabel();
  if (quickNote) quickNote.value = state.daily.note || "";
  if (focusIntent) focusIntent.value = state.daily.focusTarget || "";
  renderDaily();
}

function saveDaily() {
  if (!state.daily) return;
  storageSet(dailyStorageKey(state.daily.date), JSON.stringify(state.daily));
}

function ensureDaily() {
  if (!state.daily || state.daily.date !== localDateKey()) {
    loadDaily();
  }
}

function renderDaily() {
  ensureDaily();
  renderTasks();
  const tasks = state.daily.tasks;
  const done = tasks.filter((task) => task.done).length;
  const total = tasks.length;

  const dailyFocusMin = $("daily-focus-min");
  const dailyTaskStat = $("daily-task-stat");
  const dailyWaterStat = $("daily-water-stat");
  const dailyBreakStat = $("daily-break-stat");
  const dailyScore = $("daily-score");
  const dailyMeterFill = $("daily-meter-fill");

  if (dailyFocusMin) dailyFocusMin.textContent = `${state.daily.focusMinutes}m`;
  if (dailyTaskStat) dailyTaskStat.textContent = `${done}/${total}`;
  if (dailyWaterStat) dailyWaterStat.textContent = String(state.daily.water);
  if (dailyBreakStat) dailyBreakStat.textContent = String(state.daily.breaks);

  const taskScore = total ? done / total : 0;
  const focusScore = Math.min(state.daily.focusMinutes / 120, 1);
  const waterScore = Math.min(state.daily.water / 8, 1);
  const breakScore = Math.min(state.daily.breaks / 4, 1);
  const score = Math.round(((taskScore + focusScore + waterScore + breakScore) / 4) * 100);

  if (dailyScore) dailyScore.textContent = `${score}%`;
  if (dailyMeterFill) dailyMeterFill.style.width = `${score}%`;
  updateFocusUi();
}

function renderTasks() {
  const list = $("task-list");
  if (!list) return;
  list.replaceChildren();
  const fragment = document.createDocumentFragment();

  state.daily.tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.done ? " done" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.done);
    checkbox.setAttribute("aria-label", `Mark ${task.text} complete`);
    checkbox.addEventListener("change", () => toggleTask(task.id, checkbox.checked));

    const label = document.createElement("span");
    label.textContent = task.text;

    const remove = document.createElement("button");
    remove.className = "task-delete";
    remove.type = "button";
    remove.textContent = "x";
    remove.setAttribute("aria-label", `Delete ${task.text}`);
    remove.addEventListener("click", () => deleteTask(task.id));

    item.append(checkbox, label, remove);
    fragment.append(item);
  });

  list.append(fragment);
  const taskEmpty = $("task-empty");
  if (taskEmpty) taskEmpty.classList.toggle("visible", state.daily.tasks.length === 0);
}

function firstOpenTask() {
  return state.daily?.tasks.find((task) => !task.done)?.text || "";
}

function addTask(text) {
  ensureDaily();
  const cleanText = text.trim().replace(/\s+/g, " ");
  if (!cleanText) return;
  state.daily.tasks.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text: cleanText,
    done: false,
    createdAt: new Date().toISOString(),
  });
  saveDaily();
  renderDaily();
  toast("Task added");
}

function toggleTask(id, done) {
  ensureDaily();
  const task = state.daily.tasks.find((item) => item.id === id);
  if (!task) return;
  task.done = done;
  task.doneAt = done ? new Date().toISOString() : "";
  saveDaily();
  renderDaily();
  vibrate(done ? [12, 24, 12] : 8);
}

function deleteTask(id) {
  ensureDaily();
  state.daily.tasks = state.daily.tasks.filter((task) => task.id !== id);
  saveDaily();
  renderDaily();
  toast("Task removed");
}

function addWater() {
  ensureDaily();
  state.daily.water = Math.min(24, state.daily.water + 1);
  saveDaily();
  renderDaily();
  toast("Water logged");
}

function logBreak() {
  ensureDaily();
  state.daily.breaks += 1;
  saveDaily();
  renderDaily();
  setMode("Reading");
  toast("Break logged");
}

function closeDay() {
  ensureDaily();
  state.daily.closedAt = new Date().toISOString();
  saveDaily();
  const done = state.daily.tasks.filter((task) => task.done).length;
  const total = state.daily.tasks.length;
  toast(`Closed: ${state.daily.focusMinutes}m focus, ${done}/${total} tasks`, 4200);
}

function saveQuickNote() {
  ensureDaily();
  const quickNote = $("quick-note");
  if (quickNote) state.daily.note = quickNote.value;
  timerRegistry.clearTimeout(timers.noteSave);
  timers.noteSave = timerRegistry.setTimeout(saveDaily, 220);
}

function selectedBreakMinutes() {
  if (state.focus.selectedMinutes >= 90) return 15;
  if (state.focus.selectedMinutes >= 50) return 10;
  return 5;
}

function setFocusMinutes(minutes) {
  if (state.focus.running) {
    toast("Pause timer before changing length");
    return;
  }
  state.focus.selectedMinutes = Number(minutes);
  state.focus.phase = "focus";
  state.focus.duration = state.focus.selectedMinutes * 60;
  state.focus.remaining = state.focus.duration;
  $$(".segment-btn").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.focusMin) === state.focus.selectedMinutes);
  });
  updateFocusUi();
}

function focusIntent() {
  const focusIntentEl = $("focus-intent");
  return (focusIntentEl?.value.trim()) || state.daily?.focusTarget || firstOpenTask();
}

function saveFocusIntent() {
  ensureDaily();
  const focusIntentEl = $("focus-intent");
  if (focusIntentEl) state.daily.focusTarget = focusIntentEl.value.trim();
  saveDaily();
  updateFocusUi();
}

function updateFocusUi() {
  const focus = state.focus;
  const elapsed = focus.duration - focus.remaining;
  const progress = focus.duration ? Math.min(360, Math.max(0, (elapsed / focus.duration) * 360)) : 0;

  const focusRing = $("focus-ring");
  const focusTime = $("focus-time");
  const focusRingLabel = $("focus-ring-label");
  const focusPhase = $("focus-phase");
  const focusIntentLabel = $("focus-intent-label");
  const focusStart = $("focus-start");

  if (focusRing) focusRing.style.setProperty("--progress", `${progress}deg`);
  if (focusTime) focusTime.textContent = formatClock(focus.remaining);
  if (focusRingLabel) focusRingLabel.textContent = focus.phase === "focus" ? "Focus" : "Break";
  if (focusPhase) {
    focusPhase.textContent = focus.running
      ? focus.phase === "focus" ? "Focusing" : "Break"
      : focus.phase === "focus" ? "Ready" : "Break Ready";
  }
  if (focusIntentLabel) focusIntentLabel.textContent = focusIntent() || "No target selected";
  if (focusStart) focusStart.textContent = focus.running ? "Pause" : focus.phase === "break" ? "Start Break" : "Start";
}

async function requestWakeLock() {
  if (!navigator.wakeLock || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch {
    wakeLock = null;
  }
}

async function releaseWakeLock() {
  if (!wakeLock) return;
  try {
    await wakeLock.release();
  } catch {
    // Wake lock release is best-effort.
  }
  wakeLock = null;
}

function startOrPauseFocus() {
  if (state.focus.running) {
    pauseFocus();
    return;
  }
  startFocus();
}

function startFocus() {
  ensureDaily();
  state.focus.running = true;
  state.focus.expected = Date.now() + 1000;
  if (state.focus.phase === "focus") setMode("Focus");
  else setMode("Reading");
  requestWakeLock();
  timerRegistry.clearInterval(timers.focusTick);
  timers.focusTick = timerRegistry.setInterval(focusTick, 250);
  updateFocusUi();
  toast(state.focus.phase === "focus" ? "Focus started" : "Break started");
}

function pauseFocus() {
  state.focus.running = false;
  timerRegistry.clearInterval(timers.focusTick);
  releaseWakeLock();
  updateFocusUi();
  toast("Timer paused");
}

function resetFocus() {
  state.focus.running = false;
  timerRegistry.clearInterval(timers.focusTick);
  releaseWakeLock();
  state.focus.phase = "focus";
  state.focus.duration = state.focus.selectedMinutes * 60;
  state.focus.remaining = state.focus.duration;
  updateFocusUi();
  toast("Timer reset");
}

function focusTick() {
  if (!state.focus.running) return;
  while (Date.now() >= state.focus.expected && state.focus.remaining > 0) {
    state.focus.expected += 1000;
    state.focus.remaining -= 1;
  }
  if (state.focus.remaining <= 0) {
    completeFocusPhase();
    return;
  }
  updateFocusUi();
}

function completeFocusPhase() {
  timerRegistry.clearInterval(timers.focusTick);
  releaseWakeLock();
  state.focus.running = false;

  if (state.focus.phase === "focus") {
    ensureDaily();
    state.daily.focusMinutes += state.focus.selectedMinutes;
    saveDaily();
    notify("Focus complete", `${state.focus.selectedMinutes} minutes logged. Take a ${selectedBreakMinutes()} minute break.`);
    state.focus.phase = "break";
    state.focus.duration = selectedBreakMinutes() * 60;
    state.focus.remaining = state.focus.duration;
    setMode("Reading");
  } else {
    ensureDaily();
    state.daily.breaks += 1;
    saveDaily();
    notify("Break complete", "Ready for the next block.");
    state.focus.phase = "focus";
    state.focus.duration = state.focus.selectedMinutes * 60;
    state.focus.remaining = state.focus.duration;
  }

  renderDaily();
}

async function toggleReminders() {
  if (state.reminders) {
    state.reminders = false;
    storageSet(STORAGE.reminders, "0");
    updateReminderUi();
    toast("Reminders off");
    return;
  }
  if (!("Notification" in window)) {
    toast("Notifications unsupported");
    return;
  }
  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    toast("Notifications blocked");
    return;
  }
  state.reminders = true;
  storageSet(STORAGE.reminders, "1");
  updateReminderUi();
  toast("Reminders on");
}

function updateReminderUi() {
  const button = $("reminder-toggle");
  if (!button) return;
  button.classList.toggle("active", state.reminders);
  button.setAttribute("aria-pressed", String(state.reminders));
  button.textContent = state.reminders ? "Alerts On" : "Reminders";
}

const bio = {
  stream: null,
  video: null,
  canvas: null,
  ctx: null,
  raf: 0,
  samples: [],

  async toggle() {
    if (this.stream) {
      this.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast("Camera API unsupported");
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user", frameRate: { ideal: 30 } },
        audio: false,
      });
      this.video = document.createElement("video");
      this.video.muted = true;
      this.video.playsInline = true;
      this.video.srcObject = this.stream;
      await this.video.play();
      this.canvas = document.createElement("canvas");
      this.canvas.width = 96;
      this.canvas.height = 72;
      this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
      const cameraToggle = $("camera-toggle");
      if (cameraToggle) {
        cameraToggle.textContent = "Stop camera signal";
        cameraToggle.classList.add("active");
      }
      toast("Camera signal active");
      this.loop();
    } catch {
      this.stream = null;
      toast("Camera denied or unavailable");
    }
  },

  stop() {
    timerRegistry.cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
    }
    this.stream = null;
    this.video = null;
    this.samples = [];
    const cameraToggle = $("camera-toggle");
    const signalFill = $("signal-fill");
    const signalText = $("signal-text");
    if (cameraToggle) {
      cameraToggle.textContent = "Enable camera signal";
      cameraToggle.classList.remove("active");
    }
    if (signalFill) signalFill.style.width = "0%";
    if (signalText) signalText.textContent = "--%";
    toast("Camera signal stopped");
  },

  loop() {
    if (!this.stream || !this.video || !this.ctx) return;
    this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
    const frame = this.ctx.getImageData(24, 18, 48, 36).data;
    let green = 0;
    const pixels = frame.length / 4;
    for (let index = 1; index < frame.length; index += 4) {
      green += frame[index];
    }
    green /= pixels;
    this.samples.push(green);
    if (this.samples.length > 90) this.samples.shift();

    if (this.samples.length >= 24) {
      const mean = this.samples.reduce((sum, value) => sum + value, 0) / this.samples.length;
      const variance = this.samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / this.samples.length;
      const range = Math.max(...this.samples) - Math.min(...this.samples);
      const quality = Math.max(0, Math.min(100, Math.round(Math.sqrt(variance) * 16 + range * 2)));
      const signalFill = $("signal-fill");
      const signalText = $("signal-text");
      if (signalFill) signalFill.style.width = `${quality}%`;
      if (signalText) signalText.textContent = `${quality}%`;
      if (state.breathing) updateOrbGlow(quality);
    }
    this.raf = timerRegistry.requestAnimationFrame(() => this.loop());
  },
};

function syncCircadian() {
  const hour = new Date().getHours();
  let phase = "night";
  if (hour >= 5 && hour < 9) phase = "dawn";
  else if (hour >= 9 && hour < 17) phase = "peak";
  else if (hour >= 17 && hour < 20) phase = "dusk";

  ["dawn", "peak", "dusk", "night"].forEach((name) => {
    const el = $(`phase-${name}`);
    if (el) el.classList.toggle("active", name === phase);
  });

  const modeByPhase = {
    dawn: "Reading",
    peak: "Focus",
    dusk: "Sleep prep",
    night: "MA void",
  };
  setMode(modeByPhase[phase]);
  toast(`Synced to ${phase} phase`);
}

const audio = {
  ctx: null,
  nodes: null,
  analyser: null,
  data: null,
  raf: 0,

  async toggle() {
    if (state.audioOn) {
      this.stop();
      return;
    }
    await this.start();
  },

  async start() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      toast("Web Audio unsupported");
      return;
    }
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") await this.ctx.resume();

    const ctx = this.ctx;
    const master = ctx.createGain();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    master.gain.value = 0;
    master.connect(analyser);
    analyser.connect(ctx.destination);

    const carrier = 180;
    const left = ctx.createOscillator();
    const right = ctx.createOscillator();
    left.type = "sine";
    right.type = "sine";
    left.frequency.value = carrier;
    right.frequency.value = carrier + state.wave;

    const leftPan = createPanNode(ctx, -1);
    const rightPan = createPanNode(ctx, 1);

    const toneGain = ctx.createGain();
    toneGain.gain.value = 0.11;
    left.connect(leftPan).connect(toneGain);
    right.connect(rightPan).connect(toneGain);
    toneGain.connect(master);

    const iso = ctx.createOscillator();
    const isoAmount = ctx.createGain();
    const isoGate = ctx.createGain();
    const isoLfo = ctx.createOscillator();
    const isoDepth = ctx.createGain();
    const isoOffset = createConstantSource(ctx, 0.5);
    iso.type = "sine";
    iso.frequency.value = 220;
    isoAmount.gain.value = 0.055;
    isoGate.gain.value = 0;
    isoLfo.type = "sine";
    isoLfo.frequency.value = state.wave;
    isoDepth.gain.value = 0.5;
    isoLfo.connect(isoDepth).connect(isoGate.gain);
    isoOffset.connect(isoGate.gain);
    iso.connect(isoAmount).connect(isoGate).connect(master);

    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx);
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    noise.connect(noiseFilter).connect(noiseGain).connect(master);

    const nodes = { master, left, right, toneGain, iso, isoAmount, isoGate, isoLfo, isoDepth, isoOffset, noise, noiseFilter, noiseGain };
    this.nodes = nodes;
    this.analyser = analyser;
    this.data = new Uint8Array(analyser.fftSize);

    applyEnvironment(nodes);
    [left, right, iso, isoLfo, isoOffset, noise].forEach((node) => node.start());
    setMasterVolume(nodes, state.volume, 0.9);

    state.audioOn = true;
    const audioToggle = $("audio-toggle");
    const audioStatus = $("audio-status");
    const audioModeDisplay = $("audio-mode-display");
    if (audioToggle) {
      audioToggle.textContent = "Disable acoustic shield";
      audioToggle.classList.add("active");
    }
    if (audioStatus) audioStatus.textContent = "Playing";
    if (audioModeDisplay) audioModeDisplay.textContent = "On";
    toast("Audio started");
    this.draw();
  },

  stop() {
    if (!this.nodes || !this.ctx) return;
    const ctx = this.ctx;
    const nodes = this.nodes;
    timerRegistry.cancelAnimationFrame(this.raf);
    this.raf = 0;
    nodes.master.gain.cancelScheduledValues(ctx.currentTime);
    nodes.master.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
    timerRegistry.setTimeout(() => {
      ["left", "right", "iso", "isoLfo", "isoOffset", "noise"].forEach((key) => {
        try {
          nodes[key].stop();
        } catch {
          // Already stopped.
        }
      });
      Object.values(nodes).forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // Not every node is connected by the time cleanup runs.
        }
      });
    }, 650);

    this.nodes = null;
    this.analyser = null;
    state.audioOn = false;
    const audioToggle = $("audio-toggle");
    const audioStatus = $("audio-status");
    const audioModeDisplay = $("audio-mode-display");
    if (audioToggle) {
      audioToggle.textContent = "Enable acoustic shield";
      audioToggle.classList.remove("active");
    }
    if (audioStatus) audioStatus.textContent = "Ready";
    if (audioModeDisplay) audioModeDisplay.textContent = "Off";
    clearWaveform();
    toast("Audio stopped");
  },

  setWave(value) {
    state.wave = Number(value);
    const freqDisplay = $("freq-display");
    if (freqDisplay) freqDisplay.textContent = `${state.wave} Hz`;
    $$(".wave-btn").forEach((button) => button.classList.toggle("active", Number(button.dataset.wave) === state.wave));
    if (this.nodes && this.ctx) {
      const now = this.ctx.currentTime;
      this.nodes.right.frequency.setTargetAtTime(180 + state.wave, now, 0.08);
      this.nodes.isoLfo.frequency.setTargetAtTime(state.wave, now, 0.08);
    }
    vibrate(6);
  },

  setEnv(env) {
    state.env = env;
    $$(".env-btn").forEach((button) => button.classList.toggle("active", button.dataset.env === env));
    if (this.nodes) applyEnvironment(this.nodes);
    vibrate(6);
  },

  setVolume(value) {
    state.volume = Number(value) / 100;
    const volumeValue = $("volume-value");
    if (volumeValue) volumeValue.textContent = `${value}%`;
    if (this.nodes) setMasterVolume(this.nodes, state.volume, 0.04);
  },

  draw() {
    if (!state.audioOn || !this.analyser) return;
    const canvas = $("waveform-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    setupCanvas(canvas, ctx);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    this.analyser.getByteTimeDomainData(this.data);
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#e5a97a";
    ctx.beginPath();
    const slice = width / this.data.length;
    for (let i = 0; i < this.data.length; i += 1) {
      const y = (this.data[i] / 255) * height;
      const x = i * slice;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    this.raf = timerRegistry.requestAnimationFrame(() => this.draw());
  },
};

function makeNoiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let index = 0; index < data.length; index += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.022 * white) / 1.022;
    data[index] = last * 3.2;
  }
  return buffer;
}

function createPanNode(ctx, value) {
  if (ctx.createStereoPanner) {
    const node = ctx.createStereoPanner();
    node.pan.value = value;
    return node;
  }
  return ctx.createGain();
}

function createConstantSource(ctx, value) {
  if (ctx.createConstantSource) {
    const source = ctx.createConstantSource();
    source.offset.value = value;
    return source;
  }

  const source = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  buffer.getChannelData(0)[0] = value;
  source.buffer = buffer;
  source.loop = true;
  return source;
}

function applyEnvironment(nodes) {
  if (!audio.ctx || !nodes) return;
  const settings = {
    ocean: { type: "lowpass", freq: 520, gain: 0.14 },
    rain: { type: "bandpass", freq: 1300, gain: 0.12 },
    forest: { type: "lowpass", freq: 900, gain: 0.09 },
    space: { type: "lowpass", freq: 230, gain: 0.055 },
  }[state.env] || { type: "lowpass", freq: 520, gain: 0.14 };

  nodes.noiseFilter.type = settings.type;
  nodes.noiseFilter.frequency.setTargetAtTime(settings.freq, audio.ctx.currentTime, 0.08);
  nodes.noiseGain.gain.setTargetAtTime(settings.gain, audio.ctx.currentTime, 0.08);
}

function setMasterVolume(nodes, volume, rampSeconds) {
  if (!audio.ctx || !nodes?.master) return;
  const safeVolume = Math.min(Math.max(volume, 0), 0.82);
  const target = safeVolume * 0.42;
  nodes.master.gain.cancelScheduledValues(audio.ctx.currentTime);
  nodes.master.gain.setTargetAtTime(target, audio.ctx.currentTime, rampSeconds / 4);
}

function clearWaveform() {
  const canvas = $("waveform-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  setupCanvas(canvas, ctx);
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
}

function setupCanvas(canvas, ctx) {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function setBreatheMode(mode) {
  state.breatheMode = BREATHE[mode] ? mode : "box";
  const details = BREATHE[state.breatheMode];
  const breatheModeLabel = $("breathe-mode-label");
  const breatheDesc = $("breathe-desc");
  if (breatheModeLabel) breatheModeLabel.textContent = details.label;
  if (breatheDesc) breatheDesc.textContent = details.desc;
  $$(".breathe-mode-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.breathe === state.breatheMode);
  });
  cycleBenefits();
  if (state.breathing) startBreathing(true);
}

function startBreathing(restart = false) {
  timerRegistry.clearInterval(timers.breatheTick);
  timerRegistry.clearInterval(timers.sessionTick);
  if (state.breathing && !restart) {
    stopBreathing();
    return;
  }

  state.breathing = true;
  state.breathePhase = 0;
  if (!restart) {
    state.breatheSeconds = 0;
    state.breatheBreaths = 0;
  }
  runBreathPhase();
  updateSessionProgress();

  let phaseExpected = Date.now() + 1000;
  let sessionExpected = Date.now() + 1000;

  timers.breatheTick = timerRegistry.setInterval(() => {
    if (Date.now() < phaseExpected) return;
    phaseExpected += 1000;
    state.breatheCount -= 1;
    if (state.breatheCount <= 0) {
      const phases = BREATHE[state.breatheMode].phases;
      state.breathePhase = (state.breathePhase + 1) % phases.length;
      if (state.breathePhase === 0) state.breatheBreaths += 1;
      runBreathPhase();
    } else {
      const orb = $("orb");
      if (orb) orb.textContent = String(state.breatheCount);
    }
  }, 120);

  timers.sessionTick = timerRegistry.setInterval(() => {
    if (Date.now() < sessionExpected) return;
    sessionExpected += 1000;
    state.breatheSeconds += 1;
    updateSessionProgress();
  }, 120);

  vibrate([15, 25, 15]);
}

function runBreathPhase() {
  const phases = BREATHE[state.breatheMode].phases;
  const phase = phases[state.breathePhase];
  state.breatheCount = phase.seconds;

  const orb = $("orb");
  const breathePhrase = $("breathe-phrase");
  if (orb) {
    orb.className = `orb ${phase.className}`.trim();
    orb.style.transitionDuration = `${phase.seconds}s`;
    orb.textContent = String(state.breatheCount);
  }
  if (breathePhrase) breathePhrase.textContent = phase.name;
  $$("#breathe-dots span").forEach((dot, index) => dot.classList.toggle("active", index === state.breathePhase));
}

function stopBreathing() {
  state.breathing = false;
  timerRegistry.clearInterval(timers.breatheTick);
  timerRegistry.clearInterval(timers.sessionTick);
  const orb = $("orb");
  const breathePhrase = $("breathe-phrase");
  if (orb) {
    orb.className = "orb";
    orb.style.transitionDuration = "900ms";
    orb.textContent = "4";
  }
  if (breathePhrase) breathePhrase.textContent = "Ready";
  $$("#breathe-dots span").forEach((dot, index) => dot.classList.toggle("active", index === 0));
  vibrate(20);
}

function cycleBenefits() {
  timerRegistry.clearInterval(timers.benefit);
  let index = 0;
  const node = $("benefit-text");
  const details = BREATHE[state.breatheMode];
  if (!node || !details) return;

  const run = () => {
    node.style.opacity = "0";
    timerRegistry.setTimeout(() => {
      node.textContent = details.benefits[index];
      node.style.opacity = "1";
      index = (index + 1) % details.benefits.length;
    }, 220);
  };
  run();
  timers.benefit = timerRegistry.setInterval(run, 6500);
}

function updateSessionProgress() {
  const today = new Date().toDateString();
  const completeToday = storageGet(STORAGE.streakDate) === today;
  const circumference = 377;

  const sessionStat = $("session-stat");
  const orbProgress = $("orb-progress");

  if (completeToday) {
    if (sessionStat) sessionStat.textContent = "Streak complete today";
    if (orbProgress) orbProgress.style.strokeDashoffset = "0";
    return;
  }

  if (sessionStat) sessionStat.textContent = `Session: ${state.breatheSeconds}s / target: 120s`;
  const progress = Math.min(1, state.breatheSeconds / 120);
  if (orbProgress) orbProgress.style.strokeDashoffset = String(circumference - circumference * progress);
  if (progress >= 1) completeStreak();
}

function completeStreak() {
  const today = new Date().toDateString();
  if (storageGet(STORAGE.streakDate) === today) return;
  state.streak += 1;
  storageSet(STORAGE.streak, String(state.streak));
  storageSet(STORAGE.streakDate, today);
  const streakCount = $("streak-count");
  if (streakCount) streakCount.textContent = `${state.streak} days aligned`;
  const orb = $("orb");
  if (orb) {
    orb.classList.add("celebration");
    timerRegistry.setTimeout(() => orb.classList.remove("celebration"), 1800);
  }
  toast("Streak extended", 4200);
  vibrate([40, 70, 40, 70, 120]);
}

function updateOrbGlow(quality) {
  const color = quality > 68 ? "rgba(52, 211, 153, 0.36)" : "rgba(229, 169, 122, 0.30)";
  const orb = $("orb");
  if (orb) {
    orb.style.boxShadow = `inset -8px -8px 16px rgba(0, 0, 0, 0.30), inset 7px 7px 16px rgba(255, 255, 255, 0.44), 0 18px 44px ${color}`;
  }
}

const cog = {
  canvas: null,
  ctx: null,
  state: null,
  results: [],
  waitTimer: 0,

  init() {
    this.canvas = $("cog-canvas");
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");
    this.canvas.addEventListener("click", (event) => this.handleClick(event));
    this.drawIdle("Pick a calibration test");
  },

  start(type) {
    if (!this.canvas || !this.ctx) return;
    timerRegistry.clearTimeout(this.waitTimer);
    setupCanvas(this.canvas, this.ctx);
    if (type === "rt") {
      this.state = { type, status: "waiting" };
      const cogStatus = $("cog-status");
      if (cogStatus) cogStatus.textContent = "Reaction";
      this.drawIdle("Wait for green");
      this.waitTimer = timerRegistry.setTimeout(() => this.readyReaction(), 900 + Math.random() * 2400);
    } else {
      this.state = { type, trial: 0, correct: 0, current: null, startedAt: 0 };
      const cogStatus = $("cog-status");
      if (cogStatus) cogStatus.textContent = "Stroop";
      this.nextStroop();
    }
    vibrate(8);
  },

  readyReaction() {
    if (!this.state || this.state.type !== "rt" || !this.ctx) return;
    this.state.status = "ready";
    this.state.startedAt = performance.now();
    this.ctx.fillStyle = "#34d399";
    this.ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    this.drawCentered("TAP", "#07110d", 24);
  },

  handleClick(event) {
    if (!this.state) return;
    if (this.state.type === "rt") this.handleReactionClick();
    else this.handleStroopClick(event);
  },

  handleReactionClick() {
    if (!this.ctx) return;
    if (this.state.status === "waiting") {
      timerRegistry.clearTimeout(this.waitTimer);
      this.drawIdle("Too early");
      this.waitTimer = timerRegistry.setTimeout(() => this.start("rt"), 850);
      return;
    }
    if (this.state.status !== "ready") return;
    const ms = Math.round(performance.now() - this.state.startedAt);
    this.results.push({ task: "reaction", value: ms, unit: "ms", time: new Date().toISOString() });
    this.drawIdle(`${ms} ms`);
    const cogStatus = $("cog-status");
    if (cogStatus) cogStatus.textContent = `${ms} ms`;
    this.waitTimer = timerRegistry.setTimeout(() => this.start("rt"), 1100);
  },

  nextStroop() {
    const colors = [
      { name: "RED", color: "#ff6b6b" },
      { name: "BLUE", color: "#7aa2ff" },
      { name: "GREEN", color: "#34d399" },
      { name: "YELLOW", color: "#ffd166" },
    ];
    if (this.state.trial >= 5) {
      this.finishStroop();
      return;
    }
    const colorIndex = Math.floor(Math.random() * colors.length);
    const wordIndex = Math.floor(Math.random() * colors.length);
    this.state.current = { colors, colorIndex, wordIndex };
    this.state.startedAt = performance.now();
    this.drawStroop();
  },

  drawStroop() {
    if (!this.ctx || !this.canvas) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const { colors, colorIndex, wordIndex } = this.state.current;
    this.ctx.fillStyle = "#0b0c0e";
    this.ctx.fillRect(0, 0, width, height);
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.font = "800 25px system-ui";
    this.ctx.fillStyle = colors[colorIndex].color;
    this.ctx.fillText(colors[wordIndex].name, width / 2, 34);

    const tileY = 68;
    const tileH = height - tileY - 8;
    colors.forEach((item, index) => {
      const tileW = width / colors.length;
      const x = index * tileW + 4;
      this.ctx.fillStyle = item.color;
      roundRect(this.ctx, x, tileY, tileW - 8, tileH, 8);
      this.ctx.fill();
      this.ctx.fillStyle = "#101114";
      this.ctx.font = "800 10px system-ui";
      this.ctx.fillText(item.name, x + tileW / 2 - 4, tileY + tileH / 2);
    });
  },

  handleStroopClick(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const tile = Math.floor(x / (rect.width / 4));
    const correct = tile === this.state.current.colorIndex;
    if (correct) this.state.correct += 1;
    this.results.push({
      task: "stroop",
      trial: this.state.trial + 1,
      correct,
      responseMs: Math.round(performance.now() - this.state.startedAt),
      time: new Date().toISOString(),
    });
    this.state.trial += 1;
    this.nextStroop();
  },

  finishStroop() {
    const score = this.state.correct;
    this.results.push({ task: "stroop-summary", value: score, unit: "of 5", time: new Date().toISOString() });
    this.drawIdle(`Score: ${score}/5`);
    const cogStatus = $("cog-status");
    if (cogStatus) cogStatus.textContent = `Score ${score}/5`;
    this.state = null;
  },

  drawIdle(text) {
    if (!this.canvas || !this.ctx) return;
    setupCanvas(this.canvas, this.ctx);
    this.ctx.fillStyle = "#0b0c0e";
    this.ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    this.drawCentered(text, "#e5a97a", 16);
  },

  drawCentered(text, color, size) {
    if (!this.ctx || !this.canvas) return;
    this.ctx.fillStyle = color;
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.font = `800 ${size}px system-ui`;
    this.ctx.fillText(text, this.canvas.clientWidth / 2, this.canvas.clientHeight / 2);
  },
};

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function buildExportData() {
  return {
    exportedAt: new Date().toISOString(),
    streak: state.streak,
    mode: state.mode,
    audio: { wave: state.wave, env: state.env, volume: state.volume },
    visualSignature: state.savedTint,
    daily: state.daily,
    cognitiveResults: cog.results,
    eyeProfile: state.eyeProfile,
  };
}

async function exportData(format) {
  const data = buildExportData();
  const date = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const rows = ["task,value,unit,time"];
    cog.results.forEach((item) => {
      rows.push([
        item.task,
        item.value ?? item.responseMs ?? item.correct ?? "",
        item.unit ?? "",
        item.time ?? "",
      ].map(csvCell).join(","));
    });
    downloadBlob(new Blob([rows.join("\n")], { type: "text/csv" }), `IRIS_export_${date}.csv`);
    toast("CSV exported");
    return;
  }

  const json = JSON.stringify(data, null, 2);
  if (state.encryptExport) {
    const encrypted = await encryptText(json);
    if (!encrypted) return;
    downloadBlob(new Blob([JSON.stringify(encrypted, null, 2)], { type: "application/json" }), `IRIS_export_${date}.encrypted.json`);
    toast("Encrypted JSON exported");
    return;
  }

  downloadBlob(new Blob([json], { type: "application/json" }), `IRIS_export_${date}.json`);
  toast("JSON exported");
}

function csvCell(value) {
  const text = String(value).replaceAll('"', '""');
  return `"${text}"`;
}

function downloadBlob(blob, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  timerRegistry.setTimeout(() => URL.revokeObjectURL(link.href), 300);
}

async function encryptText(text) {
  if (!window.crypto?.subtle) {
    toast("Web Crypto unavailable");
    return null;
  }
  const passphrase = window.prompt("Passphrase for encrypted export:");
  if (!passphrase) {
    toast("Export cancelled");
    return null;
  }
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const baseKey = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(text));
  return {
    app: "IRIS",
    version: 1,
    algorithm: "AES-GCM",
    kdf: "PBKDF2-SHA256",
    iterations: 150000,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
  };
}

function toBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function clearLocalData() {
  storageRemove(STORAGE.streak);
  storageRemove(STORAGE.streakDate);
  storageRemove(STORAGE.tint);
  storageRemove(STORAGE.reminders);
  storageRemove(STORAGE.eyeProfile);
  storageKeys().forEach((key) => {
    if (key.startsWith(STORAGE.dailyPrefix)) storageRemove(key);
  });
  state.streak = 0;
  state.savedTint = "";
  state.testTint = "";
  state.reminders = false;
  state.eyeProfile = null;
  cog.results = [];
  const streakCount = $("streak-count");
  if (streakCount) streakCount.textContent = "0 days aligned";
  const readingBox = $("reading-box");
  if (readingBox) readingBox.style.background = "rgba(255, 255, 255, 0.92)";
  loadDaily();
  updateReminderUi();
  updateTintOverlay();
  updateSessionProgress();
  toast("Local data cleared");
}

function resetSession() {
  if (state.audioOn) audio.stop();
  if (state.breathing) stopBreathing();
  if (state.focus.running) pauseFocus();
  if (bio.stream) bio.stop();
  timerRegistry.clearInterval(timers.blink);
  const blinkToggle = $("blink-toggle");
  if (blinkToggle) {
    blinkToggle.textContent = "Off";
    blinkToggle.classList.remove("active");
    blinkToggle.setAttribute("aria-pressed", "false");
  }
  if (state.mode === "Red bath") stopRedBath();
  timerRegistry.clearAll();
  toast("Active session reset");
}

const voice = {
  recognition: null,

  toggle() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const button = $("voice-toggle");
    if (!SpeechRecognition) {
      toast("Voice API unsupported");
      return;
    }
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
      state.voiceOn = false;
      setButtonState(button, false);
      toast("Voice commands off");
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = false;
    this.recognition.lang = "en-US";
    this.recognition.onresult = (event) => {
      const transcript = event.results[event.resultIndex][0].transcript.toLowerCase();
      if (transcript.includes("focus") || transcript.includes("work")) setMode("Focus");
      else if (transcript.includes("sleep") || transcript.includes("rest")) setMode("Sleep prep");
      else if (transcript.includes("breathe") || transcript.includes("relax")) {
        goView("audio");
        startBreathing();
      } else if (transcript.includes("stop") || transcript.includes("pause")) {
        if (state.audioOn) audio.stop();
        if (state.breathing) stopBreathing();
      }
    };
    this.recognition.onerror = () => toast("Voice recognition paused");
    this.recognition.onend = () => {
      if (state.voiceOn && this.recognition) {
        try {
          this.recognition.start();
        } catch {
          // Some browsers require a fresh user gesture before restarting.
        }
      }
    };
    this.recognition.start();
    state.voiceOn = true;
    setButtonState(button, true);
    toast("Voice commands on");
  },
};

function goView(view) {
  $$(".view").forEach((panel) => panel.classList.toggle("active", panel.dataset.viewPanel === view));
  $$(".nav-btn").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  const views = $("views");
  if (views) views.scrollTo({ top: 0, behavior: "smooth" });
}

function initGlow() {
  $$(".card, .preview-panel").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });
}

function loadStorage() {
  state.streak = Number.parseInt(storageGet(STORAGE.streak) || "0", 10) || 0;
  state.savedTint = storageGet(STORAGE.tint) || "";
  state.reminders = storageGet(STORAGE.reminders) === "1";
  state.eyeProfile = EYE_PROFILE.load();
  const streakCount = $("streak-count");
  if (streakCount) streakCount.textContent = `${state.streak} days aligned`;
  updateReminderUi();
}

// === EYE PROFILE MODAL ===
function openEyeProfileModal() {
  // Prevent duplicate modals
  if ($("eye-profile-modal")) return;

  const modal = document.createElement("dialog");
  modal.id = "eye-profile-modal";
  modal.className = "modal";
  modal.innerHTML = `
    <form method="dialog" class="modal-content">
      <h3>Personalize Eye Comfort</h3>
      <p class="note">Settings stay on-device. Adjust for your vision needs.</p>

      <label>Left Eye Prescription (Diopters)
        <input type="range" id="ep-left" min="-12" max="6" step="0.5" value="0">
        <output id="ep-left-val">0.0</output>
      </label>

      <label>Right Eye Prescription
        <input type="range" id="ep-right" min="-12" max="6" step="0.5" value="0">
        <output id="ep-right-val">0.0</output>
      </label>

      <label>Light Sensitivity
        <select id="ep-sensitivity">
          <option value="low">Low</option>
          <option value="moderate" selected>Moderate</option>
          <option value="high">High</option>
          <option value="extreme">Extreme (migraine/photophobia)</option>
        </select>
      </label>

      <label>
        <input type="checkbox" id="ep-migraine"> History of migraines or light-triggered headaches
      </label>

      <label>Preferred Comfort Tint
        <select id="ep-tint">
          <option value="">Auto (based on needs)</option>
          <option value="rgba(255, 160, 190, 0.13)">FL-41 Rose (migraine support)</option>
          <option value="rgba(240, 182, 127, 0.12)">Amber (evening comfort)</option>
          <option value="rgba(102, 204, 153, 0.08)">Soft Green (calm focus)</option>
        </select>
      </label>

      <div class="modal-actions">
        <button type="submit" class="btn primary">Save Profile</button>
        <button type="button" class="btn" data-close-modal>Cancel</button>
      </div>
    </form>
  `;

  // Live preview of RX values
  const leftInput = modal.querySelector("#ep-left");
  const rightInput = modal.querySelector("#ep-right");
  const leftVal = modal.querySelector("#ep-left-val");
  const rightVal = modal.querySelector("#ep-right-val");

  if (leftInput && leftVal) {
    leftInput.oninput = (e) => leftVal.textContent = formatSigned(Number(e.target.value));
  }
  if (rightInput && rightVal) {
    rightInput.oninput = (e) => rightVal.textContent = formatSigned(Number(e.target.value));
  }

  // Load current profile values
  const profile = state.eyeProfile || EYE_PROFILE.load();
  if (leftInput) leftInput.value = profile.rxLeft;
  if (rightInput) rightInput.value = profile.rxRight;
  const sensitivity = modal.querySelector("#ep-sensitivity");
  if (sensitivity) sensitivity.value = profile.lightSensitivity;
  const migraine = modal.querySelector("#ep-migraine");
  if (migraine) migraine.checked = profile.migraineHistory;
  const tint = modal.querySelector("#ep-tint");
  if (tint) tint.value = profile.preferredTint;
  if (leftVal) leftVal.textContent = formatSigned(profile.rxLeft);
  if (rightVal) rightVal.textContent = formatSigned(profile.rxRight);

  // Save handler
  const form = modal.querySelector("form");
  form.onsubmit = (e) => {
    e.preventDefault();
    const newProfile = {
      rxLeft: Number(modal.querySelector("#ep-left")?.value ?? 0),
      rxRight: Number(modal.querySelector("#ep-right")?.value ?? 0),
      lightSensitivity: modal.querySelector("#ep-sensitivity")?.value ?? "moderate",
      migraineHistory: modal.querySelector("#ep-migraine")?.checked ?? false,
      preferredTint: modal.querySelector("#ep-tint")?.value ?? ""
    };
    EYE_PROFILE.save(newProfile);
    state.eyeProfile = newProfile;
    if (state.mode === "Personalized Comfort") {
      applyPersonalizedComfort();
    }
    modal.close();
    toast("Eye profile saved");
  };

  // Cancel handler
  const cancelBtn = modal.querySelector("[data-close-modal]");
  if (cancelBtn) {
    cancelBtn.onclick = () => modal.close();
  }

  document.body.appendChild(modal);
  modal.showModal();

  // Cleanup on close
  modal.addEventListener("close", () => {
    if (modal.parentNode) modal.parentNode.removeChild(modal);
  });
}

function bindEvents() {
  const taskForm = $("task-form");
  if (taskForm) {
    taskForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const taskInput = $("task-input");
      if (taskInput) {
        addTask(taskInput.value);
        taskInput.value = "";
      }
    });
  }

  const focusIntentEl = $("focus-intent");
  if (focusIntentEl) focusIntentEl.addEventListener("input", saveFocusIntent);

  const focusStart = $("focus-start");
  if (focusStart) focusStart.addEventListener("click", startOrPauseFocus);

  const focusReset = $("focus-reset");
  if (focusReset) focusReset.addEventListener("click", resetFocus);

  const reminderToggle = $("reminder-toggle");
  if (reminderToggle) reminderToggle.addEventListener("click", () => toggleReminders());

  $$(".segment-btn").forEach((button) => button.addEventListener("click", () => setFocusMinutes(button.dataset.focusMin)));

  const waterAdd = $("water-add");
  if (waterAdd) waterAdd.addEventListener("click", addWater);

  const breakLog = $("break-log");
  if (breakLog) breakLog.addEventListener("click", logBreak);

  const dailyClose = $("daily-close");
  if (dailyClose) dailyClose.addEventListener("click", closeDay);

  const quickNote = $("quick-note");
  if (quickNote) quickNote.addEventListener("input", saveQuickNote);

  const lRx = $("l-rx");
  const rRx = $("r-rx");
  if (lRx) lRx.addEventListener("input", updateRx);
  if (rRx) rRx.addEventListener("input", updateRx);

  $$(".mode-btn, .sos-btn").forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));
  $$(".nav-btn").forEach((button) => button.addEventListener("click", () => goView(button.dataset.view)));
  $$(".toggle-btn").forEach((button) => button.addEventListener("click", () => toggleFlag(button.dataset.toggle, button)));

  const redBathToggle = $("red-bath-toggle");
  if (redBathToggle) redBathToggle.addEventListener("click", toggleRedBath);

  const blinkToggle = $("blink-toggle");
  if (blinkToggle) blinkToggle.addEventListener("click", toggleBlink);

  const cameraToggle = $("camera-toggle");
  if (cameraToggle) cameraToggle.addEventListener("click", () => bio.toggle());

  const circadianSync = $("circadian-sync");
  if (circadianSync) circadianSync.addEventListener("click", syncCircadian);

  const audioToggle = $("audio-toggle");
  if (audioToggle) audioToggle.addEventListener("click", () => audio.toggle());

  const volumeSlider = $("volume-slider");
  if (volumeSlider) volumeSlider.addEventListener("input", (event) => audio.setVolume(event.target.value));

  $$(".wave-btn").forEach((button) => button.addEventListener("click", () => audio.setWave(button.dataset.wave)));
  $$(".env-btn").forEach((button) => button.addEventListener("click", () => audio.setEnv(button.dataset.env)));

  const orb = $("orb");
  if (orb) orb.addEventListener("click", () => startBreathing());

  const floatBreathe = $("float-breathe");
  if (floatBreathe) {
    floatBreathe.addEventListener("click", () => {
      goView("audio");
      startBreathing();
    });
  }

  $$(".breathe-mode-btn").forEach((button) => button.addEventListener("click", () => setBreatheMode(button.dataset.breathe)));
  $$(".tint-btn").forEach((button) => button.addEventListener("click", () => testTint(button.dataset.tint, button)));

  const saveTintBtn = $("save-tint");
  if (saveTintBtn) saveTintBtn.addEventListener("click", saveTint);

  $$("[data-cog]").forEach((button) => button.addEventListener("click", () => cog.start(button.dataset.cog)));
  $$(".export-btn[data-export]").forEach((button) => {
    button.addEventListener("click", () => exportData(button.dataset.export));
  });

  const clearCache = $("clear-cache");
  if (clearCache) clearCache.addEventListener("click", clearLocalData);

  const resetSessionBtn = $("reset-session");
  if (resetSessionBtn) resetSessionBtn.addEventListener("click", resetSession);

  const voiceToggle = $("voice-toggle");
  if (voiceToggle) voiceToggle.addEventListener("click", () => voice.toggle());

  const eyeProfileBtn = $("eye-profile-btn");
  if (eyeProfileBtn) eyeProfileBtn.addEventListener("click", openEyeProfileModal);

  document.addEventListener("keydown", (event) => {
    const command = event.metaKey || event.ctrlKey;
    const activeTag = document.activeElement?.tagName || "";
    if (event.key === " " && !["INPUT", "TEXTAREA", "BUTTON"].includes(activeTag)) {
      event.preventDefault();
      goView("audio");
      startBreathing();
    }
    if (event.key === "Escape" && state.audioOn) audio.stop();
    if (command && event.key.toLowerCase() === "e") {
      event.preventDefault();
      exportData("json");
    }
    if (command && event.key === ",") {
      event.preventDefault();
      goView("settings");
    }
  });

  // Debounced resize handler
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      clearWaveform();
      if (cog.canvas) cog.drawIdle(cog.state ? "Resize detected" : "Pick a calibration test");
    }, 150);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.focus.running) requestWakeLock();
  });

  window.addEventListener("beforeunload", () => timerRegistry.clearAll());
}

function init() {
  loadStorage();
  bindEvents();
  loadDaily();
  initGlow();
  cog.init();
  updateRx();
  setMode("Reading");
  setBreatheMode("box");
  setFocusMinutes(25);
  initTwentyTimer();
  updateSessionProgress();
  clearWaveform();
  console.info("IRIS v2.1 initialized — Zero-crash, science-backed eye comfort modes active");
}

window.addEventListener("DOMContentLoaded", init);
window.IRIS = { state, setMode, audio, bio, cog, exportData, EYE_PROFILE, applyPersonalizedComfort };

const defaultSettings = {
  enabled: true,

  messagePreview: true,
  messagesInChat: true,
  openChatName: true,

  textInput: false,
  mediaPreview: true,
  profilePictures: false,
  groupNames: false,

  previewBlurStrength: 8,
  chatBlurStrength: 8,

  animationSpeed: 80,
};

let currentSettings = { ...defaultSettings };

// =========================================
// Helpers
// =========================================

function shouldSkip(el) {
  return (
    el.closest('[data-testid="emoji-picker"]') ||
    el.closest('[data-testid="reaction-picker"]') ||
    el.closest('[role="menu"]') ||
    el.closest('[aria-label*="emoji"]')
  );
}

function removeClasses(el, preservePreview = false) {
  if (!preservePreview) {
    el.classList.remove("wps-preview-blur");
  }

  el.classList.remove("wps-chat-blur");

  // only remove hover if no blur classes remain
  if (!el.classList.contains("wps-preview-blur") && !el.classList.contains("wps-chat-blur")) {
    el.classList.remove("wps-hover");
  }
}

function applyClass(el, className) {
  if (className === "wps-preview-blur") {
    removeClasses(el, true);
  } else {
    removeClasses(el);
  }

  el.classList.add(className);
  el.classList.add("wps-hover");
}

function processSelector(selector, enabled, className) {
  document.querySelectorAll(selector).forEach((el) => {
    if (shouldSkip(el)) return;

    if (className === "wps-preview-blur") {
      removeClasses(el, true);
    } else {
      removeClasses(el);
    }

    if (enabled) {
      applyClass(el, className);
    }
  });
}

function clearAll() {
  document.querySelectorAll(".wps-preview-blur, .wps-chat-blur, .wps-hover").forEach((el) => {
    removeClasses(el);
  });
}

// =========================================
// Apply settings
// =========================================

function applySettings() {
  const s = currentSettings;

  document.documentElement.style.setProperty("--wps-preview-blur", `${s.previewBlurStrength}px`);

  document.documentElement.style.setProperty("--wps-chat-blur", `${s.chatBlurStrength}px`);

  document.documentElement.style.setProperty("--wps-speed", `${s.animationSpeed}ms`);

  clearAll();

  if (!s.enabled) return;

  // =========================================
  // MESSAGE PREVIEW
  // =========================================

  processSelector(
    `
    [data-testid="cell-frame-secondary"] span,
    [data-testid="cell-frame-secondary"] div span,
    [data-testid="last-msg-status"] + span
  `,
    s.messagePreview,
    "wps-preview-blur",
  );

  // =========================================
  // CHAT MESSAGE
  // =========================================

  processSelector(
    `
    .selectable-text span,
    .copyable-text span,
    [data-testid="msg-container"] span.selectable-text-copy
  `,
    s.messagesInChat,
    "wps-chat-blur",
  );

  // =========================================
  // OPEN CHAT NAME
  // =========================================

  processSelector(
    `
    header span[title],
    [data-testid="conversation-info-header-chat-title"]
  `,
    s.openChatName,
    "wps-preview-blur",
  );

  // =========================================
  // GROUP / USER NAMES
  // =========================================

  processSelector(
    `
    [data-testid="cell-frame-title"] span
  `,
    s.groupNames,
    "wps-preview-blur",
  );

  // =========================================
  // PROFILE PICTURES ONLY
  // =========================================

  processSelector(
    `
    img._ao3e:not(.emoji),
    [data-testid="chat-list-item-avatar"],
    [data-testid="chat-list-item-avatar"] img,
    [data-testid="chat-list-item-avatar"] [role="img"],
    [data-testid="cell-frame-avatar"],
    [data-testid="cell-frame-avatar"] img,
    [data-testid="cell-frame-avatar"] [role="img"],
    header img,
    header [role="img"],
    img[alt*="profile"],
    img[alt*="Profile"],
    img[data-testid="avatar"],
    [data-testid="chat-list-item"] img,
    [data-testid="chat-list-item"] [role="img"]
  `,
    s.profilePictures,
    "wps-preview-blur",
  );

  // =========================================
  // MEDIA ONLY (exclude avatars/profile)
  // =========================================

  document.querySelectorAll(`img, video, [role="img"]`).forEach((el) => {
    if (shouldSkip(el)) return;

    const isProfile =
      (el.classList.contains("_ao3e") && !el.classList.contains("emoji")) ||
      el.closest("._ao3e:not(.emoji)") ||
      el.closest('[data-testid="chat-list-item-avatar"]') ||
      el.closest('[data-testid="cell-frame-avatar"]') ||
      el.closest('[data-testid="chat-list-item"]') ||
      el.closest("header") ||
      el.matches('img[data-testid="avatar"]') ||
      el.getAttribute("aria-label")?.toLowerCase().includes("profile") ||
      el.alt?.toLowerCase().includes("profile");

    // only remove media blur class
    el.classList.remove("wps-chat-blur");

    if (s.mediaPreview && !isProfile) {
      el.classList.add("wps-chat-blur");
      el.classList.add("wps-hover");
    } else {
      // remove hover only if no other blur exists
      if (!el.classList.contains("wps-preview-blur")) {
        el.classList.remove("wps-hover");
      }
    }
  });

  // =========================================
  // TEXT INPUT
  // =========================================

  processSelector(
    `
    [contenteditable="true"]
  `,
    s.textInput,
    "wps-chat-blur",
  );
}

// =========================================
// Settings
// =========================================

function loadSettings() {
  chrome.storage.sync.get(defaultSettings, (settings) => {
    currentSettings = settings;

    requestAnimationFrame(() => {
      applySettings();
    });
  });
}

chrome.storage.onChanged.addListener(() => {
  loadSettings();
});

// =========================================
// Much lighter observer
// =========================================

let rafId = null;
let lastRun = 0;

const observer = new MutationObserver((mutations) => {
  const now = Date.now();

  const hasRelevant = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0);

  if (!hasRelevant) return;

  // throttle heavy whatsapp rerenders
  if (now - lastRun < 120) return;

  lastRun = now;

  if (rafId) cancelAnimationFrame(rafId);

  rafId = requestAnimationFrame(() => {
    applySettings();
  });
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});

loadSettings();

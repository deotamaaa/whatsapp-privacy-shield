const settingsKeys = [
  "enabled",
  "messagePreview",
  "messagesInChat",
  "openChatName",
  "mediaPreview",
  "textInput",
  "profilePictures",
  "groupNames",
];

const defaults = {
  enabled: true,

  messagePreview: true,
  messagesInChat: true,
  openChatName: true,

  mediaPreview: true,
  textInput: false,

  profilePictures: false,
  groupNames: false,

  previewBlurStrength: 8,
  chatBlurStrength: 8,

  animationSpeed: 80,
};

chrome.storage.sync.get(defaults, (settings) => {
  settingsKeys.forEach((key) => {
    const el = document.getElementById(key);

    el.checked = settings[key];

    el.addEventListener("change", () => {
      chrome.storage.sync.set({
        [key]: el.checked,
      });
    });
  });

  function setupSlider(id, valueId, key, suffix = "px") {
    const slider = document.getElementById(id);
    const value = document.getElementById(valueId);

    slider.value = settings[key];
    value.innerText = `${settings[key]}${suffix}`;

    slider.addEventListener("input", () => {
      value.innerText = `${slider.value}${suffix}`;

      chrome.storage.sync.set({
        [key]: Number(slider.value),
      });
    });
  }

  setupSlider("previewBlurStrength", "previewBlurValue", "previewBlurStrength");

  setupSlider("chatBlurStrength", "chatBlurValue", "chatBlurStrength");

  setupSlider("animationSpeed", "animationValue", "animationSpeed", "ms");
});

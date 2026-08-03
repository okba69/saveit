const APP_URL = "https://saveit-okba46.vercel.app/";

const titleNode = document.getElementById("title");
const urlNode = document.getElementById("url");
const sourceNode = document.getElementById("source");
const saveButton = document.getElementById("save");
const messageNode = document.getElementById("message");
const openAppButton = document.getElementById("open-app");

let currentTab = null;

function hostFromUrl(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "Onglet courant"; }
}

function isCapturableUrl(url) {
  try { return ["http:", "https:"].includes(new URL(url).protocol); } catch { return false; }
}

function showMessage(text) {
  messageNode.textContent = text;
  messageNode.classList.add("show");
}

function showFailure(text) {
  messageNode.textContent = text;
  messageNode.classList.add("show", "error");
}

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  currentTab = tabs[0];
  if (!currentTab || !isCapturableUrl(currentTab.url)) {
    titleNode.textContent = "Cette page ne peut pas être capturée.";
    saveButton.disabled = true;
    return;
  }
  titleNode.textContent = currentTab.title || currentTab.url;
  urlNode.textContent = currentTab.url;
  sourceNode.textContent = hostFromUrl(currentTab.url);

  chrome.runtime.sendMessage({
    type: "capture-link",
    url: currentTab.url,
    title: currentTab.title || currentTab.url,
  }, (result) => {
    if (chrome.runtime.lastError || !result?.ok) {
      showFailure("Le lien n’a pas pu être enregistré. Vérifiez que SaveIt est lancé.");
      saveButton.textContent = "Enregistrement impossible";
      saveButton.disabled = true;
      return;
    }

    showMessage("✓ Lien enregistré automatiquement dans votre inbox.");
    saveButton.textContent = "✓ Enregistré dans l’inbox";
    saveButton.disabled = true;
    openAppButton.hidden = false;
  });
});

openAppButton.addEventListener("click", () => {
  chrome.tabs.create({ url: APP_URL, active: true });
});

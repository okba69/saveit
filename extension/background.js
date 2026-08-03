const APP_URL = "https://saveit-okba46.vercel.app/";
const CLOSE_DELAY_MS = 900;
const MAX_WAIT_MS = 8000;

function isCapturableUrl(url) {
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

function captureUrl(tab) {
  const params = new URLSearchParams({
    capture: tab.url,
    title: tab.title || tab.url,
    source: "extension",
  });
  return `${APP_URL}?${params.toString()}`;
}

async function closeAfterCapture(tabId) {
  await new Promise((resolve) => setTimeout(resolve, CLOSE_DELAY_MS));
  try {
    await chrome.tabs.remove(tabId);
  } catch {
    // The tab may already have been closed by the user.
  }
}

async function captureLink(url, title) {
  if (!isCapturableUrl(url)) return Promise.resolve({ ok: false, reason: "unsupported" });

  const captureTab = await chrome.tabs.create({
    url: captureUrl({ url, title }),
    active: false,
  });

  if (!captureTab.id) return { ok: false, reason: "tab" };

  const captureTabId = captureTab.id;
  return new Promise((resolve) => {
    let finished = false;
    let timeoutId;

    const onUpdated = (updatedTabId, changeInfo) => {
      if (updatedTabId === captureTabId && changeInfo.status === "complete") void finish(true);
    };

    const finish = async (ok) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeoutId);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      await closeAfterCapture(captureTabId);
      resolve({ ok, reason: ok ? undefined : "timeout" });
    };

    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.get(captureTabId)
      .then((tab) => {
        if (tab.status === "complete") void finish(true);
      })
      .catch(() => void finish(false));
    timeoutId = setTimeout(() => void finish(false), MAX_WAIT_MS);
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "capture-link") return undefined;

  captureLink(message.url, message.title)
    .then(sendResponse)
    .catch(() => sendResponse({ ok: false, reason: "error" }));
  return true;
});

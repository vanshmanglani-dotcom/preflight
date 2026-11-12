const HOST = "https://preflight-two-tawny.vercel.app";
const app = document.getElementById("app");
const badge = document.getElementById("badge");
const META = /(^|\.)(facebook\.com|instagram\.com)$/;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const state = (text, spin = true, extra = "") => {
  app.innerHTML = `<div class="state">${spin ? '<div class="spinner"></div>' : ""}<p>${text}</p>${extra}</div>`;
};
const openTab = (path) => chrome.tabs.create({ url: HOST + path });

/**
 * Runs inside the page. Picks the ad most visible on screen and returns its media,
 * Library ID and cover. Nothing is collected unless the user clicked the extension.
 */
function findAdOnPage() {
  const vw = innerWidth, vh = innerHeight;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    return w * h;
  };
  const isMeta = (u) => /^https:\/\/[^/]*(fbcdn\.net|cdninstagram\.com)\//.test(u || "");
  const cands = [];
  document.querySelectorAll("video").forEach((v) => {
    const src = v.currentSrc || v.src || "";
    const area = visible(v);
    if (area < 20000) return;
    if (isMeta(src)) cands.push({ el: v, kind: "video", url: src, cover: v.poster || "", area });
    else if (isMeta(v.poster)) cands.push({ el: v, kind: "image", url: v.poster, cover: v.poster, area, coverOnly: true });
  });
  document.querySelectorAll("img").forEach((i) => {
    const area = visible(i);
    if (area < 20000 || i.naturalWidth < 250 || !isMeta(i.currentSrc || i.src)) return;
    cands.push({ el: i, kind: "image", url: i.currentSrc || i.src, cover: i.currentSrc || i.src, area });
  });
  if (!cands.length) return null;
  // Most visible wins; a real video beats an image of the same size
  cands.sort((a, b) => (b.area * (b.kind === "video" && !b.coverOnly ? 1.3 : 1)) - (a.area * (a.kind === "video" && !a.coverOnly ? 1.3 : 1)));
  const best = cands[0];

  let adLibraryId = new URLSearchParams(location.search).get("id");
  let started = "";
  let el = best.el;
  for (let k = 0; k < 16 && el; k++, el = el.parentElement) {
    const t = el.innerText || "";
    const m = t.match(/Library ID:?\s*(\d{6,})/);
    if (m) {
      if (!adLibraryId || !/^\d+$/.test(adLibraryId)) adLibraryId = m[1];
      started = (t.match(/Started running on ([^\n·]+)/) || [])[1] || "";
      break;
    }
  }
  return { mediaUrl: best.url, kind: best.kind, cover: best.cover || (best.kind === "image" ? best.url : ""), coverOnly: !!best.coverOnly, adLibraryId: /^\d{5,25}$/.test(adLibraryId || "") ? adLibraryId : null, started: started.trim() };
}

function renderResult(r, d) {
  const s = r.summary;
  const tone = s.overall >= 65 ? "" : s.overall >= 40 ? "warn" : "bad";
  const ringColor = tone === "" ? "var(--accent)" : tone === "warn" ? "var(--warn)" : "var(--bad)";
  const vtone = s.verdict === "Scale it" || s.verdict === "Worth testing" ? "" : s.verdict === "Needs work" ? "warn" : "bad";
  const bar = (label, v) => `<div class="bar"><span>${label}</span><i><b style="width:${v * 10}%"></b></i><span>${v}</span></div>`;
  app.innerHTML = `
    ${d.cover ? `<img class="thumb" src="${esc(d.cover)}" referrerpolicy="no-referrer" alt="" />` : ""}
    <div class="top">
      <div class="ring" style="--v:${s.overall};--c:${ringColor}">${s.overall}</div>
      <div><span class="verdict ${vtone}">${esc(s.verdict)}</span><p class="one">${esc(s.oneLiner)}</p></div>
    </div>
    <p class="quote">“${esc(s.innerVoice)}”</p>
    <div class="chips">${s.emotions.map((e) => `<span class="chip">${esc(e.emotion)} · ${e.intensity}/10</span>`).join("")}</div>
    <div class="bars">${bar("Hook", s.scores.hook)}${bar("Emotional pull", s.scores.emotionalPull)}${bar("Desire", s.scores.desire)}</div>
    <button id="full">See full feedback →</button>
    ${d.coverOnly ? '<p class="note">This video couldn\'t be read, so its cover image was judged.</p>' : ""}`;
  document.getElementById("full").onclick = () => openTab(r.reportUrl);
  badge.hidden = false;
  badge.textContent = s.stopsScrolling ? "Would stop scrolling" : "Would scroll past";
}

async function poll(id, d) {
  const started = Date.now();
  const lines = ["Watching the ad…", "Noticing how it feels…", "Thinking like a creative director…", "Writing it up…"];
  let i = 0;
  while (Date.now() - started < 4 * 60_000) {
    const res = await fetch(`${HOST}/api/judge/${id}`, { credentials: "include" });
    if (res.status === 401) return needLogin();
    const r = await res.json().catch(() => ({}));
    if (r.status === "ready" && r.summary) return renderResult(r, d);
    if (r.status === "failed") {
      return state(`<span class="err">${esc(r.error || "Couldn't judge this ad.")}</span>`, false, '<button class="ghost" id="retry">Try again</button>'),
        (document.getElementById("retry").onclick = () => location.reload());
    }
    state(lines[Math.min(lines.length - 1, Math.floor(i++ / 4))], true, d.cover ? `<img class="thumb" src="${esc(d.cover)}" referrerpolicy="no-referrer" alt="" />` : "");
    await new Promise((r2) => setTimeout(r2, 3000));
  }
  state("Still working on it. You can close this; the result will be waiting.", false, `<button id="open">Open in Preflight</button>`);
  document.getElementById("open").onclick = () => openTab(`/app/judge/${id}`);
}

function needLogin() {
  state("Log in to Preflight in this Chrome to judge ads.", false, '<button id="login">Log in to Preflight</button>');
  document.getElementById("login").onclick = () => openTab("/login");
}

(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    let host = "";
    try { host = new URL(tab.url).hostname; } catch {}
    if (!META.test(host)) {
      state("Open an ad in Meta's Ad Library, Facebook or Instagram, then click Preflight.", false, '<button class="ghost" id="lib">Open Meta Ad Library</button>');
      document.getElementById("lib").onclick = () => chrome.tabs.create({ url: "https://www.facebook.com/ads/library/" });
      return;
    }
    const [{ result: d }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: findAdOnPage });
    if (!d) return state("Couldn't find an ad on screen. Scroll so the ad is clearly visible and click again.", false);

    state("Sending the ad to Preflight…", true, d.cover ? `<img class="thumb" src="${esc(d.cover)}" referrerpolicy="no-referrer" alt="" />` : "");
    const res = await fetch(`${HOST}/api/judge`, {
      method: "POST", credentials: "include", headers: { "content-type": "application/json" },
      body: JSON.stringify({ mediaUrl: d.mediaUrl, pageUrl: tab.url, adLibraryId: d.adLibraryId }),
    });
    if (res.status === 401) return needLogin();
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.id) return state(`<span class="err">${esc(data.error || "Something went wrong. Try again.")}</span>`, false);
    await poll(data.id, d);
  } catch (e) {
    state(`<span class="err">${esc(e && e.message ? e.message : "Something went wrong.")}</span>`, false);
  }
})();

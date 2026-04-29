const SHEET_URL = "https://opensheet.elk.sh/1CoUyMB9XJZYQbIdzThPvlq73CTQxnWhNrJmuifDPiNA/Sheet1";

let events = {};
let activeEvent = null;

async function fetchData() {
  const res = await fetch(SHEET_URL);
  const data = await res.json();

  const grouped = {};

  data.forEach(row => {
    const key = row.event.toLowerCase();
    if (!grouped[key]) grouped[key] = [];

    grouped[key].push({
      artist: row.artist,
      start: new Date(row.start),
      end: new Date(row.end)
    });
  });

  events = grouped;

  if (!activeEvent) {
    activeEvent = Object.keys(events)[0];
  }

  render();
}

function getStatus(set, now) {
  if (now >= set.start && now <= set.end) return "live";
  if (now > set.end) return "done";
  return "upcoming";
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getRemaining(end, now) {
  const diff = end - now;
  if (diff <= 0) return "00:00";

  const m = Math.floor(diff / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  return String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0");
}

function render() {
  const now = new Date();
  const sets = events[activeEvent] || [];

  let current = null;
  let next = null;

  for (let i = 0; i < sets.length; i++) {
    const status = getStatus(sets[i], now);

    if (status === "live") current = sets[i];
    if (!current && status === "upcoming") next = sets[i];
    if (current && status === "upcoming") {
      next = sets[i];
      break;
    }
  }

  const container = document.getElementById("ascension-terminal");

  container.innerHTML = `
    <div class="terminal">
      <div class="header">TRANSMISSION TERMINAL</div>

      <div class="tabs">
        ${Object.keys(events).map(e => `
          <button onclick="switchEvent('${e}')" class="${e === activeEvent ? 'active' : ''}">
            ${e.toUpperCase()}
          </button>
        `).join("")}
      </div>

      <div class="now">
        <div>NOW PLAYING</div>
        <div class="big">${current ? current.artist : "NO SIGNAL"}</div>
        ${current ? `<div>${getRemaining(current.end, now)} remaining</div>` : ""}
        ${next ? `<div class="next">NEXT: ${next.artist}</div>` : ""}
      </div>

      <div class="timeline">
        ${sets.map(set => {
          const status = getStatus(set, now);

          return `
            <div class="row ${status}">
              <div>${formatTime(set.start)}</div>
              <div>${set.artist}</div>
              <div>
                ${status === "live" ? "◉ ACTIVE" : ""}
                ${status === "done" ? "✓ ASCENDED" : ""}
                ${status === "upcoming" ? "○ PENDING" : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function switchEvent(e) {
  activeEvent = e;
  render();
}

setInterval(() => render(), 1000);
setInterval(fetchData, 30000);

fetchData();
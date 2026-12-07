const grid = document.getElementById("app-grid");
const search = document.getElementById("app-search");
const count = document.getElementById("app-count");
const empty = document.getElementById("empty-state");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function renderApps() {
  const apps = Array.isArray(window.KAVEE_APPS) ? window.KAVEE_APPS : [];
  const term = search.value.trim().toLowerCase();
  const filtered = apps.filter(app =>
    [app.name, app.category, app.description].join(" ").toLowerCase().includes(term)
  );

  count.textContent = `${filtered.length} ${filtered.length === 1 ? "APP" : "APPS"}`;
  empty.hidden = filtered.length !== 0;

  grid.innerHTML = filtered.map(app => {
    const ready = Boolean(app.downloadUrl);
    const button = ready
      ? `<a class="download-button" href="${escapeHTML(app.downloadUrl)}" target="_blank" rel="noopener noreferrer">Download APK <span aria-hidden="true">↓</span></a>`
      : `<span class="download-button disabled" aria-disabled="true">Coming soon</span>`;
    return `
      <article class="app-card">
        <div class="app-top">
          <div class="app-icon" aria-hidden="true">${escapeHTML(app.icon || "A")}</div>
          <div>
            <h3 class="app-title">${escapeHTML(app.name)}</h3>
            <div class="app-category">${escapeHTML(app.category || "Android app")}</div>
          </div>
        </div>
        <p class="app-description">${escapeHTML(app.description)}</p>
        <div class="app-meta">
          <span class="meta-chip">Version: ${escapeHTML(app.version || "—")}</span>
          <span class="meta-chip">${escapeHTML(app.size || "Size varies")}</span>
        </div>
        <div class="card-bottom">
          <span class="release-status">${ready ? "● AVAILABLE" : "● " + escapeHTML(app.status || "COMING SOON")}</span>
          ${button}
        </div>
      </article>`;
  }).join("");
}

search.addEventListener("input", renderApps);
document.getElementById("year").textContent = new Date().getFullYear();
renderApps();

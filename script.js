
"use strict";

/* KAVEE LABS — Optimized App Renderer */

const grid = document.getElementById("app-grid");
const search = document.getElementById("app-search");
const count = document.getElementById("app-count");
const empty = document.getElementById("empty-state");
const year = document.getElementById("year");

/* Check required website elements */
if (grid && search && count && empty) {

  /* Escape HTML safely */
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char]));
  }

  /* Load app data once */
  const apps = Array.isArray(window.KAVEE_APPS)
    ? window.KAVEE_APPS
    : [];

  /* Prepare searchable text once */
  const preparedApps = apps.map(app => ({
    ...app,
    searchText: [
      app.name,
      app.category,
      app.description,
      app.version
    ].join(" ").toLowerCase()
  }));

  let lastHTML = "";
  let lastTerm = null;

  /* Render application cards */
  function renderApps() {
    const term = search.value.trim().toLowerCase();

    if (term === lastTerm) return;
    lastTerm = term;

    const filtered = term
      ? preparedApps.filter(app => app.searchText.includes(term))
      : preparedApps;

    count.textContent =
      `${filtered.length} ${filtered.length === 1 ? "APP" : "APPS"}`;

    empty.hidden = filtered.length !== 0;

    const html = filtered.map(app => {
      const ready = Boolean(app.downloadUrl);

      const button = ready
        ? `<a class="download-button"
             href="${escapeHTML(app.downloadUrl)}"
             target="_blank"
             rel="noopener noreferrer">
             Download APK <span aria-hidden="true">↓</span>
           </a>`
        : `<span class="download-button disabled"
             aria-disabled="true">Coming soon</span>`;

      return `
        <article class="app-card">
          <div class="app-top">
            <div class="app-icon" aria-hidden="true">
              ${escapeHTML(app.icon || "A")}
            </div>

            <div>
              <h3 class="app-title">${escapeHTML(app.name)}</h3>
              <div class="app-category">
                ${escapeHTML(app.category || "Android app")}
              </div>
            </div>
          </div>

          <p class="app-description">
            ${escapeHTML(app.description)}
          </p>

          <div class="app-meta">
            <span class="meta-chip">
              Version: ${escapeHTML(app.version || "—")}
            </span>
            <span class="meta-chip">
              ${escapeHTML(app.size || "Size varies")}
            </span>
          </div>

          <div class="card-bottom">
            <span class="release-status">
              ${ready ? "● AVAILABLE" : "● " + escapeHTML(app.status || "COMING SOON")}
            </span>
            ${button}
          </div>
        </article>
      `;
    }).join("");

    /* Avoid unnecessary DOM replacement */
    if (html !== lastHTML) {
      grid.innerHTML = html;
      lastHTML = html;
    }
  }

  /* Search listener */
  search.addEventListener("input", renderApps);

  /* Initial page setup */
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  renderApps();
}

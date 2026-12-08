
import { db } from "./firebase.js";

import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const grid = document.getElementById("app-grid");
const count = document.getElementById("app-count");
const searchInput = document.getElementById("app-search");
const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyDescription = document.getElementById("empty-description");
const tabs = document.querySelectorAll(".collection-tab");

const year = document.getElementById("year");

let allItems = [];
let currentType = "app";
let isLoading = true;

const categoryNames = {
  app: "Application",
  website: "Website",
  project: "Technology Project"
};

const actionNames = {
  app: "Download APK",
  website: "Visit Website",
  project: "View Project"
};

if (year) {
  year.textContent = new Date().getFullYear();
}

/* Safely create an HTML element */

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined && text !== null) {
    element.textContent = String(text);
  }

  return element;
}

/* Only allow normal web links */

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return "";
  }

  try {
    const url = new URL(value.trim());

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }

    return "";
  } catch {
    return "";
  }
}

/* Choose the correct destination for each category */

function getItemUrl(item) {
  if (item.type === "app") {
    return safeUrl(item.downloadUrl || item.url);
  }

  return safeUrl(item.url);
}

/* Update item count */

function updateCount(amount) {
  const label = amount === 1 ? "CREATION" : "CREATIONS";

  count.textContent =
    `${String(amount).padStart(2, "0")} ${label}`;
}

/* Create a creation card */

function createCard(item) {
  const card = createElement("article", "app-card");

  const top = createElement("div", "app-top");

  const icon = createElement("div", "app-icon");

const iconValue = item.icon || "◇";

const isImageIcon =
  iconValue.startsWith("https://") ||
  iconValue.startsWith("assets/");

if (isImageIcon) {
  const image = document.createElement("img");
  image.src = iconValue;
  image.alt = `${item.name || "App"} icon`;

  image.onerror = () => {
    icon.textContent = "◇";
  };

  icon.append(image);
} else {
  icon.textContent = iconValue;
}

  const heading = createElement("div", "app-heading");

  const title = createElement(
    "h3",
    "app-title",
    item.name || "Untitled creation"
  );

  const category = createElement(
    "div",
    "app-category",
    item.category || categoryNames[item.type] || "Creation"
  );

  heading.append(title, category);
  top.append(icon, heading);

  const description = createElement(
    "p",
    "app-description",
    item.description || "Explore this creation by KAVEE LABS."
  );

  const meta = createElement("div", "app-meta");

  if (item.version) {
    meta.append(
      createElement("span", "meta-chip", `Version ${item.version}`)
    );
  }

  if (item.size) {
    meta.append(
      createElement("span", "meta-chip", item.size)
    );
  }

  const bottom = createElement("div", "card-bottom");

  const statusText = item.status || "Available";
  const normalizedStatus = statusText.toLowerCase();

  let statusClass = "release-status";

  if (
    normalizedStatus.includes("development") ||
    normalizedStatus.includes("coming")
  ) {
    statusClass += " status-development";
  } else if (
    normalizedStatus.includes("unavailable") ||
    normalizedStatus.includes("discontinued")
  ) {
    statusClass += " status-unavailable";
  }

  const status = createElement(
    "span",
    statusClass,
    statusText
  );

  const button = createElement(
    "a",
    "download-button",
    actionNames[item.type] || "Explore"
  );

  const destination = getItemUrl(item);

  if (destination) {
    button.href = destination;
    button.target = "_blank";
    button.rel = "noopener noreferrer";
    button.setAttribute(
      "aria-label",
      `${actionNames[item.type] || "Explore"}: ${item.name || "creation"}`
    );
  } else {
    button.classList.add("disabled");
    button.setAttribute("aria-disabled", "true");
    button.removeAttribute("href");
    button.textContent = "Coming Soon";
  }

  bottom.append(status, button);

  card.append(top, description, meta, bottom);

  return card;
}

/* Render the selected category */

function renderItems() {
  grid.replaceChildren();

  const searchTerm = searchInput.value
    .trim()
    .toLowerCase();

  const filteredItems = allItems.filter((item) => {
    const matchesType = item.type === currentType;

    const searchableText = [
      item.name,
      item.description,
      item.category,
      item.version,
      item.status
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm);

    return matchesType && matchesSearch;
  });

  updateCount(filteredItems.length);

  if (isLoading) {
    emptyState.hidden = true;

    grid.append(
      createElement("div", "loading-state", "Loading creations...")
    );

    return;
  }

  if (filteredItems.length === 0) {
    emptyState.hidden = false;

    if (searchTerm) {
      emptyTitle.textContent = "No matching creations.";
      emptyDescription.textContent =
        "Try another search term to find what you are looking for.";
    } else {
      emptyTitle.textContent = "Nothing here yet.";
      emptyDescription.textContent =
        `New ${currentType === "app" ? "applications" :
          currentType === "website" ? "websites" : "projects"} will appear here when published.`;
    }

    return;
  }

  emptyState.hidden = true;

  filteredItems.forEach((item) => {
    grid.append(createCard(item));
  });
}

/* Category tab controls */

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    currentType = tab.dataset.type;

    tabs.forEach((button) => {
      const isActive = button === tab;

      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    searchInput.value = "";
    renderItems();
  });

  tab.setAttribute(
    "aria-pressed",
    String(tab.dataset.type === currentType)
  );
});

/* Search */

searchInput.addEventListener("input", renderItems);

/* Live Firestore updates */

const catalogRef = collection(db, "catalog");

onSnapshot(
  catalogRef,
  (snapshot) => {
    allItems = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    // Show newer creations first when timestamps are available.
    allItems.sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;

      return dateB - dateA;
    });

    isLoading = false;
    renderItems();
  },
  (error) => {
    console.error("Firestore catalog error:", error);

    isLoading = false;
    updateCount(0);
    emptyState.hidden = true;
    grid.replaceChildren();

    grid.append(
      createElement(
        "div",
        "error-state",
        "Unable to load creations right now. Please try again later."
      )
    );
  }
);


import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const ADMIN_UID = "CIiOb7hMsZT2gChFsQXRGHUrDB42";

const items = document.getElementById("items");
const tabs = document.querySelectorAll(".tabs button");
const logoutBtn = document.getElementById("logoutBtn");

let currentType = "app";

onAuthStateChanged(auth, (user) => {
  if (!user || user.uid !== ADMIN_UID) {
    window.location.replace("admin.html");
    return;
  }

  loadItems();
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.replace("admin.html");
});

tabs.forEach((button) => {
  button.addEventListener("click", () => {
    tabs.forEach((tab) => tab.classList.remove("active"));
    button.classList.add("active");

    currentType = button.dataset.type;
    loadItems();
  });
});

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function createForm() {
  items.innerHTML = `
    <h3>Add New Item</h3>

    <form id="itemForm">
      <input name="name" placeholder="Name" required>
      <input name="version" placeholder="Version">
      <input name="size" placeholder="Size">
      <input name="icon" placeholder="Icon (example: ◉)">
      <input name="url" placeholder="Website URL">
      <input name="downloadUrl" placeholder="Download URL">
      <input name="status" placeholder="Status (Available / Development)">
      <textarea name="description" placeholder="Description" required></textarea>
      <button type="submit">Add Item</button>
    </form>

    <div id="itemList"></div>
  `;

  const form = document.getElementById("itemForm");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const user = auth.currentUser;
    if (!user || user.uid !== ADMIN_UID) return;

    const data = Object.fromEntries(new FormData(form).entries());

    try {
      await addDoc(collection(db, "catalog"), {
        ...data,
        type: currentType,
        createdAt: new Date().toISOString()
      });

      form.reset();
      loadItems();
      alert("Item added successfully!");
    } catch (error) {
      alert("Error: " + error.message);
    }
  });
}

async function loadItems() {
  createForm();

  const list = document.getElementById("itemList");
  list.textContent = "Loading...";

  try {
    const snapshot = await getDocs(collection(db, "catalog"));

    const filtered = snapshot.docs.filter(
      (item) => item.data().type === currentType
    );

    if (filtered.length === 0) {
      list.innerHTML = "<p>No items found.</p>";
      return;
    }

    list.innerHTML = filtered.map((item) => {
      const data = item.data();

      return `
        <div class="item">
          <h3>${escapeHTML(data.icon)} ${escapeHTML(data.name)}</h3>
          <p>${escapeHTML(data.description)}</p>
          <p>Version: ${escapeHTML(data.version)}</p>
          <button data-edit="${item.id}">Edit</button>
          <button data-delete="${item.id}">Delete</button>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        editItem(button.dataset.edit, filtered);
      });
    });

    list.querySelectorAll("[data-delete]").forEach((button) => {
      button.addEventListener("click", () => {
        removeItem(button.dataset.delete);
      });
    });

  } catch (error) {
    list.textContent = "Error loading items: " + error.message;
  }
}

async function editItem(id, documents) {
  const item = documents.find((entry) => entry.id === id);
  if (!item) return;

  const data = item.data();

  const name = prompt("Item name:", data.name || "");
  if (name === null) return;

  const description = prompt(
    "Description:",
    data.description || ""
  );
  if (description === null) return;

  try {
    await updateDoc(doc(db, "catalog", id), {
      name: name.trim(),
      description: description.trim()
    });

    loadItems();
    alert("Item updated!");
  } catch (error) {
    alert("Update error: " + error.message);
  }
}

async function removeItem(id) {
  if (!confirm("Delete this item?")) return;

  try {
    await deleteDoc(doc(db, "catalog", id));
    loadItems();
    alert("Item deleted!");
  } catch (error) {
    alert("Delete error: " + error.message);
  }
}

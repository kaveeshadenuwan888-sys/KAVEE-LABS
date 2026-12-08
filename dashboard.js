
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
const MAX_IMAGE_SIZE = 700 * 1024;

const items = document.getElementById("items");
const tabs = document.querySelectorAll(".tabs button");
const logoutBtn = document.getElementById("logoutBtn");

let currentType = "app";
let currentDocuments = [];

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

function isImageData(value) {
  return typeof value === "string" &&
    value.startsWith("data:image/");
}

function createForm() {
  items.innerHTML = `
    <h3 id="formTitle">Add New Item</h3>

    <form id="itemForm">
      <input name="name" placeholder="Name" required maxlength="100">
      <input name="version" placeholder="Version" maxlength="40">
      <input name="size" placeholder="Size" maxlength="40">

      <label for="icon">Icon (emoji or text)</label>
      <input name="icon" id="icon" placeholder="Example: ◉" maxlength="100">

      <label for="iconFile">Upload Icon Image</label>
      <input
        type="file"
        id="iconFile"
        accept="image/png,image/jpeg,image/webp"
      >

      <div class="preview">
        <img id="iconPreview" alt="Icon preview">
        <span id="previewText">Image preview will appear here</span>
      </div>

      <p class="hint">
        PNG, JPG or WEBP. The image will be resized and compressed
        before saving. Use small square icons where possible.
      </p>

      <input name="url" placeholder="Website URL" maxlength="2000">
      <input name="downloadUrl" placeholder="Download URL" maxlength="2000">
      <input name="status" placeholder="Status (Available / Development)" maxlength="60">

      <textarea
        name="description"
        placeholder="Description"
        required
        maxlength="2000"
      ></textarea>

      <input type="hidden" name="iconData">

      <div class="form-actions">
        <button type="submit" id="saveBtn">Add Item</button>
        <button type="button" id="cancelEditBtn" hidden>Cancel Edit</button>
      </div>
    </form>

    <div id="itemList"></div>
  `;

  const form = document.getElementById("itemForm");
  const fileInput = document.getElementById("iconFile");
  const iconInput = document.getElementById("icon");
  const iconDataInput = form.elements.iconData;
  const preview = document.getElementById("iconPreview");
  const previewText = document.getElementById("previewText");
  const cancelBtn = document.getElementById("cancelEditBtn");

  iconInput.addEventListener("input", () => {
    iconDataInput.value = "";
    preview.removeAttribute("src");
    preview.style.display = "none";
    previewText.textContent = iconInput.value || "Image preview will appear here";
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      alert("Please select a PNG, JPG or WEBP image.");
      fileInput.value = "";
      return;
    }

    try {
      previewText.textContent = "Preparing image...";

      const dataUrl = await compressImage(file);

      if (new Blob([dataUrl]).size > MAX_IMAGE_SIZE) {
        throw new Error("Image is too large after compression. Please choose a smaller image.");
      }

      iconDataInput.value = dataUrl;
      preview.src = dataUrl;
      preview.style.display = "block";
      previewText.textContent = "Image ready to save";
    } catch (error) {
      iconDataInput.value = "";
      fileInput.value = "";
      preview.style.display = "none";
      previewText.textContent = "Image preview will appear here";
      alert(error.message);
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const user = auth.currentUser;
    if (!user || user.uid !== ADMIN_UID) return;

    const saveBtn = document.getElementById("saveBtn");
    saveBtn.disabled = true;

    const formData = new FormData(form);
    const editId = form.dataset.editId;

    const iconValue =
      iconDataInput.value ||
      String(formData.get("icon") || "").trim() ||
      "◇";

    const data = {
      name: String(formData.get("name") || "").trim(),
      version: String(formData.get("version") || "").trim(),
      size: String(formData.get("size") || "").trim(),
      icon: iconValue,
      url: String(formData.get("url") || "").trim(),
      downloadUrl: String(formData.get("downloadUrl") || "").trim(),
      status: String(formData.get("status") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      type: currentType
    };

    try {
      if (editId) {
        await updateDoc(doc(db, "catalog", editId), {
          ...data,
          updatedAt: new Date().toISOString()
        });

        alert("Item updated successfully!");
      } else {
        await addDoc(collection(db, "catalog"), {
          ...data,
          createdAt: new Date().toISOString()
        });

        alert("Item added successfully!");
      }

      loadItems();
    } catch (error) {
      console.error(error);
      alert("Save error: " + error.message);
      saveBtn.disabled = false;
    }
  });

  cancelBtn.addEventListener("click", () => {
    resetForm();
  });
}

async function compressImage(file) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new Image();

    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Unable to read this image."));
      image.src = objectUrl;
    });

    const maxDimension = 256;
    const scale = Math.min(
      maxDimension / image.width,
      maxDimension / image.height,
      1
    );

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/webp", 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function resetForm() {
  const form = document.getElementById("itemForm");
  if (!form) return;

  form.reset();
  delete form.dataset.editId;

  document.getElementById("formTitle").textContent = "Add New Item";
  document.getElementById("saveBtn").textContent = "Add Item";
  document.getElementById("cancelEditBtn").hidden = true;

  const preview = document.getElementById("iconPreview");
  preview.removeAttribute("src");
  preview.style.display = "none";

  document.getElementById("previewText").textContent =
    "Image preview will appear here";
}

async function loadItems() {
  createForm();

  const list = document.getElementById("itemList");
  list.textContent = "Loading...";

  try {
    const snapshot = await getDocs(collection(db, "catalog"));

    currentDocuments = snapshot.docs.filter(
      (item) => item.data().type === currentType
    );

    if (currentDocuments.length === 0) {
      list.innerHTML = "<p>No items found.</p>";
      return;
    }

    list.innerHTML = currentDocuments.map((item) => {
      const data = item.data();

      const iconMarkup = isImageData(data.icon)
        ? `<img class="item-icon" src="${escapeHTML(data.icon)}" alt="Icon">`
        : `<span>${escapeHTML(data.icon || "◇")}</span>`;

      return `
        <div class="item">
          <h3>${iconMarkup}${escapeHTML(data.name || "Untitled")}</h3>
          <p>${escapeHTML(data.description || "")}</p>
          <p>Version: ${escapeHTML(data.version || "-")}</p>
          <p>Size: ${escapeHTML(data.size || "-")}</p>
          <p>Status: ${escapeHTML(data.status || "-")}</p>
          <button class="edit-btn" data-edit="${escapeHTML(item.id)}">Edit</button>
          <button class="delete-btn" data-delete="${escapeHTML(item.id)}">Delete</button>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        editItem(button.dataset.edit);
      });
    });

    list.querySelectorAll("[data-delete]").forEach((button) => {
      button.addEventListener("click", () => {
        removeItem(button.dataset.delete);
      });
    });

  } catch (error) {
    console.error(error);
    list.textContent = "Error loading items: " + error.message;
  }
}

function editItem(id) {
  const item = currentDocuments.find((entry) => entry.id === id);
  if (!item) return;

  const data = item.data();
  const form = document.getElementById("itemForm");

  form.dataset.editId = id;

  form.elements.name.value = data.name || "";
  form.elements.version.value = data.version || "";
  form.elements.size.value = data.size || "";
  form.elements.url.value = data.url || "";
  form.elements.downloadUrl.value = data.downloadUrl || "";
  form.elements.status.value = data.status || "";
  form.elements.description.value = data.description || "";

  const preview = document.getElementById("iconPreview");
  const previewText = document.getElementById("previewText");

  if (isImageData(data.icon)) {
    form.elements.icon.value = "";
    form.elements.iconData.value = data.icon;

    preview.src = data.icon;
    preview.style.display = "block";
    previewText.textContent = "Current icon image";
  } else {
    form.elements.icon.value = data.icon || "";
    form.elements.iconData.value = "";

    preview.removeAttribute("src");
    preview.style.display = "none";
    previewText.textContent = data.icon || "No image selected";
  }

  document.getElementById("formTitle").textContent = "Edit Item";
  document.getElementById("saveBtn").textContent = "Save Changes";
  document.getElementById("cancelEditBtn").hidden = false;

  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function removeItem(id) {
  const user = auth.currentUser;
  if (!user || user.uid !== ADMIN_UID) return;

  if (!confirm("Delete this item?")) return;

  try {
    await deleteDoc(doc(db, "catalog", id));
    alert("Item deleted!");
    loadItems();
  } catch (error) {
    alert("Delete error: " + error.message);
  }
}

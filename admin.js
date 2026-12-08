
import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const ADMIN_UID = "CIiOb7hMsZT2gChFsQXRGHUrDB42";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  message.style.color = "#ff7777";
  message.textContent = "Logging in...";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (result.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("You are not authorized as an admin.");
    }

    message.style.color = "#55dd99";
    message.textContent = "Admin login successful!";

  } catch (error) {
    message.style.color = "#ff7777";
    message.textContent =
      error.code === "auth/invalid-credential"
        ? "Incorrect email or password."
        : error.message;
  }
});

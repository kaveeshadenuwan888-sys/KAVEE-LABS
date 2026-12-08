
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBJQv0hUakXW20KPPOSmdPL635dcCXBv3k",
  authDomain: "kavee-labs.firebaseapp.com",
  projectId: "kavee-labs",
  storageBucket: "kavee-labs.firebasestorage.app",
  messagingSenderId: "520676787259",
  appId: "1:520676787259:web:abfb9d4d140c28ac3c081e"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

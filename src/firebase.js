import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBXbeHP0EAqUvWjCNlYeoTJ_Lc1VHhrzqo",
  authDomain: "reactreggie.firebaseapp.com",
  projectId: "reactreggie",
  storageBucket: "reactreggie.firebasestorage.app",
  messagingSenderId: "652174762323",
  appId: "1:652174762323:web:176075c519191ee71f01a6",
  measurementId: "G-LZFWXDLX11"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
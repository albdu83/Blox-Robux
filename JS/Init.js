const API_BASE_URL = "https://vps.bloxrbx.fr";

if (!window.firebaseReady) {
  window.firebaseReady = (async () => {
    const res = await fetch("https://api.bloxrbx.fr/firebase-config", {
      method: "POST",
    });
    const config = await res.json();

    firebase.initializeApp(config);

    window.auth = firebase.auth();
    window.db = firebase.database();

    return { auth: window.auth, db: window.db };
  })();
}

function initFirebase() {
  return window.firebaseReady; // toujours la même promesse
}

async function fetchCsrfToken() {
  const res = await fetch(`${API_BASE_URL}/getCsrfToken`, {
    credentials: "include", // important pour inclure les cookies
  });
  const data = await res.json();
  return data.token;
}
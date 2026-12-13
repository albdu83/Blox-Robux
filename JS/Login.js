let loginWidgetId = null;
let recoverWidgetId = null;

window.onRecaptchaLoad = function () {
  const loginContainer = document.getElementById("recaptcha-login");
  if (loginContainer) {
    loginWidgetId = grecaptcha.render("recaptcha-login", {
      sitekey: "6LfYrkUsAAAAAP1-Oe9wb5F3u5p67hNg_92-ug-W",
    });
  }
};

function ensureRecoverCaptcha() {
  const recoverContainer = document.getElementById("recaptcha-recover1");
  if (
    recoverContainer &&
    recoverWidgetId === null &&
    typeof grecaptcha !== "undefined"
  ) {
    recoverWidgetId = grecaptcha.render("recaptcha-recover1", {
      sitekey: "6LfYrkUsAAAAAP1-Oe9wb5F3u5p67hNg_92-ug-W",
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const { auth, db } = await initFirebase();
  if (!auth || !db) return console.error("Firebase non initialisé");

  function switchView(view) {
    const views = {
      login: document.getElementById("form-connexion"),
      recover1: document.getElementById("form-recuperation-step1"),
      recover2: document.getElementById("form-recuperation-step2"),
    };
    Object.entries(views).forEach(([key, el]) => {
      if (el) el.style.display = key === view ? "flex" : "none";
    });
  }

  document.querySelectorAll(".switch-view").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const view = el.dataset.view;
      if (view === "recover1") ensureRecoverCaptcha();
      switchView(view);
    });
  });

  function showRecoveryCodesModal(codes, onConfirm) {
    const modal = document.getElementById("recoveryModal");
    const codeField = document.getElementById("recoveryCode");
    const copyBtn = document.getElementById("copyRecovery");
    const downloadBtn = document.getElementById("downloadRecovery");
    const confirmBtn = document.getElementById("confirmRecovery");

    // Pas de modal sur cette page (sécurité si le HTML n'est pas encore à jour)
    if (!modal || !codeField) {
      onConfirm();
      return;
    }

    const codesText = codes.join("\n");
    codeField.value = codesText;
    modal.classList.remove("hidden");

    copyBtn.onclick = () => {
      navigator.clipboard.writeText(codesText).then(() => {
        copyBtn.textContent = "Copié ✅";
        setTimeout(() => (copyBtn.textContent = "Copier"), 1200);
      });
    };

    downloadBtn.onclick = () => {
      const blob = new Blob([codesText], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bloxrbx-codes-recuperation.txt";
      a.click();
      URL.revokeObjectURL(url);
    };

    confirmBtn.onclick = () => {
      modal.classList.add("hidden");
      onConfirm();
    };
  }

  const gif = document.getElementById("loading");
  const formConnexion = document.getElementById("form-connexion");
  const connexion = document.getElementById("inconnexion");

  if (formConnexion) {
    formConnexion.addEventListener("submit", async (e) => {
      e.preventDefault();

      connexion.style.display = "none";
      gif.style.display = "block";

      const username = document.getElementById("loginUsername").value.trim();
      const password = document.getElementById("loginPassword").value;

      if (typeof grecaptcha === "undefined") {
        alert("reCAPTCHA non chargé ❌");
        return;
      }

      if (!username || !password) {
        resetUI();
        return alert("Veuillez remplir tous les champs ❌");
      }

      const captcha = grecaptcha.getResponse(loginWidgetId);
      if (!captcha) {
        resetUI();
        return alert("Veuillez cocher le CAPTCHA ❌");
      }

      try {
        const csrfToken = await fetchCsrfToken();
        const res = await fetch(`${API_BASE_URL}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          credentials: "include",
          body: JSON.stringify({
            username,
            password,
            captcha,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data.token) {
          resetUI();
          grecaptcha.reset(loginWidgetId);
          const msg = data.error || "Connexion échouée ❌";
          return alert(msg);
        }

        if (data.recoveryCodes && data.recoveryCodes.length > 0) {
          showRecoveryCodesModal(data.recoveryCodes, async () => {
            try {
              await firebase.auth().signInWithCustomToken(data.token);
              resetUI();
              alert("Connexion réussie ✅");
              const redirectPage =
                new URLSearchParams(window.location.search).get("redirect") ||
                null;
              const redirectFolder =
                new URLSearchParams(window.location.search).get("folder") ||
                null;
              let redirectUrl = null;
              if (redirectPage) {
                redirectUrl = redirectFolder
                  ? `../${redirectFolder}/${redirectPage}`
                  : `../Pages/${redirectPage}`;
              }
              if (redirectUrl) {
                window.location.href = redirectUrl;
              } else {
                window.location.href = "../Pages/Offres";
              }
            } catch (err) {
              console.error(err);
              resetUI();
              alert("Erreur serveur ❌");
            }
          });
          return;
        }

        // 🔐 Connexion Firebase
        await firebase.auth().signInWithCustomToken(data.token);

        resetUI();
        alert("Connexion réussie ✅");
        const redirectPage =
          new URLSearchParams(window.location.search).get("redirect") || null;
        const redirectFolder =
          new URLSearchParams(window.location.search).get("folder") || null;
        let redirectUrl = null;
        if (redirectPage) {
          redirectUrl = redirectFolder
            ? `../${redirectFolder}/${redirectPage}`
            : `../Pages/${redirectPage}`;
        }
        if (redirectUrl) {
          window.location.href = redirectUrl;
        } else {
          window.location.href = "../Pages/Offres";
        }
      } catch (err) {
        console.error(err);
        resetUI();
        alert("Erreur serveur ❌");
      }
    });
  }

  function resetUI() {
    gif.style.display = "none";
    connexion.style.display = "block";
  }

  const formRecuperationStep1 = document.getElementById(
    "form-recuperation-step1",
  );
  const formRecuperationStep2 = document.getElementById(
    "form-recuperation-step2",
  );
  const gifRecover1 = document.getElementById("loading2");
  const gifRecover2 = document.getElementById("loading3");

  let pendingResetToken = null;

  if (formRecuperationStep1) {
    formRecuperationStep1.addEventListener("submit", async (e) => {
      e.preventDefault();

      formRecuperationStep1.style.display = "none";
      gifRecover1.style.display = "block";

      const username = document.getElementById("recUsername").value.trim();
      const code = document.getElementById("recCode").value.trim();

      if (typeof grecaptcha === "undefined") {
        gifRecover1.style.display = "none";
        formRecuperationStep1.style.display = "flex";
        return alert("reCAPTCHA non chargé ❌");
      }

      const captcha = grecaptcha.getResponse(recoverWidgetId);
      if (!captcha) {
        gifRecover1.style.display = "none";
        formRecuperationStep1.style.display = "flex";
        return alert("Veuillez cocher le CAPTCHA ❌");
      }

      if (!username || !code) {
        gifRecover1.style.display = "none";
        formRecuperationStep1.style.display = "flex";
        return alert("Veuillez remplir tous les champs ❌");
      }

      try {
        const csrfToken = await fetchCsrfToken();
        const res = await fetch(`${API_BASE_URL}/recover/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          credentials: "include",
          body: JSON.stringify({ username, code, captcha }),
        });

        const data = await res.json();

        if (!res.ok || !data.resetToken) {
          gifRecover1.style.display = "none";
          formRecuperationStep1.style.display = "flex";
          grecaptcha.reset(recoverWidgetId);
          return alert(data.error || "Code invalide ❌");
        }

        pendingResetToken = data.resetToken;

        gifRecover1.style.display = "none";
        formRecuperationStep2.style.display = "flex";
      } catch (err) {
        console.error(err);
        gifRecover1.style.display = "none";
        formRecuperationStep1.style.display = "flex";
        alert("Erreur serveur ❌");
      }
    });
  }

  if (formRecuperationStep2) {
    formRecuperationStep2.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!pendingResetToken) {
        alert("Session de récupération expirée, recommence depuis le début ❌");
        switchView("recover1");
        return;
      }

      formRecuperationStep2.style.display = "none";
      gifRecover2.style.display = "block";

      const newPassword = document.getElementById("newPassword").value;
      const confirmNewPassword =
        document.getElementById("confirmNewPassword").value;

      if (newPassword.length < 8) {
        gifRecover2.style.display = "none";
        formRecuperationStep2.style.display = "flex";
        return alert("Le mot de passe doit contenir au moins 8 caractères ❌");
      }

      if (newPassword !== confirmNewPassword) {
        gifRecover2.style.display = "none";
        formRecuperationStep2.style.display = "flex";
        return alert("Les mots de passe ne correspondent pas ❌");
      }

      try {
        const csrfToken = await fetchCsrfToken();
        const res = await fetch(`${API_BASE_URL}/recover/reset`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          credentials: "include",
          body: JSON.stringify({ resetToken: pendingResetToken, newPassword }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          gifRecover2.style.display = "none";
          formRecuperationStep2.style.display = "flex";
          return alert(data.error || "Erreur lors de la réinitialisation ❌");
        }

        pendingResetToken = null;
        gifRecover2.style.display = "none";
        alert(
          "Mot de passe réinitialisé avec succès ✅ Vous pouvez vous reconnecter.",
        );
        switchView("login");
      } catch (err) {
        console.error(err);
        gifRecover2.style.display = "none";
        formRecuperationStep2.style.display = "flex";
        alert("Erreur serveur ❌");
      }
    });
  }

  function togglePasswordImage(imgId, inputId) {
    const img = document.getElementById(imgId);
    const input = document.getElementById(inputId);

    if (img && input) {
      img.addEventListener("click", () => {
        if (input.type === "password") {
          input.type = "text";
          img.src = "../img/checked.png"; // optionnel : changer l'image
        } else {
          input.type = "password";
          img.src = "../img/unchecked.png";
        }
      });
    }
  }

  togglePasswordImage("checkimg", "loginPassword");
  togglePasswordImage("checkimg4", "newPassword");
  togglePasswordImage("checkimg5", "confirmNewPassword");
});

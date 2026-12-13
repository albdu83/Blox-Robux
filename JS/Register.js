document.addEventListener("DOMContentLoaded", async () => {
  const { auth, db } = await initFirebase();
  if (!auth || !db) return console.error("Firebase non initialisé");

  function showRecoveryCodesModal(codes, onConfirm) {
    const modal = document.getElementById("recoveryModal");
    const codeField = document.getElementById("recoveryCode");
    const copyBtn = document.getElementById("copyRecovery");
    const downloadBtn = document.getElementById("downloadRecovery");
    const confirmBtn = document.getElementById("confirmRecovery");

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

  /* =======================
     INSCRIPTION
  ======================= */
  const gif = document.getElementById("loading");
  const inscription = document.getElementById("ininscription");
  const formInscription = document.getElementById("form-inscription");

  if (formInscription) {
    formInscription.addEventListener("submit", async (e) => {
      e.preventDefault();

      inscription.style.display = "none";
      gif.style.display = "block";

      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;
      const confirmPassword = document.getElementById("confirmPassword").value;
      const RobloxName = document.getElementById("RobloxName").value.trim();

      // ✅ Vérifications côté client
      if (password !== confirmPassword) {
        gif.style.display = "none";
        inscription.style.display = "block";
        alert("Les mots de passe ne correspondent pas ❌");
        return;
      }

      if (password.length < 8) {
        gif.style.display = "none";
        inscription.style.display = "block";
        alert("Le mot de passe doit contenir au moins 8 caractères ❌");
        return;
      }

      if (!username || username.length < 3) {
        gif.style.display = "none";
        inscription.style.display = "block";
        alert("Nom d'utilisateur invalide ❌");
        return;
      }

      const token = grecaptcha.getResponse();
      if (!token) {
        gif.style.display = "none";
        inscription.style.display = "block";
        alert("Veuillez cocher le CAPTCHA ❌");
        return;
      }

      try {
        const csrfToken = await fetchCsrfToken();
        const res = await fetch(`${API_BASE_URL}/signup`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken,
          },
          credentials: "include",
          body: JSON.stringify({
            username,
            password,
            RobloxName,
            captcha: token,
          }),
        });

        const data = await res.json();

        if (data.error) {
          gif.style.display = "none";
          inscription.style.display = "block";
          grecaptcha.reset();
          alert(data.error);
          return;
        }
        const customToken = data.customToken;
        const recoveryCodes = data.recoveryCodes || [];

        gif.style.display = "none";

        showRecoveryCodesModal(recoveryCodes, async () => {
          try {
            await firebase.auth().signInWithCustomToken(customToken);
            window.location.href = "../Pages/Offres";
          } catch (err) {
            console.error(err);
            inscription.style.display = "block";
            alert("Erreur lors de la connexion avec le token ❌");
          }
        });
      } catch (err) {
        gif.style.display = "none";
        inscription.style.display = "block";
        console.error(err);
        alert("Erreur lors de l'inscription ❌");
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
          img.src = "../img/checked.png";
        } else {
          input.type = "password";
          img.src = "../img/unchecked.png";
        }
      });
    }
  }

  togglePasswordImage("checkimg2", "password");
  togglePasswordImage("checkimg3", "confirmPassword");
});

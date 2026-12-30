document.addEventListener("DOMContentLoaded", async () => {
  const { auth, db } = await initFirebase();
  if (!auth || !db) return console.error("Firebase non initialisé");

  let ID = null;

  const btnprofil = document.getElementById("btn-profil");
  const disco = document.getElementById("disconnect");
  const body = document.getElementById("body");
  const elements = document.getElementById("lien-profil");
  const btnInscription = document.getElementById("btn-inscription");
  const btnConnexion = document.getElementById("btn-connexion");
  const soldebox = document.querySelector(".solde-box");
  const btn_retrait = document.getElementById("btn-retrait");
  const btn_Giveaways = document.getElementById("btn-Giveaways");
  const btn_win = document.getElementById("btn-win");
  const btn_lb = document.getElementById("btn-lb");
  const btnAccueil = document.getElementById("btnAccueil");
  const btnRetour = document.getElementById("btn-Retour");
  const loadimg = document.querySelectorAll(".loadimg");
  const lienprofil = document.getElementById("lien-profil");
  const warn = document.getElementById("warn");
  const barres = document.getElementById("barres");
  const navigation = document.getElementById("navigation");
  const navpanel = document.getElementById("nav-panel");
  const barres2 = document.getElementById("barres2");

  async function setRobloxAvatar(robloxName) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/avatar/${robloxName}`);
      const data = await res.json();

      const img = document.getElementById("avatar-roblox");
      if (data.targetId) {
        ID = data.targetId.toString();
      }
      if (!img) return;

      img.src = data.avatarUrl || "img/default-avatar.png";
      img.style.display = "inline-block";
    } catch (err) {
      console.error("Erreur avatar :", err);
    }
  }

  auth.onAuthStateChanged(async (user) => {
    const sign = document.querySelectorAll(".start");
    if (!user) {
      console.log("Aucun utilisateur connecté");
      if (disco && body) {
        disco.style.display = "flex";
        body.innerHTML = "";
      }
      if (sign) {
        sign.forEach((btn) => {
          btn.addEventListener("click", () => {
            navigate("../Authentification/inscription");
          });
        });
      }
      return;
    } else {
      if (elements) {
        elements.style.display = "none";
      }

      if (btnAccueil) {
        btnAccueil.style.display = "none";
      }

      if (btnRetour) {
        btnRetour.style.display = "none";
      }

      if (btnInscription) {
        btnInscription.style.display = "none";
      }

      if (btnConnexion) {
        btnConnexion.style.display = "none";
      }
      if (btn_retrait) {
        btn_retrait.style.display = "none";
      }
      if (btnprofil) {
        btnprofil.style.display = "none";
      }
      if (btn_Giveaways) {
        btn_Giveaways.style.display = "none";
      }
      if (btn_win) {
        btn_win.style.display = "none";
      }
      if (btn_lb) {
        btn_lb.style.display = "none";
      }

      if (sign) {
        sign.forEach((btn) => {
          btn.addEventListener("click", () => {
            navigate("../Pages/Offres");
          });
        });
      }

      if (loadimg) {
        loadimg.forEach((img) => {
          img.style.display = "flex";
        });
      }
    }
    const uid = user.uid;

    try {
      const snapshot = await db.ref("users/" + uid).get();
      if (!snapshot.exists()) {
        await auth.signOut();
        return;
      }

      const data = snapshot.val();
      if (data.isBanned === true) {
        await auth.signOut();
        document.body.innerHTML = ""; // nettoie l’UI
        window.location.replace("../Pages/Ban"); // plus sûr que href
        return;
      }

      const { username, RobloxName } = data;

      /* ===== AVATAR ROBLOX ===== */

      await setRobloxAvatar(RobloxName);

      /* ===== PROFIL HEADER ===== */
      if (lienprofil || soldebox) {
        if (lienprofil) {
          lienprofil.href = "Pages/Profil";
          lienprofil.style.justifyContent = "center";
          const span = lienprofil.querySelector("span");
          if (span) span.textContent = `${username}`;
        }

        if (elements) {
          elements.style.display = "flex";
        }

        if (btnAccueil) {
          btnAccueil.style.display = "flex";
        }

        if (btnRetour) {
          btnRetour.style.display = "flex";
        }

        if (btnInscription) {
          btnInscription.style.display = "flex";
        }

        if (btn_retrait) {
          btn_retrait.style.display = "flex";
        }
        if (btnprofil) {
          btnprofil.style.display = "flex";
        }
        if (btn_Giveaways) {
          btn_Giveaways.style.display = "flex";
        }
        if (btn_win) {
          btn_win.style.display = "flex";
        }
        if (btn_lb) {
          btn_lb.style.display = "flex";
        }
        if (btnConnexion) {
          btnConnexion.style.display = "flex";
        }
        if (loadimg) {
          loadimg.forEach((img) => {
            img.style.display = "none";
          });
        }
      }

      /* ===== BOUTONS ===== */
      if (warn) warn.style.display = "none";

      if (btnInscription && btnConnexion) {
        btnInscription.textContent = "Déconnexion";
        btnInscription.removeAttribute("href");
        btnInscription.style.cursor = "pointer";
        btnprofil.style.display = "flex";
        btnprofil.textContent = "Profil";
        btnConnexion.textContent = "Commencer";
        btnConnexion.href = "./Pages/Offres";
        btn_lb.style.display = "flex";
        btn_Giveaways.style.display = "flex";
        btn_retrait.style.display = "flex";
        btn_lb.textContent = "Leaderboard";
        btn_Giveaways.textContent = "Retirer";
        btn_retrait.textContent = "Giveaways";

        btnInscription.onclick = () => {
          if (warn) warn.style.display = "flex";
        };
      } else if (lienprofil) {
        lienprofil.href = "../Pages/Profil";
      }
    } catch (err) {
      if (err.message && err.message.includes("Permission denied")) {
        console.warn(
          "Vous n'avez pas la permission d'accéder à vos données (banni)",
        );
        await auth.signOut();
        document.body.innerHTML = "";
        window.location.replace("../Pages/Ban");
      } else {
        console.error("Erreur chargement profil :", err);
      }
    }
  });

  if (barres) {
    barres.addEventListener("click", () => {
      navigation.classList.toggle("active");
      navpanel.classList.toggle("active");
      barres.classList.toggle("rotated");
    });
  }

  if (barres2) {
    barres2.addEventListener("click", () => {
      navigation.classList.remove("active");
      navpanel.classList.remove("active");
      barres.classList.remove("rotated");
    });
  }

  if (navigation) {
    navigation.addEventListener("click", (e) => {
      if (e.target === navigation) {
        navigation.classList.remove("active");
        navpanel.classList.remove("active");
        barres.classList.remove("rotated");
      }
    });
  }

  if (loadimg) {
    loadimg.forEach((img) => {
      img.style.display = "none";
    });
  }

  if (btnprofil) {
    if (soldebox || btn_retrait) {
      btnprofil.style.display = "flex";
    } else {
      btnprofil.style.display = "none";
    }
  }

  document.addEventListener("click", (e) => {
    // Vérifie si on clique sur l'image ou sur le texte
    if (
      !e.target.classList.contains("copy-img") &&
      !e.target.classList.contains("copy-id")
    )
      return;

    const parent = e.target.closest(".copy-id");
    if (!parent) return;

    const idToCopy = parent.dataset.copy;
    if (!idToCopy) return;
    const originalHTML = parent.innerHTML;

    navigator.clipboard
      .writeText(idToCopy)
      .then(() => {
        // Remplace tout le contenu par "Copié ✅"
        parent.innerHTML = "Copié ✅";

        setTimeout(() => {
          // Remet le contenu original après 1,2 seconde
          parent.innerHTML = originalHTML;
        }, 1200);
      })
      .catch(() => alert("Impossible de copier"));
  });

  if (document.querySelector(".preview-carousel")) {
    document.querySelectorAll(".preview-carousel").forEach((carousel) => {
      const track = carousel.querySelector(".preview-track");
      const images = [...track.querySelectorAll("img")];
      const prev = carousel.querySelector(".prev");
      const next = carousel.querySelector(".next");
      const indicators = carousel.parentElement.querySelector(
        ".carousel-indicators",
      );

      let currentIndex = 0;

      images.forEach((_, index) => {
        const dot = document.createElement("button");
        dot.setAttribute("aria-label", `Afficher l'image ${index + 1}`);

        dot.addEventListener("click", () => {
          currentIndex = index;
          updateCarousel();
        });

        indicators.appendChild(dot);
      });

      const dots = [...indicators.querySelectorAll("button")];

      function updateCarousel() {
        track.style.transform = `translateX(-${currentIndex * 100}%)`;

        dots.forEach((dot, index) => {
          dot.classList.toggle("active", index === currentIndex);
        });

        prev.disabled = currentIndex === 0;
        next.disabled = currentIndex === images.length - 1;
      }

      prev.addEventListener("click", () => {
        if (currentIndex > 0) {
          currentIndex--;
          updateCarousel();
        }
      });

      next.addEventListener("click", () => {
        if (currentIndex < images.length - 1) {
          currentIndex++;
          updateCarousel();
        }
      });

      updateCarousel();
    });
  }
});

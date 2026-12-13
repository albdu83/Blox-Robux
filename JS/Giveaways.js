
document.addEventListener("DOMContentLoaded", async () => {
  const { auth, db } = await initFirebase();

  if (!auth || !db) {
    console.error("Firebase non initialisé");
    return;
  }

  const giveawayContainer = document.getElementById("giveaway");
  const lastGiveawayContainer = document.getElementById("last-giveaway");
  const timer = document.getElementById("timer-value");
  const timerSection = document.getElementById("timer");

  let timerInterval = null;
  let requestId = 0;

  // =========================================
  // UTILITAIRES
  // =========================================

  // Protection contre l'injection HTML
  const escapeHTML = (value) => {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  };

  const setLoading = (container, message) => {
    container.innerHTML = `
      <div class="loading-state" role="status">
        <span class="loading-spinner" aria-hidden="true"></span>
        <p>${escapeHTML(message)}</p>
      </div>
    `;
  };

  const formatNumber = (value) => {
    return Number(value || 0).toLocaleString("fr-FR");
  };


  // =========================================
  // CONDITIONS
  // =========================================

  function getConditionText(giveaway) {
    const value = escapeHTML(formatNumber(giveaway.value));

    const conditions = {
      solde: `Avoir un solde minimum de <strong>${value} R$</strong>`,
      "R$": `Gagner <strong>${value} R$</strong> à partir de maintenant`,
      Retraits: `Effectuer <strong>${value} retrait(s)</strong> à partir de maintenant`,
      Offre: `Compléter <strong>${value} offre(s)</strong> à partir de maintenant`
    };

    return conditions[giveaway.condition]
      || "Aucune condition disponible.";
  }


  // =========================================
  // DERNIER GIVEAWAY
  // =========================================

  function renderLastGiveaway(lastGiveaway) {
    if (!lastGiveaway) {
      lastGiveawayContainer.innerHTML = `
        <div class="section-heading">
          <span class="section-icon">🏆</span>
          <div>
            <h2>Dernier Giveaway</h2>
            <p>Les résultats de nos précédents événements</p>
          </div>
        </div>

        <div class="empty-state">
          <span class="empty-icon">🎁</span>
          <h3>Aucun Giveaway terminé</h3>
          <p>Les résultats apparaîtront ici après le prochain Giveaway.</p>
        </div>
      `;
      return;
    }

    const winners = Array.isArray(lastGiveaway.WinnersUsernames)
      ? lastGiveaway.WinnersUsernames
      : [];

    const participants = Object.keys(
      lastGiveaway.participants || {}
    ).length;

    lastGiveawayContainer.innerHTML = `
      <div class="section-heading">
        <span class="section-icon">🏆</span>
        <div>
          <h2>Dernier Giveaway</h2>
          <p>Découvrez les derniers résultats</p>
        </div>
      </div>

      <div class="giveaway-content">

        <div class="content-label">
          <span>🎁</span>
          Prix remporté
        </div>

        <div class="card prize">
          <div class="prize-icon">💰</div>

          <div class="prize-info">
            <strong class="prize-name">
              ${escapeHTML(lastGiveaway.prize)}
            </strong>

            <p class="prize-desc">
              <strong>${formatNumber(lastGiveaway.robux)} R$</strong>
              étaient à gagner !
            </p>
          </div>
        </div>

        <div class="content-label">
          <span>👑</span>
          ${winners.length > 1 ? "Gagnants" : "Gagnant"}
        </div>

        <div class="winners-list">
          ${
            winners.length > 0
              ? winners.map((username, index) => `
                  <div class="winner-item">
                    <div class="winner-position">${index + 1}</div>
                    <span class="winner-name">
                      ${escapeHTML(username)}
                    </span>
                    <span class="winner-badge">Gagnant</span>
                  </div>
                `).join("")
              : `
                <div class="empty-winners">
                  <span>😔</span>
                  <p>Aucun gagnant enregistré pour ce Giveaway.</p>
                </div>
              `
          }
        </div>

        <div class="giveaway-stats">
          <div class="stat-item">
            <span class="stat-icon">👥</span>
            <div>
              <strong>${formatNumber(participants)}</strong>
              <span>Participants</span>
            </div>
          </div>

          <div class="stat-item">
            <span class="stat-icon">🎁</span>
            <div>
              <strong>${formatNumber(lastGiveaway.robux)} R$</strong>
              <span>Mis en jeu</span>
            </div>
          </div>
        </div>

      </div>
    `;
  }


  // =========================================
  // GIVEAWAY ACTUEL
  // =========================================

  function renderGiveaway(giveaway, eligible, giveawayId) {
    const participated = giveaway.userParticipated;

    if (giveaway.condition === "R$" && !participated) {
      eligible = false;
    }

    giveawayContainer.innerHTML = `
      <div class="section-heading">
        <span class="section-icon">🎉</span>
        <div>
          <h2>Giveaway en cours</h2>
          <p>Tentez votre chance et remporte des Robux !</p>
        </div>
      </div>

      <div class="giveaway-content">

        <!-- Prix -->
        <div class="content-label">
          <span>🎁</span>
          À gagner
        </div>

        <div class="card prize">
          <div class="prize-icon">💰</div>

          <div class="prize-info">
            <strong class="prize-name">
              ${escapeHTML(giveaway.prize)}
            </strong>

            <p class="prize-desc">
              Remportez <strong>${formatNumber(giveaway.robux)} R$</strong>
              en participant !
            </p>
          </div>
        </div>

        <!-- Conditions -->
        <div class="content-label">
          <span>📋</span>
          Conditions de participation
        </div>

        <div class="conditions-box">
          <div class="conditions-icon">✓</div>
          <div id="conditions">
            ${getConditionText(giveaway)}
          </div>
        </div>

        <!-- Éligibilité -->
        <div class="eligibility-box ${eligible ? "is-eligible" : "is-not-eligible"}">
          <div class="eligibility-icon">
            ${eligible ? "✓" : "!"}
          </div>

          <div class="eligibility-info">
            <strong>
              ${eligible ? "Vous êtes éligible !" : "Vous n'êtes pas encore éligible"}
            </strong>

            <span>
              ${
                eligible
                  ? "Vous remplissez les conditions de participation."
                  : "Remplissez les conditions pour pouvoir être éligible."
              }
            </span>
          </div>
        </div>

        <!-- Informations -->
        <p class="giveaway-disclaimer">
          En participant à ce Giveaway, vous confirmez avoir lu
          les conditions et vous engagez à les respecter.
          Toute participation ne respectant pas ces conditions
          pourra être annulée.
        </p>

        <!-- Participation -->
        <button
          type="button"
          class="btn participate-btn ${participated ? "participated" : ""}"
          id="participate-btn"
          ${participated ? "disabled" : ""}
        >
          <span class="btn-icon">
            ${participated ? "✓" : "🎉"}
          </span>

          <span>
            ${participated ? "Participation enregistrée" : "Participer au Giveaway"}
          </span>
        </button>

        <p class="participation-feedback" id="participation-feedback" aria-live="polite"></p>

      </div>
    `;

    if (participated) return;

    const participateBtn = document.getElementById("participate-btn");
    const feedback = document.getElementById("participation-feedback");

    participateBtn.addEventListener("click", async () => {
      const user = auth.currentUser;

      if (!user) {
        feedback.textContent = "Connectez-vous pour participer.";
        return;
      }

      if (participateBtn.disabled) return;

      participateBtn.disabled = true;
      participateBtn.classList.add("is-loading");

      const originalContent = participateBtn.innerHTML;

      participateBtn.innerHTML = `
        <span class="loading-spinner" aria-hidden="true"></span>
        <span>Inscription en cours...</span>
      `;

      feedback.textContent = "";

      try {
        const response = await fetch(
          API_BASE_URL + "/api/giveaways/participate",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${await user.getIdToken()}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              giveawayId: giveawayId
            })
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || result.error || "Impossible de participer."
          );
        }

        participateBtn.classList.remove("is-loading");
        participateBtn.classList.add("participated");
        participateBtn.innerHTML = `
          <span class="btn-icon">✓</span>
          <span>Participation enregistrée !</span>
        `;

        feedback.textContent = "Bonne chance pour le tirage au sort !";

      } catch (error) {
        console.error("Erreur de participation :", error);

        participateBtn.disabled = false;
        participateBtn.classList.remove("is-loading");
        participateBtn.innerHTML = originalContent;

        feedback.textContent = error.message;
      }
    });
  }


  // =========================================
  // COMPTE À REBOURS
  // =========================================

  function startTimer(endDate) {
    if (timerInterval) {
      clearInterval(timerInterval);
    }

    const end = new Date(endDate).getTime();

    if (!Number.isFinite(end)) {
      timer.textContent = "--:--:--";
      return;
    }

    function updateTimer() {
      const remaining = end - Date.now();

      if (remaining <= 0) {
        timer.textContent = "Terminé";
        timerSection.classList.add("ended");

        clearInterval(timerInterval);
        timerInterval = null;
        return;
      }

      timerSection.classList.remove("ended");

      const days = Math.floor(remaining / 86400000);
      const hours = Math.floor((remaining % 86400000) / 3600000);
      const minutes = Math.floor((remaining % 3600000) / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);

      if (days > 0) {
        timer.textContent = `${days}j ${hours}h ${minutes}m ${seconds}s`;
      } else if (hours > 0) {
        timer.textContent = `${hours}h ${minutes}m ${seconds}s`;
      } else if (minutes > 0) {
        timer.textContent = `${minutes}m ${seconds}s`;
      } else {
        timer.textContent = `${seconds}s`;
      }
    }

    updateTimer();

    if (end > Date.now()) {
      timerInterval = setInterval(updateTimer, 1000);
    }
  }


  // =========================================
  // RÉCUPÉRATION DES GIVEAWAYS
  // =========================================

  auth.onAuthStateChanged(async (user) => {
    const currentRequest = ++requestId;

    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    if (!user) {
      timer.textContent = "--:--:--";

      setLoading(giveawayContainer, "Connectez-vous pour découvrir les Giveaways.");
      setLoading(lastGiveawayContainer, "Connectez-vous pour découvrir les résultats.");

      return;
    }

    setLoading(giveawayContainer, "Chargement du Giveaway...");
    setLoading(lastGiveawayContainer, "Chargement des résultats...");

    try {
      const response = await fetch(API_BASE_URL + "/api/giveaway", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${await user.getIdToken()}`,
          "Content-Type": "application/json"
        }
      });

      if (!response.ok) {
        throw new Error(`Erreur HTTP ${response.status}`);
      }

      const data = await response.json();

      // Évite d'afficher une ancienne réponse
      if (currentRequest !== requestId) return;

      // Dernier Giveaway
      renderLastGiveaway(data.lastGiveaway);

      // Aucun Giveaway en cours
      if (data.Empty) {
        if (timerInterval) {
          clearInterval(timerInterval);
          timerInterval = null;
        }

        timer.textContent = "Aucun";
        timerSection.classList.add("ended");

        giveawayContainer.innerHTML = `
          <div class="section-heading">
            <span class="section-icon">🎁</span>
            <div>
              <h2>Aucun Giveaway en cours</h2>
              <p>De nouvelles récompenses arrivent bientôt !</p>
            </div>
          </div>

          <div class="empty-state">
            <span class="empty-icon">🎈</span>
            <h3>Reste à l'affût !</h3>
            <p>
              Aucun Giveaway n'est disponible pour le moment.
              Revenez prochainement pour tenter de gagner des Robux !
            </p>
          </div>
        `;

        return;
      }

      if (!data.giveaway) {
        throw new Error("Données du Giveaway manquantes.");
      }

      // Giveaway actuel
      renderGiveaway(
        data.giveaway,
        data.eligible,
        data.id
      );

      // Timer
      startTimer(data.giveaway.endDate);

    } catch (error) {
      if (currentRequest !== requestId) return;

      console.error("Erreur lors du chargement des Giveaways :", error);

      giveawayContainer.innerHTML = `
        <div class="empty-state error-state">
          <span class="empty-icon">⚠️</span>
          <h3>Impossible de charger le Giveaway</h3>
          <p>Une erreur est survenue. Réessaie dans quelques instants.</p>
        </div>
      `;

      lastGiveawayContainer.innerHTML = `
        <div class="empty-state error-state">
          <span class="empty-icon">⚠️</span>
          <p>Impossible de récupérer les derniers résultats.</p>
        </div>
      `;
    }
  });
});

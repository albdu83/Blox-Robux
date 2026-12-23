document.addEventListener("DOMContentLoaded", async () => {
  const { auth, db } = await initFirebase();
  if (!auth || !db) return console.error("Firebase non initialisé");

  const ui = {
    Info_Button: document.getElementById("Info-B"),
    Info_Overlay: document.getElementById("Info-O"),
    Close_Info: document.getElementById("close-info"),
  };

  const cards = [...document.querySelectorAll(".card[data-day]")];

  const rewardModal = document.getElementById("reward-modal");
  const rewardMessage = document.getElementById("reward-message");
  const closeRewardButton = document.getElementById("close-reward");

  function showReward(reward) {
    if (!reward) {
      rewardMessage.textContent = "Récompense introuvable.";
    } else if (reward.type === "R$") {
      rewardMessage.textContent = `Tu as reçu ${reward.amount} R$ !`;
    } else if (reward.type === "défi") {
      rewardMessage.textContent = `Tu as débloqué un nouveau défi !`;
    } else if (reward.type === "Cosmetic") {
      rewardMessage.textContent = `Tu as reçu le cosmétique ${reward.name} !`;
    } else if (reward.type === "role") {
      rewardMessage.textContent = `Tu as reçu le rôle « ${reward.role} » !`;
    } else if (reward.type === "spéciale") {
      rewardMessage.textContent = "Tu as reçu la récompense spéciale !";
    } else {
      rewardMessage.textContent = "Ta récompense a bien été enregistrée !";
    }

    rewardModal.hidden = false;
    closeRewardButton.focus();
  }

  async function claimChallenge(user, defiId, button) {
    button.disabled = true;
    button.textContent = "Récupération…";

    try {
      const token = await user.getIdToken();

      const response = await fetch(`${API_BASE_URL}/event/defis/GetReward`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ DefiId: defiId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Impossible de récupérer la récompense.");
      }

      rewardMessage.textContent =
        "La récompense du défi a été ajoutée à ton solde !";
      rewardModal.hidden = false;

      await loadChallenges(user);
    } catch (error) {
      window.alert(error.message);
      button.disabled = false;
      button.textContent = "Récupérer la récompense";
    }
  }

  function closeRewardModal() {
    rewardModal.hidden = true;
  }

  closeRewardButton.addEventListener("click", closeRewardModal);

  rewardModal.addEventListener("click", (event) => {
    if (event.target === rewardModal) closeRewardModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !rewardModal.hidden) {
      closeRewardModal();
    }
  });

  async function loadChallenges(user) {
    const token = await user.getIdToken();
    const response = await fetch(`${API_BASE_URL}/event/defis/Check`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Impossible de charger les défis.");

    const list = document.getElementById("defis-list");
    const message = document.getElementById("defis-message");
    list.replaceChildren();

    const resultats = data.resultats || [];

    if (resultats.length === 0) {
      message.textContent = "Tu n’as pas encore de défi.";
      return;
    }

    message.textContent = "";

    for (const item of resultats) {
      const li = document.createElement("li");
      li.className = "defi-item";

      const name = document.createElement("span");
      name.textContent = item.name || "Défi";

      const status = document.createElement("span");
      status.className = "defi-status";
      status.textContent = item.eligible
        ? "Conditions remplies"
        : "À compléter";
      const claimed = item.claimed === true;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "claim-defi-button";

      if (claimed) {
        button.textContent = "Récompense récupérée";
        button.disabled = true;
      } else if (item.eligible) {
        button.textContent = "Récupérer la récompense";
        button.addEventListener("click", () =>
          claimChallenge(user, item.nom, button),
        );
      } else {
        button.textContent = "À compléter";
        button.disabled = true;
      }

      li.append(name, status, button);

      if (item.eligible) status.classList.add("is-eligible");

      li.append(name, status);
      list.appendChild(li);
    }
  }

  function updateCards(progress) {
    for (const card of cards) {
      const day = Number(card.dataset.day);

      const isValidDay = Number.isInteger(day) && day >= 1 && day <= 25;
      const unlocked =
        isValidDay &&
        (day === progress ||
          ([21, 22, 23].includes(day) && day < progress && progress <= 25));

      const isPast =
        isValidDay && day < progress && ![21, 22, 23].includes(day);

      card.setAttribute("aria-disabled", String(!unlocked));

      let button = card.querySelector(".lock-button");

      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "lock-button";
        card.appendChild(button);
      }

      button.disabled = !unlocked;
      button.textContent = unlocked ? "🎁" : "🔒";
      button.textContent = isPast ? "✅" : button.textContent;

      button.setAttribute(
        "aria-label",
        unlocked
          ? `Ouvrir la case ${day}`
          : isPast
            ? `Case ${day} déjà ouverte`
            : `Case ${day} verrouillée`,
      );
    }
  }

  async function loadProgress(user) {
    const token = await user.getIdToken();

    const response = await fetch(`${API_BASE_URL}/event/progress`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Impossible de charger le calendrier.");
    }

    updateCards(Number(data.progress) || 0);
  }

  async function openCase(user, card) {
    const day = Number(card.dataset.day);
    const button = card.querySelector(".lock-button");

    if (!Number.isInteger(day) || !button || button.disabled) return;

    button.disabled = true;
    button.textContent = "…";

    try {
      const token = await user.getIdToken();

      const response = await fetch(`${API_BASE_URL}/event/open`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ day }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Impossible d'ouvrir cette case.");
      }

      button.textContent = "✅";
      showReward(data.reward);
    } catch (error) {
      window.alert(error.message);
      button.textContent = "🎁";
      button.disabled = false;
    }
  }

  document.addEventListener("click", async (event) => {
    const card = event.target.closest(".card[data-day]");
    if (!card) return;

    const user = firebase.auth().currentUser;
    if (user) await openCase(user, card);
  });

  firebase.auth().onAuthStateChanged(async (user) => {
    if (!user) {
      return;
    }

    try {
      await Promise.all([loadProgress(user), loadChallenges(user)]);
    } catch (error) {
      window.alert(error.message);
    }
  });

  ui.Info_Button.addEventListener("click", () => {
    ui.Info_Overlay.style.display = "flex";
  });

  ui.Close_Info.addEventListener("click", () => {
    ui.Info_Overlay.style.display = "none";
  });
});

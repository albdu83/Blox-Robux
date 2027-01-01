document.addEventListener("DOMContentLoaded", async () => {
  const { auth, db } = await initFirebase();
  if (!auth || !db) return console.error("Firebase non initialisé");

  /* =========================
     ELEMENTS
  ========================= */
  const StatsContainer = document.getElementById("stats-container");

  const tabs = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".tab-panel");
  const header = document.querySelector("header");

  const loadingWrapper = document.getElementById("sous-container-wrapper");

  const boostBanner = document.getElementById("boost-banner");
  const boostPercentEl = document.getElementById("boost-banner");
  const loadinggif = document.getElementById("sous-container-wrapper");
  if (loadinggif) loadinggif.style.display = "flex";

  /* =========================
     LOADING (safe)
  ========================= */
  if (loadingWrapper) {
    loadingWrapper.style.display = "flex";

    window.addEventListener("load", () => {
      setTimeout(() => {
        loadingWrapper.style.display = "none";
      }, 300);
    });
  }

  function activateTab(tabName) {
    tabs.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    panels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panel === tabName);
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activateTab(tab.dataset.tab);
    });
  });

  // Default tab (safe)
  if (tabs.length > 0) {
    activateTab(tabs[0].dataset.tab);
  }

  const offerwallMain = document.querySelector(".offerwall-page-main");
  const offerwallBackBtn = document.getElementById("offerwallBackBtn");
  let offerwallModeEntered = false;

  function removeTabActive() {
    tabs.forEach((tab) => {
      tab.classList.remove("active");
    });
  }

  if (!offerwallModeEntered) {
    removeTabActive();
  }

  function enterOfferwallMode() {
    offerwallMain.style.display = "block";
    offerwallBackBtn.style.display = "inline-block";
    document.body.classList.toggle("offerwall-mode");
    setTimeout(() => {
      offerwallMain.classList.toggle("active");
      offerwallBackBtn.classList.toggle("active");
    }, 500);
    offerwallModeEntered = true;
    setTimeout(() => {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }, 700);
  }

  function exitOfferwallMode() {
    offerwallMain.classList.remove("active");
    offerwallBackBtn.classList.remove("active");
    setTimeout(() => {
      offerwallBackBtn.style.display = "none";
      offerwallMain.style.display = "none";
      document.body.classList.remove("offerwall-mode");
    }, 100);
    offerwallModeEntered = false;
  }

  if (offerwallBackBtn) {
    offerwallBackBtn.addEventListener("click", () => {
      exitOfferwallMode();
      removeTabActive();
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activateTab(tab.dataset.tab);
      if (!offerwallModeEntered) {
        enterOfferwallMode();
      }
    });
  });

  if (header) {
    window.addEventListener("scroll", () => {
      header.classList.toggle("scrolled", window.scrollY > 50);
    });
  }

  async function loadBoost() {
    if (!boostBanner || !boostPercentEl) return;

    try {
      const res = await fetch(`${API_BASE_URL}/getmultiplier`);
      const data = await res.json();

      const multiplier = data?.multiplier ?? 1;

      if (multiplier > 1) {
        const percent = Math.round((multiplier - 1) * 100);
        boostPercentEl.innerHTML =
          `🚀 Boost actif ! + ${percent}% de gains sur toutes les offres` +
          `<img src="../img/close.png" alt="close" id="boostclose" />`;
        boostBanner.style.display = "flex";
        const boostClose = document.getElementById("boostclose");
        if (boostClose) {
          boostClose.addEventListener("click", () => {
            boostBanner.style.display = "none";
          });
        }
      } else {
        boostBanner.style.display = "none";
      }
    } catch (err) {
      console.error("Boost error:", err);
      boostBanner.style.display = "none";
    }
  }

  loadBoost();

  auth.onAuthStateChanged((user) => {
    if (!user) {
      console.log("Aucun utilisateur connecté");
      return;
    } else {
      const isMobile = () => window.matchMedia("(max-width: 460px)").matches;

      let currentUrl = null;
      let currentMode = null;
      const loadedTabs = new Set();

      const createIframe = (src, options = {}) => {
        const iframe = document.createElement("iframe");

        iframe.src = src;
        iframe.width = "100%";
        iframe.height = options.height || "700";
        iframe.frameBorder = "0";
        iframe.loading = "lazy";

        if (options.allow) iframe.allow = options.allow;

        return iframe;
      };

      function openViewer(url) {
        const viewerPage = document.getElementById("offer-viewer-page");
        const grid = document.querySelectorAll(".offers-grid");
        const pres = document.querySelectorAll(".offers_pres");
        const desc = document.querySelectorAll(".offers_desc");
        const medias = document.getElementById("medias-grid");
        const presentation = document.getElementById("presentation");
        const container = document.getElementById("iframe-container");
        const Footer = document.getElementById("Block");

        if (!viewerPage || !grid || !container) return;

        currentUrl = url;

        container.innerHTML = "";
        container.appendChild(createIframe(url, { height: "1000vh" }));
        presentation.style.display = "none";
        grid.forEach((elements) => {
          elements.style.display = "none";
        });
        pres.forEach((elements) => {
          elements.style.display = "none";
        });
        desc.forEach((elements) => {
          elements.style.display = "none";
        });
        medias.style.display = "none";
        viewerPage.classList.remove("hidden");
        Footer.style.display = "none";
      }

      function closeViewer() {
        const viewerPage = document.getElementById("offer-viewer-page");
        const grid = document.querySelectorAll(".offers-grid");
        const pres = document.querySelectorAll(".offers_pres");
        const desc = document.querySelectorAll(".offers_desc");
        const medias = document.getElementById("medias-grid");
        const presentation = document.getElementById("presentation");
        const container = document.getElementById("iframe-container");
        const Footer = document.getElementById("Block");

        if (!viewerPage || !grid || !container) return;

        container.innerHTML = "";

        viewerPage.classList.add("hidden");
        presentation.style.display = "block";
        grid.forEach((elements) => {
          elements.style.display = "grid";
        });
        pres.forEach((elements) => {
          elements.style.display = "block";
        });
        desc.forEach((elements) => {
          elements.style.display = "block";
        });
        medias.style.display = "grid";
        Footer.style.display = "flex";
      }

      async function getRevTooUrl() {
        const token = await user.getIdToken();
        const res = await fetch(`${API_BASE_URL}/REVTOOHASH`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error("REVTOO request failed");

        const data = await res.json();
        return data.url;
      }

      async function loadRevToo(container) {
        if (!container) return;

        try {
          const url = await getRevTooUrl();

          container.innerHTML = "";
          container.appendChild(
            createIframe(url.toString(), {
              allow: "camera; microphone; unload",
            }),
          );

          loadinggif?.style && (loadinggif.style.display = "none");
        } catch (err) {
          console.error("REVTOO error:", err);
        }
      }

      async function getCPXUrl() {
        const token = await user.getIdToken();
        const res = await fetch(`${API_BASE_URL}/CPXHASH`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error("CPX request failed");

        const data = await res.json();
        return data.iframeUrl;
      }

      async function loadCPX(container) {
        if (!container) return;

        try {
          const url = await getCPXUrl();

          container.innerHTML = "";
          container.appendChild(
            createIframe(url.toString(), { allow: "camera; microphone" }),
          );

          loadinggif?.style && (loadinggif.style.display = "none");
        } catch (err) {
          console.error("CPX error:", err);
        }
      }

      async function getTimeWallUrl() {
        const token = await user.getIdToken();
        const res = await fetch(`${API_BASE_URL}/timewallhash`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error("TimeWall request failed");

        const data = await res.json();
        return data.url;
      }

      async function loadTimeWall(container) {
        if (!container) return;

        container.innerHTML = "";

        const url = await getTimeWallUrl();

        container.appendChild(
          createIframe(url.toString(), {
            allow: "encrypted-media; accelerometer; gyroscope;",
          }),
        );
      }

      async function getTheoremUrl() {
        const token = await user.getIdToken();
        const res = await fetch(`${API_BASE_URL}/api/offer-url/theorem`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        return data.url;
      }

      async function loadTheoremReach(container) {
        if (!container) return;

        container.innerHTML = "";

        const url = await getTheoremUrl();

        container.appendChild(
          createIframe(url.toString(), {
            allow:
              "accelerometer; gyroscope; magnetometer; camera; microphone; unload;",
          }),
        );
      }

      async function getLootablyUrl() {
        const token = await user.getIdToken();
        const res = await fetch(`${API_BASE_URL}/LOOTABLYHASH`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        return data.url;
      }

      async function loadLootably(container) {
        if (!container) return;

        container.innerHTML = "";

        const url = await getLootablyUrl();

        container.appendChild(
          createIframe(url.toString(), {
            allow:
              "accelerometer; gyroscope; magnetometer; camera; microphone; unload; encrypted-media;",
          }),
        );
      }

      function initMobileOffers() {
        const grid = document.querySelectorAll(".offers-grid");
        if (grid) {
          grid.forEach((element) => {
            element.removeEventListener("click", handleOfferClick);
            element.addEventListener("click", handleOfferClick);
          });
        }
        const medias_grid = document.getElementById("medias-grid");
        if (medias_grid) {
          const mediaClickHandler = handleImgClick(".media_img");

          medias_grid.removeEventListener("click", mediaClickHandler);
          medias_grid.addEventListener("click", mediaClickHandler);
        }
      }

      async function handleOfferClick(e) {
        const card = e.target.closest(".offer-card");
        if (!card) return;

        const type = card.dataset.offer;

        try {
          let url = null;

          if (type === "cpx") {
            url = await getCPXUrl();
          } else if (type === "timewall") {
            url = await getTimeWallUrl();
          } else if (type === "theorem") {
            url = await getTheoremUrl();
          } else if (type === "lootably") {
            url = await getLootablyUrl();
          } else if (type === "revtoo") {
            url = await getRevTooUrl();
          }

          if (url) openViewer(url);
        } catch (err) {
          console.error("Mobile offer error:", err);
        }
      }

      function loadDesktopOffers() {
        loadTabOffer("cpx");

        document.querySelectorAll(".tab-btn").forEach((tab) => {
          tab.addEventListener("click", () => {
            loadTabOffer(tab.dataset.tab);
          });
        });

        const deskmedia_grid = document.getElementById("deskmedia-grid");
        if (deskmedia_grid) {
          const mediaClickHandler = handleImgClick(".Desk_media_img");

          deskmedia_grid.removeEventListener("click", mediaClickHandler);
          deskmedia_grid.addEventListener("click", mediaClickHandler);
        }
      }

      async function loadTabOffer(tabName) {
        if (loadedTabs.has(tabName)) return;
        loadedTabs.add(tabName);

        if (tabName === "cpx") {
          await loadCPX(document.getElementById("offerwall1"));
        } else if (tabName === "revtoo") {
          await loadRevToo(document.getElementById("revtoo-container"));
        } else if (tabName === "timewall") {
          await loadTimeWall(document.getElementById("timewall-container"));
        } else if (tabName === "theoremreach") {
          await loadTheoremReach(document.getElementById("theoremecontainer"));
        } else if (tabName === "lootably") {
          await loadLootably(document.getElementById("lootablycontainer"));
        }
      }

      function initOffers() {
        const mobile = isMobile();

        if (mobile === currentMode) return;
        currentMode = mobile;

        document.querySelectorAll("iframe").forEach((i) => {
          if (!i.closest(".trustpilot-widget")) {
            i.remove();
          }
        });
        loadedTabs.clear();

        if (mobile) {
          initMobileOffers();
        } else {
          loadDesktopOffers();
        }
      }

      function handleImgClick(selector) {
        return async function (e) {
          const card = e.target.closest(selector);
          if (!card) return;

          const type = card.dataset.link;
          if (!type) return;

          try {
            const token = await user.getIdToken();

            await fetch(`${API_BASE_URL}/mediaCheck`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + token,
              },
              body: JSON.stringify({ type }),
            });
          } catch (err) {
            console.error(err);
          }
        };
      }

      async function LoadStats() {
        if (!StatsContainer) return;

        try {
          const token = await user.getIdToken();
          const res = await fetch(`${API_BASE_URL}/api/GetTandW`, {
            method: "POST",
            headers: { Authorization: "Bearer " + token },
          });
          if (!res.ok) throw new Error(`Erreur ${res.status}`);

          const { AllStats } = await res.json();
          StatsContainer.replaceChildren();

          AllStats.forEach((event) => {
            const item = document.createElement("div");
            item.classList.add("stat-item", event.type);

            if (event.url) {
              const img = document.createElement("img");
              img.src = event.url;
              img.alt = "";
              item.appendChild(img);
            }

            let label = "";

            if (event.type === "withdraw") {
              label = "effectué un retrait";
            } else if (event.type === "transaction") {
              label = "complétée une offre";
            }

            const title = document.createElement("div");
            title.classList.add("stat-title");
            title.textContent = `${event.username} à ${label}`;

            const value = document.createElement("div");
            value.classList.add("stat-value");
            value.textContent = `Montant: ${event.amount || event.currentAmount}`;
            const dateEl = document.createElement("div");
            dateEl.classList.add("stat-date");
            const date = new Date(event.date).toLocaleDateString("fr-FR");
            dateEl.textContent = `${date}`;
            const text_container = document.createElement("div");
            text_container.classList.add("stat-text-container");
            text_container.append(title, value, dateEl);

            item.append(text_container);
            StatsContainer.appendChild(item);
          });
        } catch (err) {
          console.error(err);
          StatsContainer.textContent = "Impossible de charger l'historique.";
        }
      }

      document
        .getElementById("back-btn")
        ?.addEventListener("click", closeViewer);

      document.getElementById("open-btn")?.addEventListener("click", () => {
        if (currentUrl) window.open(currentUrl, "_blank");
      });

      LoadStats();
      initOffers();
      let resizeTimeout;

      window.addEventListener("resize", () => {
        clearTimeout(resizeTimeout);

        resizeTimeout = setTimeout(() => {
          initOffers();
        }, 150);
      });
    }
  });
});

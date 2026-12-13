document.addEventListener("DOMContentLoaded", async () => {
  let evtSource;
  let lastCount = null;
  let lastRobux = null;
  let lastWithdraws = null;

  const switch2 = document.getElementById("drawer-disabled");
  const title = document.getElementById("Titre");
  const content = document.getElementById("Contenu");
  const MessgaeDis = document.getElementById("messageDis");
  const distitre = document.getElementById("distitre");
  const discontexte = document.getElementById("discontexte");
  const messageContainer = document.getElementById("message-dis-container");
  const countmember = document.getElementById("countmember");
  const robuxnumber = document.getElementById("robuxnumber");
  const withdrawsnumber = document.getElementById("withdrawsnumber");
  const deconnexionbtn = document.getElementById("a");
  const backbtn = document.getElementById("b");

  async function LoadMessage() {
    if (evtSource) evtSource.close();

    if (MessgaeDis || switch2 || countmember) {
      evtSource = new EventSource(`${API_BASE_URL}/discord/getannounce`);

      evtSource.onmessage = (event) => {
        const data = JSON.parse(event.data);

        // =========================
        // COUNT
        // =========================

        if (countmember && data.count != null) {
          const newCount = String(data.count);
          const newRobux = String(data.Robux);
          const newWithdraws = String(data.Withdraws);

          // COUNT
          if (newCount !== lastCount) {
            lastCount = newCount;

            countmember.dataset.value = newCount;

            requestAnimationFrame(() => {
              const rect = countmember.getBoundingClientRect();

              const inView = rect.top < window.innerHeight && rect.bottom > 0;

              if (inView) {
                scrambleText(countmember, newCount);
              } else {
                countmember.textContent = newCount;
              }
            });
          }

          // ROBUX
          if (newRobux !== lastRobux) {
            lastRobux = newRobux;

            robuxnumber.dataset.value = newRobux;

            requestAnimationFrame(() => {
              const rect2 = robuxnumber.getBoundingClientRect();

              const inView2 =
                rect2.top < window.innerHeight && rect2.bottom > 0;

              if (inView2) {
                scrambleText(robuxnumber, newRobux);
              } else {
                robuxnumber.textContent = newRobux;
              }
            });
          }

          if (newWithdraws !== lastWithdraws) {
            lastWithdraws = newWithdraws;

            withdrawsnumber.dataset.value = newWithdraws;

            requestAnimationFrame(() => {
              const rect3 = withdrawsnumber.getBoundingClientRect();

              const inView3 =
                rect3.top < window.innerHeight && rect3.bottom > 0;

              if (inView3) {
                scrambleText(withdrawsnumber, newWithdraws);
              } else {
                withdrawsnumber.textContent = newWithdraws;
              }
            });
          }
        }

        // =========================
        // MESSAGE
        // =========================

        if (messageContainer) {
          messageContainer.style.display = data.messageEnabled
            ? "flex"
            : "none";
        }

        if (switch2) {
          switch2.checked = !!data.messageEnabled;
        }

        if (title) {
          title.value = data.Titre || "";
        }

        if (content) {
          content.innerHTML = DOMPurify.sanitize(data.Contexte || "");
        }

        if (distitre) {
          distitre.textContent = data.Titre || "";
        }

        if (discontexte) {
          discontexte.innerHTML = DOMPurify.sanitize(data.Contexte || "");
        }
      };

      evtSource.onerror = () => {
        console.warn("SSE reconnecting...");
      };
    }
  }

  function scrambleText(el, finalText, duration = 1000) {
    const chars = "0123456789";
    const start = performance.now();

    function update(now) {
      const progress = (now - start) / duration;

      let output = "";

      for (let i = 0; i < finalText.length; i++) {
        const revealPoint = (i + 1) / finalText.length;

        if (progress >= revealPoint) {
          output += finalText[i];
        } else {
          output += chars[Math.floor(Math.random() * chars.length)];
        }
      }

      el.textContent = output;

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = finalText;
      }
    }

    requestAnimationFrame(update);
  }

  const el = document.querySelectorAll(".fade-in");

  const observer2 = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
        } else {
          // hors écran → disparition
          entry.target.classList.remove("show");
        }
      });
    },
    {
      threshold: 0.2, // déclenche quand 20% visible
    },
  );

  el.forEach((el) => observer2.observe(el));

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          scrambleText(entry.target, entry.target.dataset.value);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 },
  );

  if (countmember) {
    withdrawsnumber.dataset.value = withdrawsnumber.textContent;
    robuxnumber.dataset.value = robuxnumber.textContent;
    countmember.dataset.value = countmember.textContent;
    observer.observe(robuxnumber);
    observer.observe(countmember);
    observer.observe(withdrawsnumber);
  }

  if (deconnexionbtn) {
    deconnexionbtn.addEventListener("click", () => {
      auth.signOut().then(() => {
        window.location.reload();
      });
    });
  }

  if (backbtn) {
    backbtn.addEventListener("click", () => {
      warn.style.display = "none";
    });
  }

  await LoadMessage();
});

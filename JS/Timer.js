// Prochain Noël : le 25 décembre à minuit, heure locale.
const fields = {
  days: document.querySelector("#days"),
  hours: document.querySelector("#hours"),
  minutes: document.querySelector("#minutes"),
  seconds: document.querySelector("#seconds"),
};

function getNextChristmas(now) {
  let year = now.getFullYear();
  let christmas = new Date(year, 11, 1, 0, 0, 0);
  if (now >= christmas) christmas = new Date(year + 1, 11, 25, 0, 0, 0);
  return christmas;
}

function updateCountdown() {
  const now = new Date();
  const target = getNextChristmas(now);
  let remaining = Math.max(0, target.getTime() - now.getTime());
  const units = [
    ["days", 86_400_000],
    ["hours", 3_600_000],
    ["minutes", 60_000],
    ["seconds", 1_000],
  ];
  for (const [name, size] of units) {
    const value = Math.floor(remaining / size);
    fields[name].textContent = String(value).padStart(2, "0");
    remaining %= size;
  }
}

updateCountdown();
setInterval(updateCountdown, 1000);
(() => {
  "use strict";
  const installButton = document.getElementById("installApp");
  const connectionStatus = document.getElementById("connectionStatus");
  let installPrompt = null;

  function updateConnection() {
    if (!connectionStatus) return;
    const offline = !navigator.onLine;
    connectionStatus.textContent = offline ? "OFFLINE READY" : "ONLINE";
    connectionStatus.classList.toggle("is-offline", offline);
    connectionStatus.setAttribute("aria-label", offline ? "Offline mode; cached game may be available" : "Online");
  }

  window.addEventListener("online", updateConnection);
  window.addEventListener("offline", updateConnection);
  updateConnection();

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    if (installButton) installButton.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    if (installButton) {
      installButton.hidden = true;
      installButton.textContent = "INSTALLED";
    }
  });

  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === "accepted") installButton.hidden = true;
      installPrompt = null;
    });
  }

  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
        if (connectionStatus) connectionStatus.title = "Offline support could not be enabled in this browser session.";
      });
    }, { once: true });
  }
})();

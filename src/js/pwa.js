let installPrompt = null;

export function initPWA(showInstallGuide) {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
  });

  document.querySelectorAll(".install-button").forEach((button) => {
    button.addEventListener("click", async () => {
      if (installPrompt) {
        installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
      } else {
        showInstallGuide();
      }
    });
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
  updateNetworkStatus();
}

export function updateNetworkStatus() {
  const status = document.querySelector("#online-status");
  if (!status) return;
  const online = navigator.onLine;
  status.classList.toggle("offline", !online);
  status.querySelector("b").textContent = online ? "Online" : "Offline";
}

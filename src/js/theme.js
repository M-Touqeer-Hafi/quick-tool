import { getStored, setStored } from "./storage.js";

export function initTheme() {
  const saved = getStored("quicktools-theme", "dark");
  document.documentElement.dataset.theme = saved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", saved === "dark" ? "#090b10" : "#f5f6fa");
}

export function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  setStored("quicktools-theme", next);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#090b10" : "#f5f6fa");
}

import "../css/main.css";
import "../css/components.css";
import "../css/dashboard.css";
import "../css/responsive.css";
import QRCode from "qrcode";
import { getStored, setStored } from "./storage.js";
import { initTheme, toggleTheme } from "./theme.js";
import { initPWA } from "./pwa.js";

const tools = [
  { id:"qr", name:"QR Code Generator", category:"Generators", icon:"▦", color:"purple", description:"Generate QR codes", featured:true },
  { id:"word", name:"Word & Character Counter", category:"Text Tools", icon:"Aa", color:"blue", description:"Analyze text live", featured:true },
  { id:"case", name:"Case Converter", category:"Text Tools", icon:"Aↄ", color:"purple", description:"Change text casing", featured:true },
  { id:"json", name:"JSON Formatter", category:"Developer Tools", icon:"{ }", color:"green", description:"Format and validate JSON", featured:true },
  { id:"base64", name:"Base64 Encoder", category:"Developer Tools", icon:"64", color:"blue", description:"Encode or decode Base64" },
  { id:"url", name:"URL Encoder", category:"Developer Tools", icon:"%", color:"purple", description:"Encode or decode URLs" },
  { id:"duplicates", name:"Duplicate Line Remover", category:"Text Tools", icon:"≡", color:"orange", description:"Clean repeated lines" },
  { id:"whitespace", name:"Whitespace Cleaner", category:"Text Tools", icon:"⌁", color:"pink", description:"Remove extra spacing" },
  { id:"color", name:"Color & Contrast", category:"Design Tools", icon:"◉", color:"pink", description:"Check readable colors" },
  { id:"unit", name:"Unit Converter", category:"Calculators", icon:"⇄", color:"green", description:"Convert common units" },
  { id:"password", name:"Password Generator", category:"Generators", icon:"✦", color:"orange", description:"Create secure passwords" },
  { id:"percentage", name:"Percentage Calculator", category:"Calculators", icon:"%", color:"blue", description:"Calculate percentages" },
  { id:"uuid", name:"UUID Generator", category:"Generators", icon:"#", color:"purple", description:"Create unique IDs" },
  { id:"lorem", name:"Lorem Ipsum", category:"Generators", icon:"¶", color:"green", description:"Generate placeholder text" }
];

let favorites = getStored("quicktools-favorites", []);
let recent = getStored("quicktools-recent", []);
let currentView = "overview";
let currentCategory = null;

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]);

function toast(message) {
  const region = $("#toast-region");
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  region.appendChild(item);
  setTimeout(() => item.remove(), 2800);
}

async function copyText(text) {
  if (!text) return toast("Nothing to copy");
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  toast("Copied to clipboard");
}

function openWorkspace(view="overview", category=null, toolId=null) {
  $("#landing-page").hidden = true;
  $("#landing-nav").hidden = true;
  $("#workspace").hidden = false;
  window.scrollTo({ top:0, behavior:"instant" });
  renderWorkspace(view, category, toolId);
}

function renderLandingTools() {
  const container = $("#landing-tools");
  container.innerHTML = tools.filter((tool) => tool.featured).map((tool) => `
    <button class="landing-tool-card" type="button" data-tool="${tool.id}">
      <span class="tool-icon ${tool.color}">${tool.icon}</span>
      <strong>${tool.name}</strong>
      <small>${tool.description}</small>
      <span class="tool-card-arrow">→</span>
    </button>
  `).join("");
  $$(".landing-tool-card", container).forEach((card) => card.addEventListener("click", () => openWorkspace("tool", null, card.dataset.tool)));
}

function toolCard(tool) {
  const active = favorites.includes(tool.id);
  return `
    <article class="tool-card" role="button" tabindex="0" data-tool="${tool.id}">
      <button class="favorite-button ${active ? "active" : ""}" type="button" data-favorite="${tool.id}" aria-label="${active ? "Remove from" : "Add to"} favorites">${active ? "♥" : "♡"}</button>
      <span class="tool-icon ${tool.color}">${tool.icon}</span>
      <strong>${tool.name}</strong>
      <small>${tool.description}</small>
    </article>
  `;
}

function renderWorkspace(view=currentView, category=currentCategory, toolId=null) {
  currentView = view;
  currentCategory = category;
  $$(".side-link").forEach((link) => link.classList.toggle("active",
    (link.dataset.view && link.dataset.view === view) ||
    (link.dataset.category && link.dataset.category === category)));
  $$(".mobile-bottom-nav button").forEach((link) => link.classList.toggle("active", link.dataset.view === view));
  $("#sidebar").classList.remove("open");

  if (view === "tool" && toolId) {
    openTool(toolId);
    return;
  }

  const content = $("#app-content");
  if (view === "settings") {
    content.innerHTML = renderSettings();
    bindSettings();
    return;
  }

  let filtered = tools;
  let title = "Good morning";
  let subtitle = "Welcome back";
  if (view === "all") { title = "All tools"; subtitle = "Browse every utility"; }
  if (view === "favorites") { title = "Favorites"; subtitle = "Your most-used tools"; filtered = tools.filter((tool) => favorites.includes(tool.id)); }
  if (view === "recent") { title = "Recent"; subtitle = "Recently opened tools"; filtered = recent.map((id) => tools.find((tool) => tool.id === id)).filter(Boolean); }
  if (category) { title = category; subtitle = "Tools in this category"; filtered = tools.filter((tool) => tool.category === category); }
  if (view === "search") filtered = tools;

  if (view === "overview") {
    content.innerHTML = `
      <div class="dashboard-overview">
        <div class="page-heading"><div><h1>Welcome back</h1><p>Good morning. What would you like to work on?</p></div><div class="date-pill">${new Date().toLocaleDateFormat ? "" : new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"})}</div></div>
        <div class="stats-grid">
          <div class="stat-card"><span class="stat-icon violet">▦</span><div><strong>${tools.length}</strong><small>Available tools</small></div></div>
          <div class="stat-card"><span class="stat-icon blue">♡</span><div><strong>${favorites.length}</strong><small>Favorites saved</small></div></div>
          <div class="stat-card"><span class="stat-icon green">✓</span><div><strong id="overview-network">${navigator.onLine ? "Ready" : "Offline"}</strong><small>App status</small></div></div>
        </div>
        <div class="section-block"><div class="section-block-heading"><h2>Frequently used</h2><button type="button" data-view-link="all">View all →</button></div><div class="tool-grid">${tools.filter((tool)=>tool.featured).slice(0,4).map(toolCard).join("")}</div></div>
        <div class="section-block"><div class="section-block-heading"><h2>Browse categories</h2></div><div class="category-overview-grid">${["Text Tools","Developer Tools","Design Tools","Calculators","Generators"].map((name)=>{
          const data = tools.find((t)=>t.category===name);
          return `<button type="button" class="category-card" data-category="${name}"><span class="category-icon ${data.color}">${data.icon}</span><strong>${name}</strong><small>${tools.filter((t)=>t.category===name).length} tools</small></button>`;
        }).join("")}</div></div>
        ${favorites.length ? `<div class="section-block"><div class="section-block-heading"><h2>Favorite tools</h2><button type="button" data-view-link="favorites">View all →</button></div><div class="tool-grid">${tools.filter((tool)=>favorites.includes(tool.id)).map(toolCard).join("")}</div></div>` : ""}
      </div>`;
  } else if (view === "recent" && filtered.length === 0) {
    content.innerHTML = `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div></div><div class="empty-state"><div><span>◷</span><strong>No recent tools</strong><p>Tools you open will appear here.</p></div></div>`;
  } else if (view === "favorites" && filtered.length === 0) {
    content.innerHTML = `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div></div><div class="empty-state"><div><span>♡</span><strong>No favorites yet</strong><p>Add tools using the heart button.</p></div></div>`;
  } else {
    content.innerHTML = `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div></div><div class="tool-grid">${filtered.map(toolCard).join("")}</div>`;
  }
  bindToolCards(content);
}

function bindToolCards(root) {
  $$("[data-tool]", root).forEach((card) => {
    card.addEventListener("click", (event) => {
      if (event.target.closest("[data-favorite]")) return;
      openTool(card.dataset.tool);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openTool(card.dataset.tool);
      }
    });
  });
  $$("[data-favorite]", root).forEach((button) => button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFavorite(button.dataset.favorite);
  }));
  $$("[data-category]", root).forEach((card) => card.addEventListener("click", () => renderWorkspace("category", card.dataset.category)));
  $$("[data-view-link]", root).forEach((button) => button.addEventListener("click", () => renderWorkspace(button.dataset.viewLink)));
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((value) => value !== id);
    toast("Removed from favorites");
  } else {
    favorites.push(id);
    toast("Added to favorites");
  }
  setStored("quicktools-favorites", favorites);
  renderWorkspace(currentView, currentCategory);
}

function openTool(id) {
  const tool = tools.find((item) => item.id === id);
  if (!tool) return;
  if (!recent.includes(id)) recent.unshift(id);
  recent = recent.slice(0,10);
  setStored("quicktools-recent", recent);
  currentView = "tool";
  const content = $("#app-content");
  content.innerHTML = `
    <div class="tool-workspace">
      <div class="tool-header">
        <button class="icon-button back-button" type="button" aria-label="Go back" data-back>←</button>
        <span class="tool-icon ${tool.color}">${tool.icon}</span>
        <div><h1>${tool.name}</h1><p>${tool.category}</p></div>
      </div>
      ${renderTool(tool)}
    </div>`;
  $("[data-back]", content).addEventListener("click", () => renderWorkspace("overview"));
  initTool(tool);
}

function renderTool(tool) {
  switch (tool.id) {
    case "qr": return `<div class="tool-panel qr-layout"><div><div class="field"><label for="qr-text">Text or URL</label><textarea id="qr-text" class="input" placeholder="https://example.com"></textarea></div><div class="field"><label for="qr-size">Size</label><select id="qr-size" class="input"><option value="128">128 × 128</option><option value="256" selected>256 × 256</option><option value="512">512 × 512</option></select></div><div class="tool-actions"><button class="button button-primary" id="qr-clear" type="button">Clear</button><button class="button button-secondary" id="qr-download" type="button">Download PNG</button></div></div><div class="qr-preview empty" id="qr-preview">Enter text to preview</div></div>`;
    case "word": return `<div class="tool-panel"><div class="field"><label for="word-input">Text</label><textarea id="word-input" class="input" placeholder="Start typing or paste text..."></textarea></div><div class="metric-grid"><div class="metric"><strong id="word-count">0</strong><small>Words</small></div><div class="metric"><strong id="char-count">0</strong><small>Characters</small></div><div class="metric"><strong id="char-nospace">0</strong><small>No spaces</small></div><div class="metric"><strong id="sentence-count">0</strong><small>Sentences</small></div><div class="metric"><strong id="paragraph-count">0</strong><small>Paragraphs</small></div></div><div class="tool-actions" style="margin-top:14px"><button class="button button-primary" id="word-copy" type="button">Copy text</button><button class="button button-secondary" id="word-clear" type="button">Clear</button></div></div>`;
    case "case": return `<div class="tool-panel"><div class="field"><label for="case-input">Text</label><textarea id="case-input" class="input" placeholder="Enter text..."></textarea></div><div class="field"><label for="case-output">Converted text</label><textarea id="case-output" class="input" readonly></textarea></div><div class="tool-actions"><button class="button button-primary" data-case="upper" type="button">UPPERCASE</button><button class="button button-primary" data-case="lower" type="button">lowercase</button><button class="button button-secondary" data-case="title" type="button">Title Case</button><button class="button button-secondary" data-case="sentence" type="button">Sentence case</button><button class="button button-secondary" id="case-copy" type="button">Copy</button><button class="button button-secondary" id="case-clear" type="button">Clear</button></div></div>`;
    case "json": return `<div class="tool-panel"><div class="two-column"><div class="field"><label for="json-input">JSON input</label><textarea id="json-input" class="input code-output" placeholder='{"name":"QuickTools"}'></textarea></div><div class="field"><label for="json-output">Result</label><textarea id="json-output" class="input code-output" readonly></textarea></div></div><div id="json-status" class="result-box" style="min-height:44px;margin-bottom:12px">Waiting for input</div><div class="tool-actions"><button class="button button-primary" data-json="format" type="button">Format</button><button class="button button-secondary" data-json="validate" type="button">Validate</button><button class="button button-secondary" data-json="minify" type="button">Minify</button><button class="button button-secondary" id="json-copy" type="button">Copy</button><button class="button button-secondary" id="json-clear" type="button">Clear</button></div></div>`;
    case "base64": return encodingPanel("Base64");
    case "url": return encodingPanel("URL");
    case "duplicates": return `<div class="tool-panel"><div class="two-column"><div class="field"><label for="duplicate-input">Original lines</label><textarea id="duplicate-input" class="input" placeholder="One&#10;Two&#10;One"></textarea></div><div class="field"><label for="duplicate-output">Cleaned lines</label><textarea id="duplicate-output" class="input" readonly></textarea></div></div><div class="tool-actions"><button class="button button-primary" id="duplicate-run" type="button">Remove duplicates</button><button class="button button-secondary" id="duplicate-copy" type="button">Copy result</button><button class="button button-secondary" id="duplicate-clear" type="button">Clear</button></div></div>`;
    case "whitespace": return `<div class="tool-panel"><div class="two-column"><div class="field"><label for="white-input">Original text</label><textarea id="white-input" class="input"></textarea></div><div class="field"><label for="white-output">Cleaned text</label><textarea id="white-output" class="input" readonly></textarea></div></div><div class="check-row" style="margin-bottom:14px"><label><input type="checkbox" id="white-spaces" checked /> Extra spaces</label><label><input type="checkbox" id="white-lines" checked /> Extra blank lines</label><label><input type="checkbox" id="white-trim" checked /> Trim lines</label></div><div class="tool-actions"><button class="button button-primary" id="white-run" type="button">Clean text</button><button class="button button-secondary" id="white-copy" type="button">Copy</button><button class="button button-secondary" id="white-clear" type="button">Clear</button></div></div>`;
    case "color": return renderColorPanel();
    case "unit": return renderUnitPanel();
    case "password": return `<div class="tool-panel"><div class="field"><label for="password-output">Generated password</label><div class="result-box password-output" id="password-output">Generate a password</div></div><div class="field range-row"><div><label class="field-label" for="password-length">Length</label><input id="password-length" type="range" min="6" max="64" value="16" /></div><input id="password-length-value" class="input" type="number" min="6" max="64" value="16" /></div><div class="check-row" style="margin-bottom:14px"><label><input type="checkbox" id="password-upper" checked /> Uppercase</label><label><input type="checkbox" id="password-lower" checked /> Lowercase</label><label><input type="checkbox" id="password-number" checked /> Numbers</label><label><input type="checkbox" id="password-symbol" checked /> Symbols</label></div><div class="tool-actions"><button class="button button-primary" id="password-generate" type="button">Generate</button><button class="button button-secondary" id="password-copy" type="button">Copy</button></div></div>`;
    case "percentage": return renderPercentagePanel();
    case "uuid": return `<div class="tool-panel"><div class="field"><label for="uuid-count">Number of UUIDs</label><input id="uuid-count" class="input" type="number" min="1" max="50" value="5" /></div><div class="uuid-list" id="uuid-list"></div><div class="tool-actions" style="margin-top:14px"><button class="button button-primary" id="uuid-generate" type="button">Generate</button><button class="button button-secondary" id="uuid-copy" type="button">Copy all</button><button class="button button-secondary" id="uuid-clear" type="button">Clear</button></div></div>`;
    case "lorem": return `<div class="tool-panel"><div class="two-column"><div class="field"><label for="lorem-paragraphs">Paragraphs</label><input id="lorem-paragraphs" class="input" type="number" min="1" max="20" value="3" /></div><div class="field"><label for="lorem-sentences">Sentences per paragraph</label><input id="lorem-sentences" class="input" type="number" min="1" max="20" value="4" /></div></div><div class="field"><label for="lorem-output">Generated text</label><textarea id="lorem-output" class="input" readonly></textarea></div><div class="tool-actions"><button class="button button-primary" id="lorem-generate" type="button">Generate</button><button class="button button-secondary" id="lorem-copy" type="button">Copy</button><button class="button button-secondary" id="lorem-clear" type="button">Clear</button></div></div>`;
  }
}

function encodingPanel(type) {
  return `<div class="tool-panel"><div class="two-column"><div class="field"><label for="encode-input">${type} input</label><textarea id="encode-input" class="input" placeholder="Enter text..."></textarea></div><div class="field"><label for="encode-output">Result</label><textarea id="encode-output" class="input" readonly></textarea></div></div><div id="encode-status" class="result-box" style="min-height:44px;margin-bottom:12px">Ready</div><div class="tool-actions"><button class="button button-primary" data-encode="encode" type="button">Encode</button><button class="button button-secondary" data-encode="decode" type="button">Decode</button><button class="button button-secondary" id="encode-copy" type="button">Copy</button><button class="button button-secondary" id="encode-clear" type="button">Clear</button></div></div>`;
}

function renderColorPanel() {
  return `<div class="tool-panel"><div class="two-column"><div><div class="contrast-preview" id="contrast-preview">Preview text</div><div class="color-swatch-row"><input id="color-picker" type="color" class="color-swatch" value="#6965ff" /><div class="field" style="margin:0"><label for="color-hex">Foreground / text</label><input id="color-hex" class="input" value="#6965ff" /></div></div></div><div><div class="field"><label for="background-color">Background</label><input id="background-color" class="input" type="color" value="#090b10" /></div><div class="field"><label>Values</label><div class="result-box" id="color-values"></div></div><div class="field"><label>Contrast result</label><div class="result-box" id="contrast-result"></div></div></div></div><div class="tool-actions"><button class="button button-secondary" id="color-copy" type="button">Copy HEX</button></div></div>`;
}

function renderUnitPanel() {
  return `<div class="tool-panel"><div class="two-column"><div class="field"><label for="unit-type">Category</label><select id="unit-type" class="input"><option value="length">Length</option><option value="weight">Weight</option><option value="temperature">Temperature</option></select></div><div class="field"><label for="unit-value">Value</label><input id="unit-value" class="input" type="number" value="1" /></div></div><div class="two-column"><div class="field"><label for="unit-from">From</label><select id="unit-from" class="input"></select></div><div class="field"><label for="unit-to">To</label><select id="unit-to" class="input"></select></div></div><div class="field"><label>Result</label><div class="result-box" id="unit-result"></div></div></div>`;
}

function renderPercentagePanel() {
  return `<div class="tool-panel"><div class="field"><label for="percentage-mode">Calculation</label><select id="percentage-mode" class="input"><option value="percentOf">What is X% of Y?</option><option value="ofWhat">X is what % of Y?</option><option value="increase">Percentage increase</option><option value="decrease">Percentage decrease</option></select></div><div class="two-column"><div class="field"><label for="percentage-a">First value</label><input id="percentage-a" class="input" type="number" value="15" /></div><div class="field"><label for="percentage-b">Second value</label><input id="percentage-b" class="input" type="number" value="200" /></div></div><div class="field"><label>Result</label><div class="result-box" id="percentage-result"></div></div></div>`;
}

function renderSettings() {
  return `<div class="page-heading"><div><h1>Settings</h1><p>Personalize and manage QuickTools</p></div></div><div class="settings-grid"><div class="setting-card"><h3>Appearance</h3><p>Switch between dark and light themes.</p><button class="button button-secondary settings-theme" type="button">Toggle theme</button></div><div class="setting-card"><h3>Recent history</h3><p>Clear the list of recently opened tools.</p><button class="button button-secondary" id="clear-history" type="button">Clear recent history</button></div><div class="setting-card"><h3>Install app</h3><p>Install QuickTools for a standalone, app-like experience.</p><button class="button button-secondary install-button" type="button">Install app</button></div><div class="setting-card"><h3>Privacy</h3><p>Tool inputs are processed locally. Favorites and recent tool names are saved only on this device.</p></div></div>`;
}

function bindSettings() {
  $(".settings-theme")?.addEventListener("click", toggleTheme);
  $("#clear-history")?.addEventListener("click", () => {
    recent = [];
    setStored("quicktools-recent", recent);
    toast("Recent history cleared");
  });
  $$(".settings-grid .install-button").forEach((button) => button.addEventListener("click", showInstallGuide));
}

function showInstallGuide() {
  const dialog = $("#install-dialog");
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
  $("#install-message").textContent = isStandalone
    ? "QuickTools is already installed or running in app mode."
    : "Use your browser menu and choose “Install app” or “Add to Home Screen.”";
  dialog.showModal();
}

function initTool(tool) {
  switch (tool.id) {
    case "qr": initQR(); break;
    case "word": initWordCounter(); break;
    case "case": initCaseConverter(); break;
    case "json": initJSON(); break;
    case "base64":
    case "url": initEncoding(tool.id); break;
    case "duplicates": initDuplicates(); break;
    case "whitespace": initWhitespace(); break;
    case "color": initColor(); break;
    case "unit": initUnitConverter(); break;
    case "password": initPassword(); break;
    case "percentage": initPercentage(); break;
    case "uuid": initUUID(); break;
    case "lorem": initLorem(); break;
  }
}

function initQR() {
  const input = $("#qr-text");
  const size = $("#qr-size");
  const preview = $("#qr-preview");
  let canvas;
  const render = async () => {
    if (!input.value.trim()) {
      preview.className = "qr-preview empty";
      preview.textContent = "Enter text to preview";
      canvas = null;
      return;
    }
    preview.className = "qr-preview";
    preview.innerHTML = "";
    canvas = document.createElement("canvas");
    preview.appendChild(canvas);
    try {
      await QRCode.toCanvas(canvas, input.value, { width:Number(size.value), margin:2, color:{dark:"#111827",light:"#ffffff"} });
    } catch {
      preview.textContent = "Could not generate this QR code";
    }
  };
  input.addEventListener("input", render);
  size.addEventListener("change", render);
  $("#qr-clear").addEventListener("click", () => { input.value = ""; render(); });
  $("#qr-download").addEventListener("click", () => {
    if (!canvas) return toast("Enter text first");
    const link = document.createElement("a");
    link.download = "quicktools-qr.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  });
}

function initWordCounter() {
  const input = $("#word-input");
  const update = () => {
    const text = input.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    $("#word-count").textContent = words;
    $("#char-count").textContent = text.length;
    $("#char-nospace").textContent = text.replace(/\s/g,"").length;
    $("#sentence-count").textContent = text.trim() ? (text.match(/[.!?]+(?=\s|$)/g)?.length || 1) : 0;
    $("#paragraph-count").textContent = text.trim() ? text.split(/\n\s*\n/).filter((p)=>p.trim()).length : 0;
  };
  input.addEventListener("input", update);
  $("#word-copy").addEventListener("click", () => copyText(input.value));
  $("#word-clear").addEventListener("click", () => { input.value = ""; update(); input.focus(); });
}

function initCaseConverter() {
  const input = $("#case-input");
  const output = $("#case-output");
  const conversions = {
    upper: (value) => value.toUpperCase(),
    lower: (value) => value.toLowerCase(),
    title: (value) => value.toLowerCase().replace(/\b([a-z])/g, (match) => match.toUpperCase()),
    sentence: (value) => value.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (match) => match.toUpperCase())
  };
  $$("[data-case]").forEach((button) => button.addEventListener("click", () => {
    output.value = conversions[button.dataset.case](input.value);
  }));
  $("#case-copy").addEventListener("click", () => copyText(output.value));
  $("#case-clear").addEventListener("click", () => { input.value = ""; output.value = ""; input.focus(); });
}

function initJSON() {
  const input = $("#json-input");
  const output = $("#json-output");
  const status = $("#json-status");
  $$("[data-json]").forEach((button) => button.addEventListener("click", () => {
    try {
      const parsed = JSON.parse(input.value);
      if (button.dataset.json === "validate") {
        status.textContent = "Valid JSON";
        status.style.color = "var(--green)";
      } else {
        output.value = JSON.stringify(parsed, null, button.dataset.json === "minify" ? 0 : 2);
        status.textContent = button.dataset.json === "minify" ? "JSON minified" : "JSON formatted";
        status.style.color = "var(--green)";
      }
    } catch (error) {
      status.textContent = `Invalid JSON: ${error.message}`;
      status.style.color = "var(--danger)";
    }
  }));
  $("#json-copy").addEventListener("click", () => copyText(output.value));
  $("#json-clear").addEventListener("click", () => { input.value = ""; output.value = ""; status.textContent = "Waiting for input"; status.style.color = ""; });
}

function initEncoding(type) {
  const input = $("#encode-input");
  const output = $("#encode-output");
  const status = $("#encode-status");
  $$("[data-encode]").forEach((button) => button.addEventListener("click", () => {
    try {
      if (button.dataset.encode === "encode") {
        output.value = type === "base64"
          ? btoa(unescape(encodeURIComponent(input.value)))
          : encodeURI(input.value);
      } else {
        output.value = type === "base64"
          ? decodeURIComponent(escape(atob(input.value.trim())))
          : decodeURI(input.value);
      }
      status.textContent = "Operation completed successfully";
      status.style.color = "var(--green)";
    } catch (error) {
      status.textContent = `Invalid ${type} input`;
      status.style.color = "var(--danger)";
    }
  }));
  $("#encode-copy").addEventListener("click", () => copyText(output.value));
  $("#encode-clear").addEventListener("click", () => { input.value = ""; output.value = ""; status.textContent = "Ready"; status.style.color = ""; });
}

function initDuplicates() {
  const input = $("#duplicate-input");
  const output = $("#duplicate-output");
  $("#duplicate-run").addEventListener("click", () => {
    const seen = new Set();
    output.value = input.value.split(/\r?\n/).filter((line) => {
      if (seen.has(line)) return false;
      seen.add(line);
      return true;
    }).join("\n");
  });
  $("#duplicate-copy").addEventListener("click", () => copyText(output.value));
  $("#duplicate-clear").addEventListener("click", () => { input.value = ""; output.value = ""; });
}

function initWhitespace() {
  const input = $("#white-input");
  const output = $("#white-output");
  const clean = () => {
    let text = input.value;
    if ($("#white-spaces").checked) text = text.replace(/[^\S\r\n]+/g, " ");
    if ($("#white-trim").checked) text = text.split(/\r?\n/).map((line) => line.trim()).join("\n");
    if ($("#white-lines").checked) text = text.replace(/(?:\r?\n){3,}/g, "\n\n");
    if ($("#white-trim").checked) text = text.trim();
    output.value = text;
  };
  $("#white-run").addEventListener("click", clean);
  $("#white-copy").addEventListener("click", () => copyText(output.value));
  $("#white-clear").addEventListener("click", () => { input.value = ""; output.value = ""; });
}

function hexToRgb(hex) {
  const value = hex.replace("#","").trim();
  const full = value.length === 3 ? value.split("").map((c)=>c+c).join("") : value;
  const number = parseInt(full,16);
  return { r:(number>>16)&255, g:(number>>8)&255, b:number&255 };
}

function rgbToHsl({r,g,b}) {
  r /= 255; g /= 255; b /= 255;
  const max=Math.max(r,g,b), min=Math.min(r,g,b);
  let h=0, s=0, l=(max+min)/2;
  if (max !== min) {
    const d=max-min;
    s=l>.5 ? d/(2-max-min) : d/(max+min);
    switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}
    h /= 6;
  }
  return { h:Math.round(h*360), s:Math.round(s*100), l:Math.round(l*100) };
}

function luminance(hex) {
  const {r,g,b}=hexToRgb(hex);
  const values=[r,g,b].map((channel)=>{const c=channel/255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4;});
  return values[0]*.2126+values[1]*.7152+values[2]*.0722;
}

function initColor() {
  const picker=$("#color-picker"), hex=$("#color-hex"), background=$("#background-color");
  const update=()=>{
    let text=hex.value.trim();
    if (!/^#[0-9a-f]{6}$/i.test(text)) text="#6965ff";
    picker.value=text;
    const textRgb=hexToRgb(text), bg=background.value;
    const bgRgb=hexToRgb(bg), hsl=rgbToHsl(textRgb);
    $("#contrast-preview").style.color=text;
    $("#contrast-preview").style.background=bg;
    $("#color-values").textContent=`HEX ${text.toUpperCase()}\nRGB rgb(${textRgb.r}, ${textRgb.g}, ${textRgb.b})\nHSL hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
    const l1=luminance(text), l2=luminance(bg);
    const ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
    const grade=ratio>=7?"AAA":ratio>=4.5?"AA":ratio>=3?"Large text only":"Fail";
    $("#contrast-result").textContent=`${ratio.toFixed(2)}:1\nWCAG ${grade}`;
  };
  picker.addEventListener("input",()=>{hex.value=picker.value;update();});
  hex.addEventListener("input",update);
  background.addEventListener("input",update);
  $("#color-copy").addEventListener("click",()=>copyText(hex.value));
  update();
}

function initUnitConverter() {
  const units={
    length:{Meter:1,Kilometer:1000,Centimeter:.01,Mile:1609.344,Yard:.9144,Foot:.3048,Inch:.0254},
    weight:{Kilogram:1,Gram:.001,Pound:.45359237,Ounce:.028349523125,Stone:6.35029318},
  };
  const type=$("#unit-type"), from=$("#unit-from"), to=$("#unit-to"), value=$("#unit-value"), result=$("#unit-result");
  const populate=()=>{
    let options;
    if(type.value==="temperature"){
      options=["Celsius","Fahrenheit","Kelvin"];
    }else{
      options=Object.keys(units[type.value]);
    }
    from.innerHTML=options.map((item)=>`<option>${item}</option>`).join("");
    to.innerHTML=options.map((item,index)=>`<option${index===1?" selected":""}>${item}</option>`).join("");
  };
  const convert=()=>{
    const n=parseFloat(value.value);
    if(!Number.isFinite(n)){result.textContent="Enter a valid number";return;}
    let converted=n;
    if(type.value==="temperature"){
      let c=n;
      if(from.value==="Fahrenheit") c=(n-32)*5/9;
      if(from.value==="Kelvin") c=n-273.15;
      converted=to.value==="Fahrenheit"?c*9/5+32:to.value==="Kelvin"?c+273.15:c;
    }else{
      converted=n*units[type.value][from.value]/units[type.value][to.value];
    }
    result.textContent=`${Number(converted.toPrecision(12))} ${to.value}`;
  };
  type.addEventListener("change",()=>{populate();convert();});
  [from,to,value].forEach((element)=>element.addEventListener("input",convert));
  populate();
  convert();
}

function secureRandomIndex(max) {
  const range = 0x100000000;
  const limit = range - (range % max);
  const array = new Uint32Array(1);
  do { crypto.getRandomValues(array); } while (array[0] >= limit);
  return array[0] % max;
}

function initPassword() {
  const lengthRange=$("#password-length"), lengthValue=$("#password-length-value"), output=$("#password-output");
  const generate=()=>{
    const length=Math.max(6,Math.min(64,parseInt(lengthValue.value,10)||16));
    let pool="";
    if($("#password-upper").checked) pool+="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if($("#password-lower").checked) pool+="abcdefghijklmnopqrstuvwxyz";
    if($("#password-number").checked) pool+="0123456789";
    if($("#password-symbol").checked) pool+="!@#$%^&*()-_=+[]{}?";
    if(!pool){output.textContent="Select at least one character type";return;}
    let password="";
    for(let i=0;i<length;i++) password+=pool[secureRandomIndex(pool.length)];
    output.textContent=password;
  };
  lengthRange.addEventListener("input",()=>{lengthValue.value=lengthRange.value;});
  lengthValue.addEventListener("input",()=>{lengthRange.value=Math.max(6,Math.min(64,parseInt(lengthValue.value,10)||6));});
  $("#password-generate").addEventListener("click",generate);
  $("#password-copy").addEventListener("click",()=>copyText(output.textContent));
  generate();
}

function initPercentage() {
  const mode=$("#percentage-mode"), a=$("#percentage-a"), b=$("#percentage-b"), result=$("#percentage-result");
  const calculate=()=>{
    const x=parseFloat(a.value), y=parseFloat(b.value);
    if(!Number.isFinite(x)||!Number.isFinite(y)){result.textContent="Enter valid numbers";return;}
    let value;
    switch(mode.value){
      case "percentOf": value=`${(x/100*y).toLocaleString()} (${x}% of ${y})`;break;
      case "ofWhat": value=y===0?"Cannot divide by zero":`${((x/y)*100).toFixed(4).replace(/\.?0+$/,"")}%`;break;
      case "increase": value=x===0?"Cannot calculate from zero":`${(((y-x)/Math.abs(x))*100).toFixed(4).replace(/\.?0+$/,"")}% increase`;break;
      case "decrease": value=x===0?"Cannot calculate from zero":`${(((x-y)/Math.abs(x))*100).toFixed(4).replace(/\.?0+$/,"")}% decrease`;break;
    }
    result.textContent=value;
  };
  [mode,a,b].forEach((element)=>element.addEventListener("input",calculate));
  calculate();
}

function initUUID() {
  const count=$("#uuid-count"), list=$("#uuid-list");
  const generate=()=>{
    const amount=Math.max(1,Math.min(50,parseInt(count.value,10)||1));
    count.value=amount;
    list.innerHTML="";
    for(let i=0;i<amount;i++){
      const uuid=crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,(c)=>{
        const r=crypto.getRandomValues(new Uint8Array(1))[0]&15;
        return (c==="x"?r:(r&0x3|0x8)).toString(16);
      });
      const row=document.createElement("div");
      row.className="uuid-row";
      row.innerHTML=`<code>${uuid}</code><button type="button" aria-label="Copy UUID">⧉</button>`;
      $("button",row).addEventListener("click",()=>copyText(uuid));
      list.appendChild(row);
    }
  };
  $("#uuid-generate").addEventListener("click",generate);
  $("#uuid-copy").addEventListener("click",()=>copyText($$("code",list).map((code)=>code.textContent).join("\n")));
  $("#uuid-clear").addEventListener("click",()=>list.innerHTML="");
  generate();
}

function initLorem() {
  const sentences=[
    "Curabitur vitae risus nec velit placerat consequat.",
    "Mauris facilisis lectus in ligula suscipit, sed faucibus arcu consequat.",
    "Integer posuere erat a ante venenatis dapibus posuere velit aliquet.",
    "Praesent commodo cursus magna, vel scelerisque nisl consectetur et.",
    "Sed posuere consectetur est at lobortis.",
    "Vestibulum id ligula porta felis euismod semper.",
    "Donec ullamcorper nulla non metus auctor fringilla.",
    "Aenean lacinia bibendum nulla sed consectetur."
  ];
  const paragraphs=$("#lorem-paragraphs"), count=$("#lorem-sentences"), output=$("#lorem-output");
  const generate=()=>{
    const pCount=Math.max(1,Math.min(20,parseInt(paragraphs.value,10)||1));
    const sCount=Math.max(1,Math.min(20,parseInt(count.value,10)||1));
    const result=[];
    for(let p=0;p<pCount;p++){
      const paragraph=[];
      for(let s=0;s<sCount;s++) paragraph.push(sentences[(p*sCount+s)%sentences.length]);
      result.push(paragraph.join(" "));
    }
    output.value=result.join("\n\n");
  };
  $("#lorem-generate").addEventListener("click",generate);
  $("#lorem-copy").addEventListener("click",()=>copyText(output.value));
  $("#lorem-clear").addEventListener("click",()=>output.value="");
  generate();
}

function initNavigation() {
  $$(".explore-button").forEach((button)=>button.addEventListener("click",()=>openWorkspace("overview")));
  $$(".category-card").forEach((card)=>card.addEventListener("click",()=>openWorkspace("category",card.dataset.category)));
  $$(".theme-toggle").forEach((button)=>button.addEventListener("click",toggleTheme));
  $$(".side-link[data-view], .mobile-bottom-nav [data-view], .side-link[data-category]").forEach((link)=>{
    link.addEventListener("click",()=>{
      if(link.dataset.view) renderWorkspace(link.dataset.view);
      if(link.dataset.category) renderWorkspace("category",link.dataset.category);
    });
  });
  $(".app-brand")?.addEventListener("click",()=>renderWorkspace("overview"));
  $(".sidebar-toggle")?.addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
  $(".mobile-menu-button")?.addEventListener("click",(event)=>{
    const links=$(".landing-links");
    links.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded",String(links.classList.contains("open")));
  });

  const search=$("#global-search");
  search?.addEventListener("keydown",(event)=>{
    if(event.key==="Escape"){search.value="";renderWorkspace("all");}
  });
  search?.addEventListener("input",()=>{
    if($("#workspace").hidden) openWorkspace("all");
    const query=search.value.trim().toLowerCase();
    currentView="all";
    const filtered=tools.filter((tool)=>`${tool.name} ${tool.category} ${tool.description}`.toLowerCase().includes(query));
    $("#app-content").innerHTML=`<div class="page-heading"><div><h1>${query?"Search results":"All tools"}</h1><p>${filtered.length} tool${filtered.length===1?"":"s"} found</p></div></div>${filtered.length?`<div class="tool-grid">${filtered.map(toolCard).join("")}</div>`:`<div class="empty-state"><div><span>⌕</span><strong>No tools found</strong><p>Try a different name or category.</p></div></div>`}`;
    bindToolCards($("#app-content"));
  });
  document.addEventListener("keydown",(event)=>{
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"){
      event.preventDefault();
      search?.focus();
    }
  });
}

initTheme();
initNavigation();
renderLandingTools();
initPWA(showInstallGuide);

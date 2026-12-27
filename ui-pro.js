/* NEON APEX — Professional UX layer */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const PREF_KEY = "na-ui-prefs-v1";
  const defaults = {
    graphics: "auto",
    menuSound: false,
    volume: 35,
    reducedMotion: false,
    vibration: true,
    intro: localStorage.getItem("na-intro-enabled") !== "false"
  };
  let prefs = readPrefs();
  let toastTimer = 0;
  let soundContext = null;
  let activeConfirm = null;
  let loadingTimer = 0;

  function readPrefs() {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") }; }
    catch { return { ...defaults }; }
  }
  function savePrefs() {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  }
  function effectiveQuality() {
    if (prefs.graphics !== "auto") return prefs.graphics;
    return matchMedia("(max-width: 700px)").matches ? "low" : "standard";
  }
  function applyPrefs() {
    const quality = effectiveQuality();
    document.documentElement.dataset.quality = quality;
    document.documentElement.classList.toggle("na-reduce-motion",
      prefs.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches);
    localStorage.setItem("na-intro-enabled", String(!!prefs.intro));
    localStorage.setItem("na-vibration", String(!!prefs.vibration));
    window.dispatchEvent(new CustomEvent("na:intro-preference", { detail: { enabled: !!prefs.intro } }));
    const introToggle = $("toggleIntro");
    if (introToggle) {
      introToggle.textContent = prefs.intro ? "INTRO: ON" : "INTRO: OFF";
      introToggle.setAttribute("aria-pressed", String(!!prefs.intro));
    }
    const introPref = $("introPreference");
    if (introPref) {
      introPref.textContent = prefs.intro ? "INTRO: ON" : "INTRO: OFF";
      introPref.setAttribute("aria-pressed", String(!!prefs.intro));
    }
    window.dispatchEvent(new CustomEvent("na:graphics", { detail: { quality } }));
    window.NAAudio?.setVolume(prefs.volume / 100);
  }
  function showToast(message) {
    const el = $("naUiToast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function openDialog(id) {
    const dlg = $(id);
    if (!dlg) return;
    document.querySelectorAll(".na-dialog-backdrop.open").forEach(el => {
      if (el !== dlg) closeDialog(el.id);
    });
    dlg.classList.add("open");
    dlg.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const focusable = dlg.querySelector("button, input, select");
    setTimeout(() => focusable?.focus(), 30);
  }
  function closeDialog(id) {
    const dlg = $(id);
    if (!dlg) return;
    dlg.classList.remove("open");
    dlg.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".na-dialog-backdrop.open")) document.body.style.overflow = "";
  }
  function confirmAction(message, callback, title = "¿CONTINUAR?") {
    const dlg = $("confirmDialog");
    if (!dlg) { if (window.confirm(message)) callback?.(); return; }
    $("confirmTitle").textContent = title;
    $("confirmMessage").textContent = message;
    activeConfirm = callback;
    openDialog("confirmDialog");
  }
  window.NAConfirm = confirmAction;
  window.NAToast = showToast;
  window.NASetLoading = (visible, title = "PREPARANDO NIGHT CITY", subtitle = "INITIALIZING SYSTEMS") => {
    const el = $("naLoading");
    if (!el) return;
    $("naLoadingTitle").textContent = title;
    $("naLoadingSub").textContent = subtitle;
    el.classList.toggle("show", !!visible);
    el.setAttribute("aria-hidden", String(!visible));
  };
  window.NALoading = (title, subtitle, callback) => {
    clearTimeout(loadingTimer);
    window.NASetLoading(true, title, subtitle);
    requestAnimationFrame(() => {
      loadingTimer = setTimeout(() => {
        try { callback?.(); }
        finally { setTimeout(() => window.NASetLoading(false), 380); }
      }, 240);
    });
  };

  function updateProfile() {
    const name = localStorage.getItem("na-pilot-name") || "NIGHT DRIVER";
    const races = Number(localStorage.getItem("na-races") || 0);
    const wins = Number(localStorage.getItem("na-wins") || 0);
    const best = Number(localStorage.getItem("na-best") || 0);
    const coins = Number(localStorage.getItem("na-coins") ?? 2450);
    const xp = Number(localStorage.getItem("na-xp") ?? 600);
    const level = Number(localStorage.getItem("na-level") || (1 + Math.floor(xp / 150)));
    const trophies = Number(localStorage.getItem("na-trophies") || 0);
    const cars = ["COMETA MINI","BOOMER X","TURBO TIKI","RAPTOR R","CLOUD NINE","MAGMA M8","PIXEL POP","JUNGLE JET","AQUA DASH","NOVA BUG","THUNDER KID","APEX KART"];
    const car = cars[Math.min(cars.length - 1, Math.max(0, Number(localStorage.getItem("na-car") || 0)))];
    if ($("profileNameDisplay")) $("profileNameDisplay").textContent = name;
    if ($("lobbyPlayerName")) $("lobbyPlayerName").textContent = name;
    if ($("lobbyCoins")) $("lobbyCoins").textContent = coins.toLocaleString("es-ES");
    if ($("lobbyLevel")) $("lobbyLevel").textContent = String(level).padStart(2, "0");
    const levelFill = document.querySelector(".level-progress u");
    if (levelFill) levelFill.style.width = Math.round((xp % 150) / 150 * 100) + "%";
    if ($("profileName")) $("profileName").value = name === "NIGHT DRIVER" ? "" : name;
    if ($("pilotAvatar")) $("pilotAvatar").textContent = name.split(/\s+/).slice(0,2).map(s => s[0]).join("").toUpperCase();
    if ($("profileRaces")) $("profileRaces").textContent = String(races);
    if ($("profileWins")) $("profileWins").textContent = String(wins);
    if ($("profileBest")) $("profileBest").textContent = best > 0 ? formatTime(best) : "—";
    if ($("profileCar")) $("profileCar").textContent = car;
    if ($("profileLevel")) $("profileLevel").textContent = String(level);
    if ($("profileCoins")) $("profileCoins").textContent = coins.toLocaleString("es-ES");
    if ($("profileTrophies")) $("profileTrophies").textContent = String(trophies);
  }
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    return String(mins).padStart(2, "0") + ":" + (seconds % 60).toFixed(1).padStart(4, "0");
  }
  function fillSettingsForm() {
    prefs.intro = localStorage.getItem("na-intro-enabled") !== "false";
    $("prefGraphics").value = prefs.graphics;
    $("prefVolume").value = prefs.volume;
    $("prefVolumeLabel").textContent = prefs.volume + "%";
    $("prefMenuSound").checked = !!prefs.menuSound;
    $("prefReducedMotion").checked = !!prefs.reducedMotion;
    $("prefIntro").checked = !!prefs.intro;
    $("prefVibration").checked = !!prefs.vibration;
  }
  function saveSettings() {
    prefs.graphics = $("prefGraphics").value;
    prefs.volume = Number($("prefVolume").value);
    prefs.menuSound = $("prefMenuSound").checked;
    prefs.reducedMotion = $("prefReducedMotion").checked;
    prefs.intro = $("prefIntro").checked;
    prefs.vibration = $("prefVibration").checked;
    savePrefs();
    applyPrefs();
    closeDialog("settingsDialog");
    showToast("AJUSTES GUARDADOS EN ESTE DISPOSITIVO");
  }
  function playMenuSound() {
    if (!prefs.menuSound || prefs.volume <= 0) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!soundContext) soundContext = new AudioContextClass();
      if (soundContext.state === "suspended") soundContext.resume();
      const osc = soundContext.createOscillator();
      const gain = soundContext.createGain();
      const now = soundContext.currentTime;
      const amount = (prefs.volume / 100) * .035;
      osc.type = "sine";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(430, now + .055);
      gain.gain.setValueAtTime(amount, now);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .075);
      osc.connect(gain); gain.connect(soundContext.destination);
      osc.start(now); osc.stop(now + .08);
    } catch { /* Audio is optional; the UI remains fully usable without it. */ }
  }
  function closeNavMenu() {
    $("mainNav")?.classList.remove("open");
    $("navMenuToggle")?.setAttribute("aria-expanded", "false");
  }
  function setScreen(screen) {
    if (window.NAIntroTransitionActive && screen !== "lobby") return;
    const allowed=["lobby","garage","racing","shop","events"];
    if(!allowed.includes(screen))screen="lobby";
    document.body.dataset.naScreen=screen;
    document.querySelectorAll(".nav-link").forEach(btn=>{
      const active=(screen==="lobby"&&btn.id==="navHome")||(screen==="garage"&&btn.id==="navGarage")||(screen==="racing"&&btn.id==="navRacing")||(screen==="shop"&&btn.id==="navShop")||(screen==="events"&&btn.id==="navEvents");
      btn.classList.toggle("active",active);
    });
    closeNavMenu();
    $("menu")?.scrollTo({top:0,behavior:prefs.reducedMotion?"auto":"smooth"});
    window.dispatchEvent(new CustomEvent("na:screen",{detail:{screen}}));
  }
  window.NASetScreen=setScreen;

  function init() {
    document.body.dataset.naScreen="lobby";
    applyPrefs();
    fillSettingsForm();
    updateProfile();

    $("navHome")?.addEventListener("click", () => setScreen("lobby"));
    $("navGarage")?.addEventListener("click", () => setScreen("garage"));
    $("navRacing")?.addEventListener("click", () => setScreen("racing"));
    $("navShop")?.addEventListener("click", () => setScreen("shop"));
    $("navEvents")?.addEventListener("click", () => setScreen("events"));
    $("navWorld")?.addEventListener("click", () => {
      closeNavMenu();
      const launch = $("openWorld");
      if (launch) launch.click();
      else showToast("EL MODO MUNDO ABIERTO NO ESTÁ DISPONIBLE");
    });
    $("navSettings")?.addEventListener("click", () => { closeNavMenu(); fillSettingsForm(); openDialog("settingsDialog"); });
    $("navProfile")?.addEventListener("click", () => { closeNavMenu(); updateProfile(); openDialog("profileDialog"); });
    $("navMenuToggle")?.addEventListener("click", () => {
      const open = $("mainNav").classList.toggle("open");
      $("navMenuToggle").setAttribute("aria-expanded", String(open));
    });

    document.querySelectorAll("[data-shop-paint]").forEach(btn=>btn.addEventListener("click",()=>{
      const index={"#00e5ff":0,"#9b5cff":6,"#ffe44d":4}[btn.dataset.shopPaint.toLowerCase()];
      const swatch=$("colors")?.querySelectorAll(".swatch")[index];
      if(swatch)swatch.click();
      setScreen("garage");
      showToast("PINTURA EQUIPADA EN TU KART");
    }));
    document.querySelectorAll("[data-shop-decal]").forEach(btn=>btn.addEventListener("click",()=>{
      const input=$("decalColor");if(input){input.value=btn.dataset.shopDecal;input.dispatchEvent(new Event("input",{bubbles:true}));}
      setScreen("garage");$("decalColor")?.scrollIntoView({block:"center",behavior:"smooth"});
      showToast("COLOR DE DISEÑO ACTUALIZADO");
    }));
    $("eventPlay")?.addEventListener("click",()=>{
      if($("gameMode")){$("gameMode").value="challenge";$("gameMode").dispatchEvent(new Event("change",{bubbles:true}));}
      if($("track")){$("track").value="neon";$("track").dispatchEvent(new Event("change",{bubbles:true}));}
      setScreen("racing");showToast("DESAFÍO NEON NIGHT RUN SELECCIONADO");
    });
    $("eventCup")?.addEventListener("click",()=>{
      if($("gameMode")){$("gameMode").value="cup";$("gameMode").dispatchEvent(new Event("change",{bubbles:true}));}
      setScreen("racing");showToast("CAMPEONATO DE TRES CARRERAS SELECCIONADO");
    });
    $("lobbyWorldLink")?.addEventListener("click",()=>$("openWorld")?.click());
    $("prefVolume")?.addEventListener("input", e => $("prefVolumeLabel").textContent = e.target.value + "%");
    $("saveSettings")?.addEventListener("click", saveSettings);
    $("saveProfile")?.addEventListener("click", () => {
      const value = $("profileName").value.trim().replace(/\s+/g, " ");
      if (!value) { showToast("ESCRIBE UN NOMBRE PARA TU PERFIL"); $("profileName").focus(); return; }
      if (value.length > 18) { showToast("EL NOMBRE ADMITE HASTA 18 CARACTERES"); return; }
      localStorage.setItem("na-pilot-name", value);
      updateProfile();
      closeDialog("profileDialog");
      showToast("PERFIL DE PILOTO GUARDADO");
    });
    document.querySelectorAll("[data-close-dialog]").forEach(btn => {
      btn.addEventListener("click", () => closeDialog(btn.dataset.closeDialog));
    });
    document.querySelectorAll(".na-dialog-backdrop").forEach(backdrop => {
      backdrop.addEventListener("click", e => { if (e.target === backdrop && backdrop.id !== "confirmDialog") closeDialog(backdrop.id); });
    });
    $("confirmCancel")?.addEventListener("click", () => { activeConfirm = null; closeDialog("confirmDialog"); });
    $("confirmAccept")?.addEventListener("click", () => {
      const callback = activeConfirm; activeConfirm = null; closeDialog("confirmDialog");
      try { callback?.(); } catch (error) { console.error("NEON APEX confirmation:", error); showToast("NO SE PUDO COMPLETAR LA ACCIÓN"); }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        const open = document.querySelector(".na-dialog-backdrop.open");
        if (open) {
          if (open.id === "confirmDialog") activeConfirm = null;
          closeDialog(open.id);
        }
      }
    });

    $("navFullscreen")?.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      } catch { showToast("EL MODO PANTALLA COMPLETA NO ESTÁ DISPONIBLE"); }
    });

    document.addEventListener("click", e => {
      const btn = e.target.closest("#exit");
      if (!btn) return;
      const original = btn.onclick;
      if (original) {
        e.preventDefault();
        e.stopImmediatePropagation();
        confirmAction("La carrera actual terminará y volverás al garaje.", original, "¿SALIR DE LA CARRERA?");
      }
    }, true);

    document.addEventListener("click", e => {
      const button = e.target.closest("button");
      if (button && !button.disabled) playMenuSound();
      if (button?.classList.contains("view-chip")) {
        document.querySelectorAll(".view-chip").forEach(b => b.classList.toggle("active", b === button));
      }
    }, true);

    window.addEventListener("na:world-loaded", () => window.NASetLoading(false));
    window.addEventListener("na:world-failed", () => window.NASetLoading(false));
    window.addEventListener("na:world-loading", () => window.NASetLoading(true, "GENERANDO NIGHT CITY", "LOADING 3D DISTRICTS"));
    window.addEventListener("na:progression", updateProfile);
    window.addEventListener("na:race-audio", e => { if(e.detail?.active){window.NAAudio?.startMusic();window.NAAudio?.startEngine();}else{window.NAAudio?.stopEngine();window.NAAudio?.stopMusic();} });
    window.addEventListener("storage", e => {
      if (["na-races","na-wins","na-best","na-car","na-coins","na-xp","na-level","na-trophies"].includes(e.key)) updateProfile();
    });
    window.addEventListener("resize", () => {
      if (prefs.graphics === "auto") applyPrefs();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
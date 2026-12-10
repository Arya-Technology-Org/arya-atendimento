"use strict";

(() => {
  const SCENARIOS = {
    clinica: {
      phone: "WhatsApp da clínica (exemplo) · (11) 90000-0001",
      ownerMsg:
        "Arya, a partir de hoje a consulta particular passou para R$ 420. Quantos atendimentos temos amanhã?",
      copilotoReply:
        "Regra atualizada para R$ 420 na base da Arya Atendimento. Amanhã há 9 horários confirmados.",
      clientWho: "Paciente (exemplo)",
      clientMsg:
        "Oi! Qual o valor da consulta particular e quais horários há quinta?",
      atendimentoReply:
        "A consulta particular é R$ 420. Tenho horários livres quinta às 10h e às 15h30. Qual prefere?",
      clientConfirm: "Pode reservar quinta às 15h30, por favor!",
      atendimentoBooked:
        "Confirmado para quinta às 15h30. Lembrete automático programado antes da consulta.",
      bookingBadge: "Agendado · Quinta 15h30 · Google Calendar",
      floatActive: "Regra da Arya Copiloto em execução",
      floatBooked: "Agendado · Quinta 15h30 (Google Calendar)",
      guardrail: "Sem acesso a dados do dono"
    },
    advocacia: {
      phone: "WhatsApp do escritório (exemplo) · (11) 90000-0002",
      ownerMsg:
        "Arya, inclua nas orientações que a reunião inicial trabalhista pode ser por vídeo. Quantas triagens entraram hoje?",
      copilotoReply:
        "Orientação de vídeo publicada na base da Arya Atendimento. Hoje entraram 6 triagens iniciais.",
      clientWho: "Cliente (exemplo)",
      clientMsg:
        "Boa tarde! Quero agendar uma primeira conversa sobre direito trabalhista. Precisa ser presencial?",
      atendimentoReply:
        "Você pode fazer a reunião inicial on-line por vídeo ou presencialmente. Há horários amanhã às 11h e às 16h. Qual prefere?",
      clientConfirm: "Quero amanhã às 11h por vídeo, obrigado!",
      atendimentoBooked:
        "Reunião reservada para amanhã às 11h por vídeo. O advogado responsável receberá o resumo inicial.",
      bookingBadge: "Reunião · Amanhã 11h · Vídeo",
      floatActive: "Orientação aplicada na Arya Atendimento",
      floatBooked: "Reunião agendada · Amanhã 11h (Vídeo)",
      guardrail: "Sem promessa de resultado de causa"
    }
  };

  let currentScenario = "clinica";
  let userPickedScenario = false;
  let paused = false;
  let runToken = 0;

  const consoleRoot = document.getElementById("routing-console");
  const consolePhone = document.getElementById("console-phone");
  const ownerMsgEl = document.getElementById("sim-owner-msg");
  const copilotoDots = document.getElementById("sim-copiloto-dots");
  const copilotoReplyEl = document.getElementById("sim-copiloto-reply");

  const bridge = document.getElementById("sim-bridge");
  const bridgeText = document.getElementById("sim-bridge-text");

  const clientWhoEl = document.getElementById("sim-client-who");
  const clientWho2El = document.getElementById("sim-client-who-2");
  const clientMsgEl = document.getElementById("sim-client-msg");
  const atendimentoBubble = document.getElementById("sim-atendimento-bubble");
  const atendimentoDots = document.getElementById("sim-atendimento-dots");
  const atendimentoReplyEl = document.getElementById("sim-atendimento-reply");

  const clientConfirmBubble = document.getElementById("sim-client-confirm-bubble");
  const clientConfirmEl = document.getElementById("sim-client-confirm");
  const bookedBubble = document.getElementById("sim-atendimento-booked-bubble");
  const bookedDots = document.getElementById("sim-booked-dots");
  const bookedReplyEl = document.getElementById("sim-atendimento-booked");
  const bookingChip = document.getElementById("sim-booking-chip");
  const guardrailPill = document.getElementById("sim-guardrail-pill");

  const applyBtn = document.getElementById("sim-apply-btn");
  const playToggleBtn = document.getElementById("sim-toggle-play");
  const playLabel = document.getElementById("sim-play-label");
  const consoleLanes = document.querySelector(".console-lanes");

  const floatBookingPill = document.getElementById("hero-float-booking");
  const floatBookingText = document.getElementById("hero-float-booking-text");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobileViewport = () => window.innerWidth <= 768;

  function retriggerClass(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function setScenarioButtons(name) {
    document.querySelectorAll("[data-scenario]").forEach((btn) => {
      const active = btn.getAttribute("data-scenario") === name;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function applyStaticComplete(s) {
    consoleRoot.setAttribute("data-phase", "booked");
    copilotoDots.classList.remove("active");
    copilotoReplyEl.textContent = s.copilotoReply;
    bridge.classList.add("synced");
    bridgeText.textContent = "Arya em ação · regra sincronizada";

    atendimentoBubble.removeAttribute("hidden");
    atendimentoBubble.classList.add("updated");
    atendimentoDots.classList.remove("active");
    atendimentoReplyEl.textContent = s.atendimentoReply;

    clientConfirmBubble.removeAttribute("hidden");
    clientConfirmEl.textContent = s.clientConfirm;

    bookedBubble.removeAttribute("hidden");
    bookedDots.classList.remove("active");
    bookedReplyEl.textContent = s.atendimentoBooked;
    bookingChip.removeAttribute("hidden");
    bookingChip.textContent = s.bookingBadge;

    if (floatBookingPill && floatBookingText) {
      floatBookingPill.classList.add("is-booked");
      floatBookingText.textContent = s.floatBooked;
    }
    if (applyBtn) applyBtn.setAttribute("aria-pressed", "true");
  }

  function resetScene(s) {
    consolePhone.textContent = s.phone;
    ownerMsgEl.textContent = s.ownerMsg;
    clientWhoEl.textContent = s.clientWho;
    clientWho2El.textContent = s.clientWho;
    clientMsgEl.textContent = s.clientMsg;
    guardrailPill.textContent = s.guardrail;

    copilotoReplyEl.textContent = "";
    copilotoDots.classList.remove("active");
    bridge.classList.remove("synced");
    bridgeText.textContent = "Aguardando instrução do dono";

    atendimentoBubble.setAttribute("hidden", "");
    atendimentoBubble.classList.remove("updated", "just-updated", "anim-in");
    atendimentoDots.classList.remove("active");
    atendimentoReplyEl.textContent = "";

    clientConfirmBubble.setAttribute("hidden", "");
    clientConfirmBubble.classList.remove("anim-in");
    clientConfirmEl.textContent = "";

    bookedBubble.setAttribute("hidden", "");
    bookedBubble.classList.remove("anim-in");
    bookedDots.classList.remove("active");
    bookedReplyEl.textContent = "";
    bookingChip.setAttribute("hidden", "");
    bookingChip.textContent = "";

    if (floatBookingPill && floatBookingText) {
      floatBookingPill.classList.remove("is-booked");
      floatBookingText.textContent = s.floatActive;
    }
    if (applyBtn) applyBtn.setAttribute("aria-pressed", "false");
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function waitUnpaused(token) {
    while (paused && token === runToken) {
      await wait(120);
    }
    return token === runToken;
  }

  async function typeText(el, fullText, token, charMs) {
    el.textContent = "";
    const step = isMobileViewport() ? 2 : 1;
    for (let i = step; i <= fullText.length + step; i += step) {
      if (!(await waitUnpaused(token))) return false;
      el.textContent = fullText.slice(0, i);
      await wait(charMs);
    }
    el.textContent = fullText;
    return token === runToken;
  }

  async function runAutoplayLoop(startImmediately = false) {
    const token = ++runToken;
    if (!consoleRoot || !consolePhone) return;

    if (reducedMotion) {
      const s = SCENARIOS[currentScenario];
      resetScene(s);
      applyStaticComplete(s);
      return;
    }

    while (token === runToken) {
      const s = SCENARIOS[currentScenario];
      setScenarioButtons(currentScenario);
      resetScene(s);

      if (!startImmediately) {
        retriggerClass(consoleRoot, "is-swapping");
      }
      startImmediately = false;

      // 1. Arya Copiloto digita resposta confirmando a regra
      consoleRoot.setAttribute("data-phase", "copiloto-typing");
      copilotoDots.classList.add("active");
      await wait(520);
      if (!(await waitUnpaused(token))) return;
      copilotoDots.classList.remove("active");
      if (!(await typeText(copilotoReplyEl, s.copilotoReply, token, 18))) return;

      // 2. Sincroniza a regra pela ponte violeta
      consoleRoot.setAttribute("data-phase", "syncing");
      bridge.classList.add("synced");
      bridgeText.textContent = "Arya em ação · regra sincronizada";
      if (applyBtn) applyBtn.setAttribute("aria-pressed", "true");
      await wait(650);
      if (!(await waitUnpaused(token))) return;

      // 3. Arya Atendimento responde cliente usando a regra recem-atualizada
      consoleRoot.setAttribute("data-phase", "atendimento-typing");
      atendimentoBubble.removeAttribute("hidden");
      atendimentoBubble.classList.add("updated", "anim-in");
      atendimentoDots.classList.add("active");
      await wait(480);
      if (!(await waitUnpaused(token))) return;
      atendimentoDots.classList.remove("active");
      if (!(await typeText(atendimentoReplyEl, s.atendimentoReply, token, 17))) return;
      retriggerClass(atendimentoBubble, "just-updated");
      await wait(500);
      if (!(await waitUnpaused(token))) return;

      // 4. Cliente escolhe horário -> Arya Atendimento confirma agendamento
      consoleRoot.setAttribute("data-phase", "client-reply");
      clientConfirmBubble.removeAttribute("hidden");
      clientConfirmBubble.classList.add("anim-in");
      clientConfirmEl.textContent = s.clientConfirm;
      await wait(550);
      if (!(await waitUnpaused(token))) return;

      consoleRoot.setAttribute("data-phase", "booked");
      bookedBubble.removeAttribute("hidden");
      bookedBubble.classList.add("anim-in");
      bookedDots.classList.add("active");
      await wait(450);
      if (!(await waitUnpaused(token))) return;
      bookedDots.classList.remove("active");
      if (!(await typeText(bookedReplyEl, s.atendimentoBooked, token, 16))) return;
      bookingChip.removeAttribute("hidden");
      bookingChip.textContent = s.bookingBadge;

      if (floatBookingPill && floatBookingText) {
        floatBookingPill.classList.add("is-booked");
        floatBookingText.textContent = s.floatBooked;
      }

      // 5. Pausa de leitura antes de reiniciar / alternar cenário
      await wait(3400);
      if (!(await waitUnpaused(token))) return;

      if (!userPickedScenario) {
        currentScenario = currentScenario === "clinica" ? "advocacia" : "clinica";
      }
    }
  }

  document.querySelectorAll("[data-scenario]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-scenario");
      if (!target || !SCENARIOS[target]) return;
      userPickedScenario = true;
      currentScenario = target;
      paused = false;
      if (playToggleBtn && playLabel) {
        playToggleBtn.setAttribute("aria-pressed", "false");
        playLabel.textContent = "Pausar";
      }
      consoleRoot.setAttribute("data-autoplay", "running");
      runAutoplayLoop(false);
    });
  });

  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      paused = false;
      if (playToggleBtn && playLabel) {
        playToggleBtn.setAttribute("aria-pressed", "false");
        playLabel.textContent = "Pausar";
      }
      consoleRoot.setAttribute("data-autoplay", "running");
      runAutoplayLoop(false);
    });
  }

  if (playToggleBtn && playLabel) {
    playToggleBtn.addEventListener("click", () => {
      paused = !paused;
      playToggleBtn.setAttribute("aria-pressed", String(paused));
      playLabel.textContent = paused ? "Retomar" : "Pausar";
      consoleRoot.setAttribute("data-autoplay", paused ? "paused" : "running");
    });
  }

  document.querySelectorAll("[data-console-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.getAttribute("data-console-view");
      if (!view || !consoleLanes) return;
      consoleLanes.setAttribute("data-view", view);

      document.querySelectorAll("[data-console-view]").forEach((other) => {
        const active = other === btn;
        other.classList.toggle("active", active);
        other.setAttribute("aria-pressed", String(active));
      });
    });
  });

  // Inicia chat digitando sozinho imediatamente no carregamento
  runAutoplayLoop(true);

  // ==================== PROGRESSO DE SCROLL, HEADER & PARALLAX SUTIL (DESKTOP) ====================
  const topbar = document.getElementById("topbar");
  const rootStyle = document.documentElement.style;
  let scrollTick = false;

  function updateScrollEffects() {
    scrollTick = false;
    const y = window.scrollY;
    if (topbar) topbar.classList.toggle("scrolled", y > 12);

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, y / maxScroll));
    rootStyle.setProperty("--scroll-progress", progress.toFixed(4));

    if (!reducedMotion && !isMobileViewport()) {
      const parallax = Math.min(24, Math.round(y * 0.04));
      rootStyle.setProperty("--hero-parallax", `${parallax}px`);
    } else {
      rootStyle.setProperty("--hero-parallax", "0px");
    }
  }

  updateScrollEffects();
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTick) {
        scrollTick = true;
        requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );

  // ==================== SPOTLIGHT POINTER NOS CARDS (APENAS DESKTOP HOVER) ====================
  if (!reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });
  }

  // ==================== SCROLL REVEAL (DOCKER HUB + TRAVA DE VISIBILIDADE) ====================
  const revealTargets = Array.from(document.querySelectorAll(".fade-in"));

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((el) => el.classList.add("visible"));
  } else {
    const revealVisibleInView = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const atBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 24;
      revealTargets.forEach((el) => {
        if (el.classList.contains("visible")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh - 12 || atBottom) el.classList.add("visible");
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -12px 0px" }
    );

    revealTargets.forEach((el) => observer.observe(el));
    revealVisibleInView();
    window.addEventListener("scroll", revealVisibleInView, { passive: true });
  }

  // ==================== TABS DE VERTICAIS (WAI-ARIA + ANIMAÇÃO) ====================
  const tablist = document.querySelector('#verticais [role="tablist"]');
  const tabs = tablist ? Array.from(tablist.querySelectorAll('[role="tab"]')) : [];
  const panels = tabs
    .map((tab) => document.getElementById(tab.getAttribute("data-panel") || ""))
    .filter(Boolean);

  function activateTab(nextTab, moveFocus = false) {
    if (!nextTab) return;
    const targetPanelId = nextTab.getAttribute("data-panel");

    tabs.forEach((tab) => {
      const selected = tab === nextTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel) => {
      const isMatch = panel.id === targetPanelId;
      if (isMatch) {
        panel.removeAttribute("hidden");
        panel.tabIndex = 0;
        retriggerClass(panel, "panel-enter");
      } else {
        panel.setAttribute("hidden", "until-found");
        panel.removeAttribute("tabindex");
        panel.classList.remove("panel-enter");
      }
    });

    if (moveFocus) nextTab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab, false));

    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      }
    });
  });

  panels.forEach((panel) => {
    panel.addEventListener("beforematch", () => {
      const ownerTab = tabs.find((t) => t.getAttribute("data-panel") === panel.id);
      if (ownerTab) activateTab(ownerTab, false);
    });
  });

  // ==================== MENU MOBILE ====================
  const menuToggle = document.querySelector(".menu-toggle");
  const menuDrawer = document.getElementById("menu-drawer");

  function setDrawerOpen(open) {
    if (!menuToggle || !menuDrawer) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Fechar menu de navegação" : "Abrir menu de navegação");
    if (open) menuDrawer.removeAttribute("hidden");
    else menuDrawer.setAttribute("hidden", "");
  }

  if (menuToggle && menuDrawer) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setDrawerOpen(!isOpen);
    });

    menuDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawerOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setDrawerOpen(false);
        menuToggle.focus();
      }
    });
  }

  // ==================== COPIAR TELEFONE WHATSAPP ====================
  const copyBtn = document.getElementById("copy-phone-btn");
  const copyStatus = document.getElementById("copy-status");
  let copyTimer = null;

  if (copyBtn && copyStatus) {
    copyBtn.addEventListener("click", async () => {
      const phone = "+55 11 92745-6956";
      try {
        await navigator.clipboard.writeText(phone);
        copyStatus.textContent = "Número copiado";
      } catch {
        copyStatus.textContent = phone;
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyStatus.textContent = "";
      }, 2800);
    });
  }
})();

"use strict";

(() => {
  const SCENARIOS = {
    clinica: {
      phone: "+55 11 98420-0000",
      ownerMsg:
        "Arya, a partir de hoje a consulta particular com a Dra. Helena passou para R$ 420. E quantos atendimentos temos amanhã?",
      assistenteReply:
        "Regra de valor atualizada na base da Atendente. Amanhã há 9 horários confirmados e 2 aguardando confirmação.",
      clientWho: "Paciente · +55 11 99104-••••",
      clientMsg:
        "Oi! Qual o valor da consulta particular com a Dra. Helena e quais horários há quinta?",
      atendenteBefore:
        "A consulta particular com a Dra. Helena é R$ 380. Tenho horários livres quinta às 10h e às 15h30. Qual você prefere?",
      atendenteAfter:
        "A consulta particular com a Dra. Helena é R$ 420. Tenho horários livres quinta às 10h e às 15h30. Qual você prefere?",
      guardrail: "Sem acesso a dados do dono",
      applyLabelBefore: "Simular regra aplicada na Atendente",
      applyLabelAfter: "Regra aplicada (clique para voltar)"
    },
    advocacia: {
      phone: "+55 11 97130-0000",
      ownerMsg:
        "Arya, inclua nas orientações que a reunião inicial trabalhista pode ser on-line por vídeo. Quantas triagens entraram hoje?",
      assistenteReply:
        "Orientação atualizada na base da Atendente. Hoje entraram 6 triagens iniciais e 3 reuniões já têm horário reservado.",
      clientWho: "Cliente · +55 11 98842-••••",
      clientMsg:
        "Boa tarde! Quero agendar uma primeira conversa sobre direito trabalhista. Precisa ser presencial?",
      atendenteBefore:
        "Fazemos atendimento inicial com a equipe trabalhista na unidade. Tenho horários amanhã às 11h e às 16h. Qual prefere?",
      atendenteAfter:
        "Você pode fazer a reunião inicial on-line por vídeo ou presencialmente. Tenho horários amanhã às 11h e às 16h. Qual prefere?",
      guardrail: "Sem promessa de resultado de causa",
      applyLabelBefore: "Simular regra aplicada na Atendente",
      applyLabelAfter: "Regra aplicada (clique para voltar)"
    }
  };

  let currentScenario = "clinica";
  let ruleApplied = false;

  const consolePhone = document.getElementById("console-phone");
  const ownerMsgEl = document.getElementById("sim-owner-msg");
  const assistenteReplyEl = document.getElementById("sim-assistente-reply");
  const clientWhoEl = document.getElementById("sim-client-who");
  const clientMsgEl = document.getElementById("sim-client-msg");
  const atendenteReplyEl = document.getElementById("sim-atendente-reply");
  const atendenteBubble = document.getElementById("sim-atendente-bubble");
  const guardrailPill = document.getElementById("sim-guardrail-pill");
  const bridge = document.getElementById("sim-bridge");
  const bridgeText = document.getElementById("sim-bridge-text");
  const applyBtn = document.getElementById("sim-apply-btn");
  const applyLabel = document.getElementById("sim-apply-label");
  const consoleLanes = document.querySelector(".console-lanes");

  function renderConsole() {
    const s = SCENARIOS[currentScenario];
    if (!s || !consolePhone) return;

    consolePhone.textContent = s.phone;
    ownerMsgEl.textContent = s.ownerMsg;
    assistenteReplyEl.textContent = s.assistenteReply;
    clientWhoEl.textContent = s.clientWho;
    clientMsgEl.textContent = s.clientMsg;
    guardrailPill.textContent = s.guardrail;

    atendenteReplyEl.textContent = ruleApplied ? s.atendenteAfter : s.atendenteBefore;
    atendenteBubble.classList.toggle("updated", ruleApplied);
    bridge.classList.toggle("synced", ruleApplied);
    bridgeText.textContent = ruleApplied
      ? "Arya em ação · regra sincronizada"
      : "Pronta para sincronizar";

    applyBtn.setAttribute("aria-pressed", String(ruleApplied));
    applyLabel.textContent = ruleApplied ? s.applyLabelAfter : s.applyLabelBefore;
  }

  document.querySelectorAll("[data-scenario]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-scenario");
      if (!target || !SCENARIOS[target]) return;
      currentScenario = target;
      ruleApplied = false;

      document.querySelectorAll("[data-scenario]").forEach((other) => {
        const active = other === btn;
        other.classList.toggle("active", active);
        other.setAttribute("aria-pressed", String(active));
      });
      renderConsole();
    });
  });

  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      ruleApplied = !ruleApplied;
      renderConsole();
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

  // ==================== TABS DE VERTICAIS (WAI-ARIA + BEFORE-MATCH) ====================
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
      } else {
        panel.setAttribute("hidden", "until-found");
        panel.removeAttribute("tabindex");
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

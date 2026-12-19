// Mounts the Open Agentic Web browser runtime and wires the standalone calculator UI.
import {
  NODE_CONFIG,
  evaluatePredictionEv,
  simulatePositionRisk,
  fetchAlpha402Health
} from "./site-actions.js";

/**
 * Boots the Open Agentic Web runtime in #agent-app.
 * All site actions are strictly read-only, so DIALOGS is intentionally empty.
 */
export class AssistantMount {
  static GREETING =
    "I can evaluate prediction-market Net EV under exact taker fees, simulate pre-trade risk limits, inspect live Alpha402 x402 v2 health, and show verified BSC/Stellar on-chain proofs. This node is strictly read-only and never signs or executes trades.";

  static DIALOGS = {};

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      if (status) {
        status.textContent = needsKey
          ? "Assistant ready — add your BYOK provider key in AI model settings below."
          : "Assistant connected to this page.";
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent =
          "The assistant could not load. You can still use the calculators and status checks directly.";
      }
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static needsKey(engine) {
    return (
      !engine.mockLLM &&
      !engine.publisherFundedLLM &&
      (!engine.byokKey || engine.byokKey === "demo")
    );
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async review(items) {
    const confirmed = await AssistantMount.defaultReview(items);
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) return;
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) return;
    title.tabIndex = -1;
    title.focus();
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

function wirePageUi() {
  const evForm = document.querySelector("#ev-form");
  const evOut = document.querySelector("#ev-result");
  if (evForm && evOut) {
    const runEv = () => {
      const res = evaluatePredictionEv({
        askPrice: Number(document.querySelector("#ev-ask").value),
        trueProb: Number(document.querySelector("#ev-prob").value),
        feeRate: Number(document.querySelector("#ev-fee").value)
      });
      evOut.textContent = JSON.stringify(res, null, 2);
      evOut.className = `result ${res.decision === "ALLOW" ? "allow" : "reject"}`;
    };
    evForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runEv();
    });
    runEv();
  }

  const riskForm = document.querySelector("#risk-form");
  const riskOut = document.querySelector("#risk-result");
  if (riskForm && riskOut) {
    const runRisk = () => {
      const res = simulatePositionRisk({
        equityUsd: Number(document.querySelector("#risk-equity").value),
        positionUsd: Number(document.querySelector("#risk-pos").value),
        stopLossPct: Number(document.querySelector("#risk-sl").value)
      });
      riskOut.textContent = JSON.stringify(res, null, 2);
      riskOut.className = `result ${res.decision === "ALLOW" ? "allow" : "reject"}`;
    };
    riskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runRisk();
    });
    runRisk();
  }

  const healthBtn = document.querySelector("#health-btn");
  const healthOut = document.querySelector("#health-result");
  if (healthBtn && healthOut) {
    healthBtn.addEventListener("click", async () => {
      healthOut.textContent = `Fetching ${NODE_CONFIG.alpha402HealthUrl} ...`;
      try {
        const res = await fetchAlpha402Health();
        healthOut.textContent = JSON.stringify(res, null, 2);
        healthOut.className = `result ${res.ok ? "allow" : "reject"}`;
      } catch (err) {
        healthOut.textContent = JSON.stringify(
          { ok: false, reason: String(err?.message || err) },
          null,
          2
        );
        healthOut.className = "result reject";
      }
    });
  }
}

if (typeof window !== "undefined") {
  wirePageUi();
  await AssistantMount.start();
}

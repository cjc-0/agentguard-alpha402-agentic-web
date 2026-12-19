// AgentGuard Alpha402 Open Agentic Web site operations.
// All actions are strictly read-only/analytical: no custody, no signing, no key handling.
export const NODE_CONFIG = Object.freeze({
  brand: "AgentGuard Alpha402 Risk Node",
  specProfile: "worldwide-agentic-web-mvp-0.3",
  alpha402ApiOrigin: "https://api.windleaf.eu.cc",
  alpha402HealthUrl: "https://api.windleaf.eu.cc/health",
  alpha402Repo: "https://github.com/cjc-0/alpha402-agent",
  bscAgentPassV2: "0xB851e679A6Ee3CD64C59c5680dB4c987be5875Ba",
  officialAgentIdNft: "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F",
  stellarTestnetProofs: {
    allowTx: "5eb67901cefc406036297fd170138c685cf808df3eb3cf51e2d02a2a2e060cf2",
    allowLedger: 6318505,
    blockTx: "6a4a7c15fa6f0502a99f71e6973d0a25b64c5c5117f4c0f29e7dc7536d4ac028",
    blockLedger: 6318506,
    attestationScheme: "stellar-ed25519-sha256"
  },
  defaultPolicy: {
    minNetRoiPct: 3.0,
    minNetEdgeUsd: 0.025,
    defaultTakerFeeRate: 0.02,
    maxConcentrationPct: 25.0,
    maxLossPerTradePct: 3.0
  }
});

/**
 * Pure Net EV calculator using exact Predict.fun taker fee curve: r * min(p, 1 - p).
 * Exported for direct testing and browser UI parity.
 */
export function evaluatePredictionEv({ askPrice, trueProb, feeRate = NODE_CONFIG.defaultPolicy.defaultTakerFeeRate }) {
  if (typeof askPrice !== "number" || !Number.isFinite(askPrice) || askPrice <= 0 || askPrice >= 1) {
    return { ok: false, field: "askPrice", reason: "askPrice must be strictly between 0 and 1." };
  }
  if (typeof trueProb !== "number" || !Number.isFinite(trueProb) || trueProb <= 0 || trueProb >= 1) {
    return { ok: false, field: "trueProb", reason: "trueProb must be strictly between 0 and 1." };
  }
  if (typeof feeRate !== "number" || !Number.isFinite(feeRate) || feeRate < 0 || feeRate > 0.2) {
    return { ok: false, field: "feeRate", reason: "feeRate must be between 0 and 0.20 (2000 bps)." };
  }

  const takerFee = feeRate * Math.min(askPrice, 1 - askPrice);
  const effectiveCost = askPrice + takerFee;
  const netEdge = trueProb - effectiveCost;
  const netRoiPct = ((trueProb / effectiveCost) - 1) * 100;
  const approved = netRoiPct >= NODE_CONFIG.defaultPolicy.minNetRoiPct && netEdge >= NODE_CONFIG.defaultPolicy.minNetEdgeUsd;

  return {
    ok: true,
    askPrice: Number(askPrice.toFixed(6)),
    trueProb: Number(trueProb.toFixed(6)),
    feeRate: Number(feeRate.toFixed(6)),
    takerFeeUsdPerShare: Number(takerFee.toFixed(6)),
    effectiveCostUsdPerShare: Number(effectiveCost.toFixed(6)),
    breakEvenProb: Number(effectiveCost.toFixed(6)),
    netEdgeUsdPerShare: Number(netEdge.toFixed(6)),
    netRoiPct: Number(netRoiPct.toFixed(4)),
    decision: approved ? "ALLOW" : "REJECT",
    reason: approved
      ? "Meets >=3.0% Net ROI and >=$0.025 Net Edge guardrails."
      : "Fails Net EV gate (steamroller trap or insufficient edge after fees)."
  };
}

/**
 * Pure portfolio risk policy simulator.
 */
export function simulatePositionRisk({ equityUsd, positionUsd, stopLossPct }) {
  if (typeof equityUsd !== "number" || !Number.isFinite(equityUsd) || equityUsd <= 0) {
    return { ok: false, field: "equityUsd", reason: "equityUsd must be > 0." };
  }
  if (typeof positionUsd !== "number" || !Number.isFinite(positionUsd) || positionUsd <= 0) {
    return { ok: false, field: "positionUsd", reason: "positionUsd must be > 0." };
  }
  if (typeof stopLossPct !== "number" || !Number.isFinite(stopLossPct) || stopLossPct <= 0 || stopLossPct > 100) {
    return { ok: false, field: "stopLossPct", reason: "stopLossPct must be in (0, 100]." };
  }

  const concentrationPct = (positionUsd / equityUsd) * 100;
  const maxLossUsd = positionUsd * (stopLossPct / 100);
  const drawdownPct = (maxLossUsd / equityUsd) * 100;
  const violations = [];
  if (concentrationPct > NODE_CONFIG.defaultPolicy.maxConcentrationPct) {
    violations.push(`Concentration ${concentrationPct.toFixed(2)}% exceeds ${NODE_CONFIG.defaultPolicy.maxConcentrationPct}% cap.`);
  }
  if (drawdownPct > NODE_CONFIG.defaultPolicy.maxLossPerTradePct) {
    violations.push(`Max stop-loss drawdown ${drawdownPct.toFixed(2)}% exceeds ${NODE_CONFIG.defaultPolicy.maxLossPerTradePct}% cap.`);
  }

  return {
    ok: true,
    equityUsd: Number(equityUsd.toFixed(2)),
    positionUsd: Number(positionUsd.toFixed(2)),
    stopLossPct: Number(stopLossPct.toFixed(2)),
    concentrationPct: Number(concentrationPct.toFixed(2)),
    maxLossUsd: Number(maxLossUsd.toFixed(4)),
    drawdownPct: Number(drawdownPct.toFixed(4)),
    decision: violations.length === 0 ? "ALLOW" : "BLOCK",
    violations
  };
}

/**
 * Fetch read-only health JSON from the declared Alpha402 origin.
 */
export async function fetchAlpha402Health(fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(NODE_CONFIG.alpha402HealthUrl, { method: "GET" });
  if (!response.ok) {
    return { ok: false, status: response.status, reason: `Alpha402 health endpoint returned HTTP ${response.status}.` };
  }
  const data = await response.json();
  return {
    ok: true,
    status: response.status,
    service: data.service,
    runtime: data.runtime,
    agentId: data.agentId,
    x402Version: data.x402Version,
    onchainStats: data.onchainStats,
    priceUsd: data.priceUsd,
    auditPriceUsd: data.auditPriceUsd,
    timestamp: data.timestamp
  };
}

export function registerActions(actions) {
  actions.register({
    name: "get_node_state",
    description: "Read static AgentGuard Alpha402 node metadata, verified BSC contract addresses, Stellar Testnet Ed25519 attestation proofs, and default risk guardrails.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ ok: true, ...NODE_CONFIG, nowIso: new Date().toISOString() })
  });

  actions.register({
    name: "evaluate_prediction_ev",
    description: "Compute exact fee-adjusted Net EV, break-even win probability, and ALLOW/REJECT decision using r * min(p, 1 - p).",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["askPrice", "trueProb"],
      properties: {
        askPrice: { type: "number", minimum: 0.001, maximum: 0.999, description: "Quoted share price in USD." },
        trueProb: { type: "number", minimum: 0.001, maximum: 0.999, description: "Estimated true win probability." },
        feeRate: { type: "number", minimum: 0, maximum: 0.2, description: "Optional taker fee rate (default 0.02 = 200bps)." }
      }
    },
    execute: (args) => evaluatePredictionEv(args)
  });

  actions.register({
    name: "simulate_position_risk",
    description: "Check a proposed trade size and stop-loss % against portfolio concentration (25% max) and max drawdown per trade (3% max) policies.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["equityUsd", "positionUsd", "stopLossPct"],
      properties: {
        equityUsd: { type: "number", minimum: 0.01, description: "Total portfolio equity in USD." },
        positionUsd: { type: "number", minimum: 0.01, description: "Proposed position notional in USD." },
        stopLossPct: { type: "number", minimum: 0.1, maximum: 100, description: "Hard stop-loss percentage." }
      }
    },
    execute: (args) => simulatePositionRisk(args)
  });

  actions.register({
    name: "fetch_alpha402_health",
    description: "Perform a read-only GET to https://api.windleaf.eu.cc/health to retrieve live Alpha402 x402 v2 status and on-chain Agent ID statistics.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => fetchAlpha402Health()
  });
}

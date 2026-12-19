# AgentGuard Alpha402 — Open Agentic Web Risk Node (`T16`)

Open-source, strictly read-only **Open Agentic Web (MVP Profile 0.3)** static node built for the **Open Agentic Web Challenge** (Devpost, `$10,000 USD` cash, due `2027-01-11T16:00Z`).

Reuses our live deployed infrastructure:
- **Alpha402 x402 v2 Edge API**: `https://api.windleaf.eu.cc` (`GET /health`)
- **BSC AgentPass V2 Registry**: `0xB851e679A6Ee3CD64C59c5680dB4c987be5875Ba`
- **Official SPACE ID Agent ID NFT**: `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`
- **OrbitGuard x402 Stellar Testnet Proofs**: ALLOW (`ledger 6318505`) / BLOCK (`ledger 6318506`)

## Files
- `index.html` — Standalone interactive dashboard (Prediction Net EV Gate, Portfolio Risk Simulator, Live Alpha402 Health & Proofs, official `#agent-app` mount)
- `site.js` / `assistant.css` — Browser runtime mount (`AssistantMount`) and high-contrast theme (`#92400e` primary)
- `runtime/` — Vendored official `cognizant-ai-labs/agentic-web/skills/agentify-website/runtime/`
- `alpha402_risk_node.hocon` — Source of truth for `alpha402_risk_node.network.json`
- `alpha402_risk_node.network.json` — Generated multi-agent Neuro SAN graph (`alpha402_orchestrator` -> `prediction_ev_analyst` + `risk_policy_guard`)
- `agent-manifest.json` / `links.json` / `agent-mcp.json` — Official discovery manifests
- `bridge/action-bridge.html` / `bridge/agent-manifest.json` — Generated action bridge (shares no actions)
- `.well-known/nsdeploy.json` / `.well-known/nsdeploy-agent.json` — Generated discovery endpoints
- `site-actions.js` — Read-only site actions (`get_node_state`, `evaluate_prediction_ev`, `simulate_position_risk`, `fetch_alpha402_health`)
- `tests/validate_manifest.mjs` — Zero-dependency Node.js v22 verification + live Alpha402 health check

## Verified Checks (`2026-12-19T00:26Z`)
- Official `build_network.mjs`: **OK (0 errors)**, generated all 6 bundle files
- `node src/open_agentic_web/tests/validate_manifest.mjs`: **PASS 8/8** (live Alpha402 health OK)
- Official `conformance/check_site.mjs http://127.0.0.1:8787/ --files-only`: **22/22 PASS** (S1, M1–M5, L1, N1–N12, F1, R1; S2 WARN local http)

## Remaining Steps to Submit (Before `2027-01-11T16:00Z`)
1. Deploy `src/open_agentic_web/` to HTTPS static host (Cloudflare Pages / GitHub Pages) with `Access-Control-Allow-Origin: *` on JSON/JS files.
2. Run full `conformance/check_site.mjs <https-url>` in a Chromium-enabled environment (no Chrome installed on this server).
3. Record `<2m` demo video and submit to Devpost.

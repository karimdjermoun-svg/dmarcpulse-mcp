#!/usr/bin/env node
/**
 * dmarcpulse-mcp — Zero-dependency stdio JSON-RPC 2.0 MCP server.
 * Read-only tools wrapping https://getdmarcpulse.com/api/audit?domain=<domain>&ref=mcp
 * plus offline RFC 7489 DMARC TXT record generation.
 */

import readline from "node:readline";

const SERVER_INFO = {
  name: "dmarcpulse-mcp",
  version: "0.1.0",
};

const API_BASE = process.env.DMARCPULSE_API_BASE || "https://getdmarcpulse.com";
const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

function normalizeDomain(raw) {
  if (typeof raw !== "string") return "";
  let d = raw.trim().toLowerCase();
  d = d.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "").replace(/\.$/, "");
  if (d.includes("@")) d = d.split("@").pop() || "";
  return d;
}

function validateDomain(raw) {
  const domain = normalizeDomain(raw);
  if (!domain || !DOMAIN_RE.test(domain)) {
    throw new Error(`Invalid domain "${raw}". Pass a valid hostname such as "example.com".`);
  }
  return domain;
}

async function fetchCheck(domain) {
  const url = `${API_BASE}/api/audit?domain=${encodeURIComponent(domain)}&ref=mcp`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: {
        "Accept": "application/json",
        "User-Agent": `dmarcpulse-mcp/${SERVER_INFO.version}`,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`DMARCPulse API returned HTTP ${res.status} for ${domain}`);
    }
    const data = await res.json();
    return {
      ...data,
      domain: data.domain || domain,
      report_url: data.report_url || `${API_BASE}/?domain=${encodeURIComponent(domain)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

function generateDmarcRecord(args) {
  const domain = validateDomain(args?.domain);
  const policy = ["none", "quarantine", "reject"].includes(args?.policy) ? args.policy : "none";
  const sp = ["none", "quarantine", "reject"].includes(args?.sp) ? args.sp : undefined;
  const adkim = ["r", "s"].includes(args?.adkim) ? args.adkim : "r";
  const aspf = ["r", "s"].includes(args?.aspf) ? args.aspf : "r";
  const pctNum = Number.isInteger(args?.pct) && args.pct >= 1 && args.pct <= 100 ? args.pct : undefined;
  const ruaEmail = typeof args?.rua_email === "string" && args.rua_email.includes("@")
    ? args.rua_email.trim()
    : null;

  const tags = [`v=DMARC1`, `p=${policy}`];
  if (sp) tags.push(`sp=${sp}`);
  if (pctNum !== undefined && pctNum !== 100) tags.push(`pct=${pctNum}`);
  tags.push(`adkim=${adkim}`, `aspf=${aspf}`);
  if (ruaEmail) tags.push(`rua=mailto:${ruaEmail}`);
  tags.push(`fo=1`);

  const value = tags.join("; ");
  return {
    domain,
    host: `_dmarc.${domain}`,
    dns_host_relative: "_dmarc",
    type: "TXT",
    value,
    recommended_rollout: [
      "Phase 1 (Days 1-14): Publish p=none to collect daily RUA aggregate reports without blocking mail.",
      "Phase 2 (Days 15-28): Move to p=quarantine; pct=10 -> pct=100 once all legitimate senders pass alignment.",
      "Phase 3 (Day 29+): Enforce p=reject; sp=reject to block exact-domain spoofing."
    ],
    report_url: `${API_BASE}/?domain=${encodeURIComponent(domain)}`,
  };
}

const TOOLS = [
  {
    name: "check_domain_dmarc",
    description: "Run a live DMARC, SPF (including recursive 10-lookup count), and DKIM DNS check for a domain via DMARCPulse. Returns A-F grade, issues, copy-paste DNS fixes, and a shareable report_url.",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", description: "Domain name to check (e.g. example.com)" }
      },
      required: ["domain"]
    }
  },
  {
    name: "check_spf_lookups",
    description: "Count recursive SPF DNS lookups against RFC 7208's 10-lookup PermError ceiling for a domain via DMARCPulse and return exact fixes plus report_url.",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", description: "Domain name to inspect SPF lookups for (e.g. example.com)" }
      },
      required: ["domain"]
    }
  },
  {
    name: "generate_dmarc_record",
    description: "Generate a valid RFC 7489 _dmarc TXT record (offline, no network needed) with safe rollout guidance and a DMARCPulse report_url.",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", description: "Domain name (e.g. example.com)" },
        policy: { type: "string", enum: ["none", "quarantine", "reject"], description: "DMARC policy (default: none)" },
        sp: { type: "string", enum: ["none", "quarantine", "reject"], description: "Optional subdomain policy" },
        pct: { type: "integer", minimum: 1, maximum: 100, description: "Percentage of failing mail to apply policy to (default: 100)" },
        adkim: { type: "string", enum: ["r", "s"], description: "DKIM alignment: r (relaxed, default) or s (strict)" },
        aspf: { type: "string", enum: ["r", "s"], description: "SPF alignment: r (relaxed, default) or s (strict)" },
        rua_email: { type: "string", description: "Optional aggregate RUA report email (omitted unless supplied)" }
      },
      required: ["domain"]
    }
  }
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handleRequest(req) {
  const { id, method, params } = req;

  if (method === "notifications/initialized" || id === undefined) {
    return;
  }

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        }
      });
      return;
    }

    if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
      return;
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === "generate_dmarc_record") {
        const result = generateDmarcRecord(args);
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            isError: false,
          }
        });
        return;
      }

      if (toolName === "check_domain_dmarc") {
        const domain = validateDomain(args?.domain);
        const result = await fetchCheck(domain);
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            isError: false,
          }
        });
        return;
      }

      if (toolName === "check_spf_lookups") {
        const domain = validateDomain(args?.domain);
        const full = await fetchCheck(domain);
        const result = {
          domain: full.domain,
          spf_lookups: full.spf_lookups ?? full.spf?.lookupCount ?? full.spf?.lookups ?? null,
          spf_limit: 10,
          spf_status: full.spf_status ?? full.spf?.status ?? null,
          spf_record: full.spf_record ?? full.spf?.raw ?? full.spf?.record ?? null,
          fixes: full.exact_dns_fixes ?? full.fixes ?? [],
          report_url: full.report_url,
        };
        send({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            isError: false,
          }
        });
        return;
      }

      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` }
      });
      return;
    }

    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    });
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: `Error: ${err?.message || String(err)}` }],
        isError: true,
      }
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    void handleRequest(req);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
});

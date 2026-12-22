# dmarcpulse-mcp

Zero-dependency, read-only **Model Context Protocol (MCP)** server for checking live **DMARC**, **SPF (recursive 10-lookup counter)**, and **DKIM** DNS records during AI-assisted builds and deploys. Powered by [DMARCPulse](https://getdmarcpulse.com).

## Tools Included
1. **`check_domain_dmarc({ domain })`** — Live A–F grade, DMARC/SPF/DKIM diagnostics, copy-paste DNS fixes, and shareable `report_url`.
2. **`check_spf_lookups({ domain })`** — Recursive SPF DNS lookup counter against RFC 7208's 10-lookup `PermError` limit.
3. **`generate_dmarc_record({ domain, policy?, rua_email?, pct?, sp?, adkim?, aspf? })`** — Offline RFC 7489 `_dmarc` TXT record generator with safe 3-phase rollout steps.

## Quick Setup (Zero API Key Required)

### Cursor (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "dmarcpulse": {
      "command": "npx",
      "args": ["-y", "dmarcpulse-mcp"]
    }
  }
}
```

### Claude Code
```bash
claude mcp add dmarcpulse -- npx -y dmarcpulse-mcp
```

### Windsurf (`~/.codeium/windsurf/mcp_config.json`)
```json
{
  "mcpServers": {
    "dmarcpulse": {
      "command": "npx",
      "args": ["-y", "dmarcpulse-mcp"]
    }
  }
}
```

## Live Research & Free Browser Tools

- **2026 Primary Research:** [DMARC & BIMI Adoption Benchmark](https://getdmarcpulse.com/benchmarks/dmarc-adoption) — Across 75 high-traffic domains, **78.7%** enforce `p=reject` and **56.0%** publish BIMI records.
- **Free Browser Utilities:**
  - [SPF 10-Lookup Counter](https://getdmarcpulse.com/tools/spf-lookup-counter) — Trace recursive DNS lookups before hitting the RFC 7208 PermError cliff.
  - [DMARC Rollout Builder](https://getdmarcpulse.com/tools/dmarc-rollout-builder) — Generate phased `p=none` -> `p=quarantine` -> `p=reject` DNS records safely.
- **Live Keyless Scanner:** [getdmarcpulse.com](https://getdmarcpulse.com) — Instant DMARC, SPF, DKIM, and deliverability grade for any domain.

## License
MIT

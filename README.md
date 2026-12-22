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

## License
MIT

# dmarcpulse-mcp

<!-- live-badge-marketplace-mesh -->
[![DMARCPulse Live Trust Badge](https://getdmarcpulse.com/badge/getdmarcpulse.com.svg)](https://getdmarcpulse.com/badges) [![GitHub Marketplace](https://img.shields.io/badge/GitHub%20Marketplace-DMARCPulse%20DNS%2FDMARC%20Action-2088FF?logo=githubactions&logoColor=white)](https://github.com/marketplace/actions/dmarcpulse-dns-dmarc-check)

> **Embed your own live badge:** [Generate a free SVG trust badge at getdmarcpulse.com/badges](https://getdmarcpulse.com/badges) · **CI/CD Gate:** [Install from GitHub Marketplace](https://github.com/marketplace/actions/dmarcpulse-dns-dmarc-check)
<!-- /live-badge-marketplace-mesh -->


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

## Run in CI + Live Badge

Use the matching [dmarcpulse-cli GitHub Action](https://github.com/karimdjermoun-svg/dmarcpulse-cli) to gate CI, and this MCP server (`npx -y dmarcpulse-mcp`) to run the same checks from Cursor, Claude Code, or Windsurf:

```yaml
name: DMARCPulse DNS & DMARC Check
on: [push, pull_request]
jobs:
  dmarcpulse:
    runs-on: ubuntu-latest
    steps:
      - uses: karimdjermoun-svg/dmarcpulse-cli@v0.1.0
        with:
          domain: yourdomain.com
          strict: "true"
```

Show a live badge in your README (the image shows the latest stored result for that target, or 'Check Score' if none is stored yet):

```markdown
[![DMARCPulse email authentication check](https://getdmarcpulse.com/badge/cloudflare.com.svg?size=micro)](https://getdmarcpulse.com/report/cloudflare.com)
```

Create your own badge at [getdmarcpulse.com/badges](https://getdmarcpulse.com/badges). DMARCPulse reports live DNS records for technical diagnostics only; it is not legal counsel and does not guarantee deliverability.

## Live Research & Free Browser Tools

- **2026 Primary Research:** [DMARC & BIMI Adoption Benchmark](https://getdmarcpulse.com/benchmarks/dmarc-adoption) — Across 75 high-traffic domains, **78.7%** enforce `p=reject` and **56.0%** publish BIMI records.
- **Free Browser Utilities:**
  - [SPF 10-Lookup Counter](https://getdmarcpulse.com/tools/spf-lookup-counter) — Trace recursive DNS lookups before hitting the RFC 7208 PermError cliff.
  - [DMARC Rollout Builder](https://getdmarcpulse.com/tools/dmarc-rollout-builder) — Generate phased `p=none` -> `p=quarantine` -> `p=reject` DNS records safely.
- **Live Keyless Scanner:** [getdmarcpulse.com](https://getdmarcpulse.com) — Instant DMARC, SPF, DKIM, and deliverability grade for any domain.

## License
MIT


### Privacy & Opt-In RUA Reporting

- **RUA reporting is opt-in:** `generate_dmarc_record` omits the `rua` tag unless you explicitly supply `rua_email`, so generated records never send aggregate reports to a third party by default.

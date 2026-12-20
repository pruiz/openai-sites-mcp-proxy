# OpenAI Sites MCP Proxy

A small, configurable HTTPS relay that makes a remote MCP server available through a private ChatGPT Site and its personal plugin.

```text
ChatGPT → private Site ingress → MCP proxy → your HTTPS MCP server
```

The proxy runs as a Cloudflare Worker managed by Sites. It relays the MCP transport without interpreting tool calls, rewriting resources or maintaining a catalog. Your upstream remains a standard MCP server usable by other clients.

## Install

1. Read the [private deployment guide](docs/deployment.md) and [security model](docs/security.md).
2. In a ChatGPT conversation with access to Sites and this repository, use the [installation prompt](docs/installation-prompt.md). Choose a unique private Site, a reviewed HTTPS endpoint and the verified owner's email.
3. Configure runtime bindings in Sites (secrets separately), deploy and verify the personal plugin. Start with a synthetic fixture before connecting private data.

One Site serves one fixed upstream. Platform authentication and an explicit caller allowlist are both required. Upstream authentication is independent: none, Bearer or a supported API key header. OAuth delegation and client credentials token acquisition are not implemented.

v1.0.0 is validated for owner-only personal use with synthetic fixtures. Hosted shared access and credential rotation against a real authenticated upstream have not been validated; see [Observed platform limits](docs/limitations.md).

## Development

Use Node.js 22.13+ and npm.

```sh
npm ci
npm test
npm run build
```

Local tests compile the Worker and exercise injected and loopback transports without credentials. CI tests Node 22 and 24. Optional `npm run test:integration` probes a synthetic upstream directly; use a clean shell without real credentials. It does not authenticate to a private Site or prove plugin delivery.

Public endpoints such as `https://mcptest.io/fixtures/echo/mcp` (the default probe target) and `https://api.sondahub.com/mcp` can be used for manual smoke tests with synthetic data only. Never send real credentials to a public test endpoint.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contributor guidance and [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Operations

- [Configuration and migration](docs/configuration.md)
- [Deploy, change bindings, update, inspect catalog and roll back](docs/deployment.md)
- [Architecture](docs/architecture.md) and [security](docs/security.md)
- [Observed platform limits](docs/limitations.md), [PoC results](docs/poc-results.md) and [release acceptance](docs/release-checklist.md)
- [Changelog](CHANGELOG.md), [roadmap](PLAN.md), [contributing](CONTRIBUTING.md) and [agent guidelines](AGENTS.md)

The upstream receives the original request body. Use only a trusted endpoint. A signed download URL is a separate access path; Site permissions do not protect it. Use one user per deployment until shared-session isolation has been validated. Never commit hosting identifiers, secrets or user data.

MIT licensed. See [LICENSE](LICENSE).

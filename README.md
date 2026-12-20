# OpenAI Sites MCP Proxy

A private ChatGPT Site can expose a remote MCP server through its personal plugin. This TypeScript Worker relays HTTP requests to one administrator-configured HTTPS endpoint. It streams the body unchanged so the upstream controls tool discovery, binary resources and image content.

## Run locally

Use Node.js 22.13+ and npm.

```sh
npm ci
npm test
```

Tests compile the Worker and exercise mocked and loopback transports. No account or network credentials are needed. The optional `npm run test:integration` contacts the public mcptest echo service by default. Run it in a clean shell without credentials.

## Request path

ChatGPT calls the private Site at `/mcp`. After Sites authenticates the caller, the Worker checks the required email allowlist, validates the configured destination, selects protocol headers and forwards the request. Redirects fail closed. The Worker does not parse JSON-RPC or rewrite resource links.

Only synthetic data belongs in this proof of concept. An upstream can see request bodies. Anyone with a public download link may retrieve the linked file independently of Site permissions.

- [Deployment and configuration](docs/deployment.md)
- [Experimental results](docs/poc-results.md)
- [Development plan](PLAN.md)
- [v1 architecture](docs/architecture.md), [configuration](docs/configuration.md) and [security](docs/security.md)
- [Observed limits](docs/limitations.md)
- [Contributor and agent instructions](AGENTS.md)

MIT licensed. See [LICENSE](LICENSE).

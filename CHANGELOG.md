# Changelog

## 1.0.0 (unreleased)

- General-purpose, single-upstream HTTPS MCP relay running on private ChatGPT Sites.
- Mandatory caller email authorization; legacy single-owner binding migration.
- Scoped Bearer and API key credentials; restricted public fixture token.
- Opaque JSON-RPC and SSE streaming, protocol/session header propagation, no redirects.
- Response-header deadline, cancellation, local health check and metadata-only Worker logging.
- Node 22/24 CI, local regression and acceptance tests.
- Installation prompt, operational guide, release checklist and documented limits.

This is a release candidate until the hosted acceptance checklist passes. No npm package is published. OAuth token acquisition, delegated identity, tool aggregation and automated Sites CD are out of scope.

## 0.0.1 (PoC)

- Fixture-only relay and synthetic discovery, identity, multimedia and download experiments.
- See [PoC results](docs/poc-results.md) and [limitations](docs/limitations.md).

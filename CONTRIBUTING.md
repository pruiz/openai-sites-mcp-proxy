# Contributing

Use English for code, comments, documentation, issues and pull requests.

## Development

Use Node.js 22.13+ and npm.

```sh
npm ci
npm test
npm run build
```

`npm test` rebuilds `dist/server/index.js` and runs the local regression tests. `npm run test:integration` is opt-in; use it only with synthetic data and a clean shell without real credentials.

## Boundaries

- Keep the proxy opaque: preserve streaming, cancellation, header filtering and redirect rejection.
- Keep secrets, hosting identifiers, generated files and user data out of commits, logs and issues.
- Request explicit review for upstream or destination-policy changes and add regression tests under `tests/`.
- Never test with real credentials or private data against public fixtures.

See [AGENTS.md](AGENTS.md) for the agent working rules and [docs/security.md](docs/security.md) for the security model.

## Security

Do not open public issues for vulnerabilities. Follow [SECURITY.md](SECURITY.md).

# Roadmap to v1

## Phase 1 — Investigation closed

The baseline is the deployed v3 relay with twelve passing local tests. See [observations](docs/poc-results.md) and [limits](docs/limitations.md). Further threshold measurement and refresh timing are deferred.

## Phase 2 — Reusable proxy

### PR 1 — Design

- [x] Define [one endpoint per Site](docs/architecture.md) and [runtime bindings](docs/configuration.md).
- [x] Specify [authorization and credential boundaries](docs/security.md).
- [x] Record binary delivery results and catalog behavior.

### PR 2 — Implementation and CI

- [x] Add typed configuration validation and legacy owner migration. Cover empty, ambiguous and conflicting settings.
- [x] Enforce the caller list and destination rules before network access. Test every rejection with a fetch spy.
- [x] Add bearer and API key modes and preserve fixture credential restrictions. Assert header filtering in both directions.
- [x] Keep streaming, SSE, session propagation and cancellation. Test timeout, redirects, upstream errors and disconnects.
- [x] Add local health checks and redacted structured logs. Assert no sensitive values appear in errors or logs.
- [x] Run npm ci and npm test locally and in GitHub Actions. Adapt fixture tests to supply a synthetic authorized caller. Keep live probes opt-in.

Acceptance requires a clean build, passing regression and negative tests, and unchanged synthetic bytes. Keep the existing Site running during development.

### PR 3 — Release readiness

- [x] Update README, deployment instructions, environment example and changelog. Provide a reusable installation prompt.
- [x] Document private setup, binding changes, catalog verification, same-version redeployment and rollback. Keep deployment separate from CI.
- [ ] Validate an authorized private staging deployment with synthetic data. Check anonymous access, caller mismatch, shared access, credential rotation and a real plugin call. Document limitations.
- [ ] Review outstanding risks and tag v1.0 only after release checks pass.

See the [release checklist](docs/release-checklist.md) for staging coverage, the remaining real plugin invocation and explicit scope decisions. Do not tag an unverified release.

## Phase 3 — Flyio handoff

After v1, review the Flyio repository and deliver a standalone FLYIO-MCP-PLAN.md for the owner to implement. Cover ASP.NET Core integration, feature reuse, scoped credentials, flight planning tools, signed downloads, tests, infrastructure and rollback. Keep aviation logic outside this repository.

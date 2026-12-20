# Roadmap

## Phase 1 — Investigation closed

The baseline is the deployed fixture-only relay with twelve passing local tests. See [observations](docs/poc-results.md) and [limits](docs/limitations.md). Further threshold measurement and refresh timing are deferred.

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
- [x] Validate an authorized owner-only private staging deployment with synthetic data: anonymous access rejection, caller mismatch and a real authenticated plugin call. Record remaining shared-access and credential-rotation gates as limitations.
- [x] Tag and publish v1.0.0 after release checks pass, with untested hosted multi-user access and real-upstream credential rotation documented as prerequisites.

See the [release checklist](docs/release-checklist.md) for validation coverage and the remaining scope decisions.

## Future work

- Hosted validation of shared multi-user access and session isolation.
- Hosted validation of credential rotation against a controlled authenticated upstream.
- Delegated OAuth, per-user upstream credentials and automated Sites deployment.

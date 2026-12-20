# v1.0.0 release acceptance

Release preparation is separate from release approval. A successful CI run alone is not evidence that the personal plugin delivers tool results. The intended first use is an owner-only private proxy; shared deployments must be validated independently.

## Evidence (2026-12-20)

The PR 2 merge passed CI on Node 22 and 24, including dependency installation and the test suite. A local clean installation and build on Node 24 passed all 17 existing tests; the PR 3 candidate also passes an additional synthetic credential replacement test (18 total).

A separate owner-only Cloudflare-backed Sites staging deployment was built from the merged PR 2 runtime and pointed at the existing synthetic Cloudflare MCP fixture, with `MCP_ALLOWED_EMAILS` set to the verified owner and authentication mode `none`. The candidate PR 3 changes alter packaging metadata, documentation and tests, not the deployed Worker runtime.

| Check | Result | Evidence / qualification |
| --- | --- | --- |
| Local build, regression and negative tests | Pass | 18 tests on Node 24, including opaque response bytes, stream handling, forbidden identities, credential filtering, synthetic replacement and old credential rejection. |
| Merged PR 2 CI | Pass | Node 22 and 24 jobs completed successfully. Candidate CI must pass before merge. |
| Separate owner-only staging deploy | Pass | Version 1, runtime revision 1, terminal succeeded, MCP capability ready. |
| Anonymous MCP tools/list | Pass | HTTP 401. |
| Anonymous MCP with a fabricated identity | Pass | HTTP 401. |
| Anonymous MCP with an invalid Bearer | Pass | HTTP 401. |
| Provisioning | Pass | A personal plugin ID was subsequently provisioned; management reported the plugin already installed. Hosted logs included successful relayed MCP POSTs (HTTP 200); these are consistent with discovery, not proof of a user's tool invocation. |
| Actual owner tool invocation via new staging plugin | Pending | Tools not exposed in the conversation that created the Site; select the staging plugin in a fresh conversation and call `get_catalog_version` or `get_manifest`. Record the result; do not hit the old PoC plugin by mistake. |
| Owner mismatch / second allowed caller | Local pass; hosted pending | Synthetic identity tests verify enforcement and no fetch on denial. No second user was invited to the staging Site. Do not broaden its access for this check. |
| Credential rotation | Local pass; hosted pending | Local test models replacement and upstream rejection of the old credential for both supported auth modes. Public fixture is unauthenticated and is not a suitable target for real credentials. Validate when a controlled authenticated upstream is available, before relying on credential rotation in production. |
| Historical binary and catalog experiments | Recorded | See [PoC results](poc-results.md) and [limits](limitations.md); do not repeat payload threshold experiments. |

The old PoC Site and the independent synthetic fixture are unchanged. No real user data, account identifiers, deployment identifiers or credential values are recorded here.

## Minimal owner-only smoke check

In a fresh chat, select the newly deployed staging Site's personal plugin and run its harmless `get_catalog_version` or `get_manifest` tool. Verify it returns the synthetic fixture result and report the raw result. If tools are unavailable, check the plugin's connection and report the blocker instead of repeatedly rebuilding or publishing.

## Before tagging

- [ ] Candidate GitHub CI green on supported Node versions.
- [ ] Actual authorized invocation succeeds on the private staging plugin.
- [ ] Resolve outstanding hosted mismatch/shared access and credential rotation gates, or explicitly approve a narrower owner-only release with those findings documented as limitations and prerequisite checks for enabling shared or authenticated real upstreams.
- [ ] Review the [security model](security.md), notably the trusted ingress, shared privileges, DNS/egress assumptions and signed-link ownership. Confirm private installation and rollback instructions.
- [ ] Merge the release-readiness PR. Tag `v1.0.0` on the reviewed merge commit only after gates have passed or a narrower release has been explicitly approved; use the changelog for the release notes. Do not publish an npm package.

Do not claim a hosted test passed if only mocked or prior-PoC evidence exists. Keep detailed Site IDs and timestamps in private deployment records, not in this reusable repository.

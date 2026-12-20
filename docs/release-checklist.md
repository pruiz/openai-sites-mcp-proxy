# v1.0.0 release acceptance

A successful CI run alone is not evidence that the personal plugin delivers tool results. v1.0.0 is validated for owner-only personal use with synthetic fixtures; shared deployments, hosted caller mismatch and credential rotation against a real authenticated upstream must be validated independently before relying on them.

## Evidence (2026-12-20)

The merged v1.0.0 source passed CI on Node 22 and 24, including dependency installation and all 18 tests. A local clean installation and build on Node 24 also passed all 18 tests.

A separate owner-only Cloudflare-backed Sites staging deployment was built from the v1.0.0 runtime and pointed at the existing synthetic Cloudflare MCP fixture, with `MCP_ALLOWED_EMAILS` set to the verified owner and authentication mode `none`.

| Check | Result | Evidence / qualification |
| --- | --- | --- |
| Local build, regression and negative tests | Pass | 18 tests on Node 24, including opaque response bytes, stream handling, forbidden identities, credential filtering, synthetic replacement and old credential rejection. |
| GitHub Actions CI | Pass | Node 22 and 24 jobs completed successfully. |
| Separate owner-only staging deploy | Pass | Version 1, runtime revision 1, terminal succeeded, MCP capability ready. |
| Anonymous MCP tools/list | Pass | HTTP 401. |
| Anonymous MCP with a fabricated identity | Pass | HTTP 401. |
| Anonymous MCP with an invalid Bearer | Pass | HTTP 401. |
| Provisioning | Pass | A personal plugin ID was subsequently provisioned; management reported the plugin already installed. Hosted logs included successful relayed MCP POSTs (HTTP 200); these are consistent with discovery, not proof of a user's tool invocation. |
| Actual owner tool invocation via new staging plugin | Pass | A real authenticated call through the staging personal plugin returned `Catalog B; tool get_catalog_version`. |
| Owner mismatch / second allowed caller | Local pass; hosted pending | Synthetic identity tests verify enforcement and no fetch on denial. No second user was invited to the staging Site. Do not broaden its access for this check. |
| Credential rotation | Local pass; hosted pending | Local test models replacement and upstream rejection of the old credential for both supported auth modes. Public fixture is unauthenticated and is not a suitable target for real credentials. Validate when a controlled authenticated upstream is available, before relying on credential rotation in production. |
| Historical binary and catalog experiments | Recorded | See [PoC results](poc-results.md) and [limits](limitations.md); do not repeat payload threshold experiments. |

The legacy fixture-only PoC Site and the independent synthetic fixture are unchanged. No real user data, account identifiers, deployment identifiers or credential values are recorded here.

## Owner-only smoke check

In a fresh chat, select the deployed Site's personal plugin and run its harmless `get_catalog_version` or `get_manifest` tool. Verify it returns the synthetic fixture result and report the raw result. If tools are unavailable, check the plugin's connection and report the blocker instead of repeatedly rebuilding or publishing.

## Release status

- [x] Candidate GitHub CI green on supported Node versions.
- [x] Actual authorized invocation succeeded on the private staging plugin.
- [x] Remaining hosted mismatch/shared access and credential rotation checks documented as limitations and prerequisites for shared or authenticated real-upstream use.
- [x] Release reviewed the [security model](security.md), notably the trusted ingress, shared privileges, DNS/egress assumptions and signed-link ownership. Private installation and rollback instructions retained.
- [x] v1.0.0 tagged and published on the reviewed merge commit with the changelog as release notes. No npm package published.

Do not claim a hosted test passed if only mocked or prior-PoC evidence exists. Keep detailed Site IDs and timestamps in private deployment records, not in this reusable repository.

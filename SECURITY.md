# Security policy

## Supported versions

Security fixes are applied to the latest v1 release.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting: open the repository's Security tab and select **Report a vulnerability** (or go directly to https://github.com/pruiz/openai-sites-mcp-proxy/security/advisories/new). Do not open a public issue for a vulnerability.

Include the affected revision, deployment model, reproduction steps and impact. Redact real user data, tokens, hosting identifiers, signed URLs and other secrets.

## Scope

The relay trusts the caller identity supplied by Sites-managed ingress and requires a private Site plus an exact allowlist match. Deployments outside Sites ingress, public Sites, broad allowlists or misconfigured upstream credentials are outside the intended security boundary. See [docs/security.md](docs/security.md) for the threat model and operational guidance.

If you suspect a deployed credential was exposed, revoke it at the upstream and unpublish the Site using the Sites controls.

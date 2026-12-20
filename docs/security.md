# Security requirements for v1

## Caller trust

Keep the Site private. Trust oai-authenticated-user-email only behind Sites-managed ingress. Do not expose the same handler directly on an untrusted listener. Require both Site access and an exact email match. Reject missing, duplicate, comma-joined or malformed caller identities with the same generic 403. Never use an inbound bearer token as an identity fallback.

The Worker authorizes a caller for the entire endpoint. All allowed users share upstream privileges. Use separate deployments for different tenants or permission sets. Multiuser support targets stateless servers with shared data. Forwarded MCP session IDs do not establish user isolation. Keep stateful or user-specific services single-user until session ownership is enforced.

## Destination policy

Only trusted administrators may set the complete target. Never construct it from the caller path, Host, body, tool arguments or headers. Require HTTPS, port 443, a DNS hostname and a non-root path. Reject userinfo, query, fragment, IP literals, localhost, local names and ambiguous URL syntax. Disable redirect following.

Hostname validation cannot guarantee public network routing. Restrict destinations to reviewed services under trusted DNS control. Require platform egress controls or equivalent enforcement before allowing untrusted destination configuration. Keep existing synthetic service restrictions, including exact fixture paths. Only the built-in fixture hosts (`mcptest.io` and the Cloudflare fixture Worker) are hardcoded; treat any other public or third-party MCP endpoint as unsuitable for real credentials. Never forward a real secret to a test fixture.

## Header and secret handling

- Retain the current explicit request and response allowlists. Preserve MCP negotiation and session headers. Drop cookies, inbound credentials, platform identity, forwarding headers and upstream authentication challenges.
- Insert the configured credential only after filtering. API key fields must not override existing transport or protocol headers. Reserve X-Forwarded-*, X-Real-IP, X-HTTP-Method-Override, X-Original-URL, X-Rewrite-URL and identity or routing headers. Prefer a small explicit list of approved API key names.
- Use one scoped credential per deployment. Rotate by deploying the replacement secret, checking a harmless call and revoking the old credential. Test rollback without writing secrets to Git or logs.
- Emit only generated request IDs, method, status, duration and coarse error category. Never log payloads, query strings, header values, addresses, tokens or signed URLs.

## Release checks

Prove denied calls never invoke the fetcher. Exercise owner, second authorized caller, unauthorized caller, missing identity, configuration errors, redirects and credential stripping. Use synthetic data for hosted checks. Distinguish a platform 401 from a Worker 403. Record any cases where ingress behavior prevents attribution.

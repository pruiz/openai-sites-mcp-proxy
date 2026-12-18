# Proposed v1 runtime bindings

These settings describe the next implementation. For the current fixture build use [the deployment guide](deployment.md).

| Binding | Default | Validation |
| --- | --- | --- |
| MCP_UPSTREAM_URL | Required | One absolute HTTPS URL with an explicit endpoint path. See [destination policy](security.md). |
| MCP_ALLOWED_EMAILS | Required unless using the legacy owner binding | Comma-separated exact addresses. Use one address for personal access. |
| MCP_OWNER_EMAIL | Legacy fallback | Accept a single address only when MCP_ALLOWED_EMAILS is absent. Reject simultaneous definitions. |
| MCP_UPSTREAM_AUTH_TYPE | none | none, bearer, api_key or legacy static_token |
| MCP_UPSTREAM_TOKEN | Unset | Secret required for authenticated modes. Reject empty credentials, control characters and a token in none mode. |
| MCP_UPSTREAM_API_KEY_HEADER | X-API-Key | Only for api_key. Accept a valid X- prefixed HTTP field name subject to the reserved-header policy. |
| MCP_REQUEST_TIMEOUT_MS | 30000 | Decimal integer from 1 through 120000 for response headers. |
| MCP_LOG_LEVEL | info | off, error or info |

Invalid settings return 503 without any outbound request. Unknown authentication modes never fall back to none.

## Personal deployment

```dotenv
MCP_UPSTREAM_URL=https://mcp.example.org/mcp
MCP_ALLOWED_EMAILS=owner@example.org
MCP_UPSTREAM_AUTH_TYPE=bearer
```

Set MCP_UPSTREAM_TOKEN separately as a Site secret. Bearer mode adds the Bearer scheme. API key mode sends the raw secret in the configured header. Never include a scheme in the stored bearer token.

For shared access replace the list with owner@example.org,teammate@example.org and grant both accounts Site access separately. The owner is not implicitly added. Trim whitespace, lowercase and deduplicate. Reject blank lists, empty elements, malformed addresses, wildcards and domain rules. Never collapse plus aliases or dots.

## Migration

Keep the current owner binding and fixture URL for the first upgrade. No configuration change is needed for the existing Cloudflare fixture. Replace the owner binding and set the new list in one revision when migrating. Preserve static_token only for the existing mcptest auth-bearer endpoint and its documented public test credential. Reject bearer and API key modes on known public test services.

Apply binding changes by deploying the saved version. For rollback restore the prior compatible bindings and saved code together. Never point an existing secret at a new destination.

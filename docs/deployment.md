# Private deployment

Run `npm ci && npm test`. The build uses .openai/hosting.example.json when the local binding is absent. The example declares the MCP capability. The Worker entry point is dist/server/index.js.

For an existing Site, open its current source with Sites and retain the account-specific .openai/hosting.json in that checkout. For a new Site, let Sites assign the project ID. Build after binding and verify the packaged manifest. Keep that binding out of this GitHub repository.

Configure the following runtime values in Sites. The Worker reads bindings directly. The .env.example file documents names only.

| Binding | Use |
| --- | --- |
| MCP_OWNER_EMAIL | Set to the verified owner email. Missing or mismatched caller identity returns 403 when enabled. Leaving it unset disables this check. |
| MCP_UPSTREAM_URL | Defaults to https://mcptest.io/fixtures/echo/mcp. See src/worker.ts for the exact permitted fixtures. |
| MCP_UPSTREAM_AUTH_TYPE | Use none for Cloudflare and SondaHub. |
| MCP_UPSTREAM_TOKEN | Leave unset except for the documented public mcptest auth-bearer fixture with static_token. Never use a private credential. |

For the large ZIP experiment use https://mcp-test-fixtures.mcp-test-fixtures.workers.dev/mcp with authentication set to none.

Deploy privately through Sites. A runtime change requires deployment. The same saved version can be redeployed without rebuilding. GitHub CI only tests the source. The Makefile deploy target deliberately exits without publishing.

Verify the active version, configuration revision and owner-only policy. Check anonymous access and invoke an actual tool through the personal plugin. For rollback, restore any changed bindings and deploy the previous saved version. Verify access again.

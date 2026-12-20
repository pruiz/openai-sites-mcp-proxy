# Private deployment

This guide applies to the v1 Worker on a private ChatGPT Site. No OpenAI API key is required by the relay. For legacy PoC upgrades, see [configuration migration](configuration.md#migration).

## First installation

1. Select the reviewed repository revision (`v1.0.0` or a later reviewed commit). Use a new, owner-only private ChatGPT Site. For an existing Site, open its current source first, retain its project identity and access policy, and make an explicit upgrade rather than creating a duplicate.
2. Copy the application source into the Site checkout, excluding Git metadata, dependencies, generated builds, credentials and any other Site's hosting manifest. Use Sites to register the project and create its own `.openai/hosting.json`. The unbound `.openai/hosting.example.json` declares the MCP capability; the real manifest must also contain the assigned project ID. Keep that identity out of the reusable GitHub repository; it may be tracked in the separate Sites source repository as required for deployment.
3. Use Node 22.13+ and run `npm ci && npm test` in the bound checkout. `npm test` builds `dist/server/index.js` and its sibling modules. Package the entire deployment output, not just the entry point; verify that the packaged manifest identifies the selected Site and declares `mcp`.
4. Configure the runtime bindings below using native Sites controls. An `.env` file is not loaded by the Worker at runtime. Use a secret binding for any token (and preferably for the personal email allowlist); do not put values in source, build artifacts, chat prompts, shell history or CI.
5. Save the built source version and deploy it privately through Sites. A native deployment is successful only when it reports a terminal successful state. Confirm owner-only access, the active code version, runtime revision and MCP connection. Sites provisioning is asynchronous: allow the personal plugin to become ready before checking its catalog.
6. Install/connect the personal plugin if it is not already connected, using Sites' MCP connection information or the personal plugins UI. In a fresh conversation, select that plugin and invoke a harmless read-only tool. Check its actual output, not only that the tool is advertised.

A ready-to-use [installation prompt](installation-prompt.md) performs these steps with the supported Sites workflow. No separate external MCP registration is required for the Site plugin.

## Runtime bindings

For a disposable smoke test, use `https://mcptest.io/fixtures/echo/mcp` or the previously validated Cloudflare synthetic fixture. For a real endpoint, the administrator must review its DNS, HTTPS and data access before configuring credentials.

| Binding | Operation |
| --- | --- |
| `MCP_UPSTREAM_URL` | Required, exact reviewed HTTPS MCP endpoint. |
| `MCP_ALLOWED_EMAILS` | Required unless using the legacy owner binding. Set the verified owner's email. |
| `MCP_OWNER_EMAIL` | Legacy single-owner fallback; remove when setting the new allowlist. |
| `MCP_UPSTREAM_AUTH_TYPE` | `none` (default), `bearer`, `api_key`, or restricted legacy test mode `static_token`. |
| `MCP_UPSTREAM_TOKEN` | Secret; required for authenticated modes, absent in `none` mode. |
| `MCP_UPSTREAM_API_KEY_HEADER` | Only for `api_key`; defaults to `X-API-Key`, alternatively `X-Auth-Token`. |
| `MCP_REQUEST_TIMEOUT_MS` | Response-header deadline; defaults to 30000. |
| `MCP_LOG_LEVEL` | `info` (default), `error` or `off`. |

See [configuration](configuration.md) for precise validation and migration. A missing or malformed mandatory binding fails closed; no destination is contacted. If the allowed email does not match the authenticated caller the Worker returns 403.

## Updates and deployment boundaries

GitHub CI validates source; it does not deploy to Sites. There is no validated unattended deployment API/CLI, Terraform provider or independent catalog-refresh operation in this repository. Do not equate a push to GitHub with deployment. `make deploy` is an intentional non-publishing guard; a supported Sites-managed publish is currently the deployment step.

For a new code revision, open the same Site checkout, preserve its identity, apply the reviewed source changes, run the tests, build with its manifest and save/deploy a new version. Record the source revision, saved code version, runtime revision, deployment result and UTC time in your own private deployment records, not in Git.

For a binding-only change, save the new binding revision and redeploy the existing saved code version. No source rebuild is necessary. A same-version, no-change redeployment is also supported. Confirm that the runtime revision became active. Do not change access or reinstall the plugin by default.

When rotating a credential for the *same* reviewed endpoint, provision the replacement upstream first, set the replacement Site secret, deploy, invoke a harmless read-only tool, then revoke the old credential at the upstream. If the new call fails, restore the previous still-valid secret and redeploy. Never point an existing secret at a different endpoint: use a new Site or remove the secret and deploy a reviewed safe configuration before changing the destination. Do not put secret values in rollback notes.

## Catalog changes

An upstream catalog change does not require changing the proxy code. A Site publication is intended to refresh its plugin from the Site, but refresh can be delayed or fail; older conversations may retain old tool schemas. No independent refresh command was found in the management interface used for the PoC.

Compare direct upstream `tools/list` (using its supported authentication) to the names visible in the selected personal plugin. Check a fresh conversation and make a harmless call. If necessary, redeploy the same saved Site version with unchanged bindings and check again after provisioning settles. A successful deployment is *not* evidence that an existing conversation has a new catalog. Do not remove and reinstall a working plugin just to force a refresh.

## Verify and roll back

- Confirm owner-only access and the expected version/revision. Anonymous `POST /mcp` and a request with an invalid bearer or a fabricated identity but no valid authentication must fail. Do not send actual owner identity in a fabricated request.
- Invoke the plugin's harmless read-only tool. A plugin call exercises Sites authentication and the Worker allowlist, unlike a direct upstream probe.
- `GET /health` checks only local settings (200 or 503, subject to Sites ingress); it does not prove upstream connectivity.
- Check the [release checklist](release-checklist.md) for security and binary delivery gates. Use synthetic data for smoke tests.
- Roll back by restoring the prior compatible binding revision or rebuilding its settings from secure records (including separately retained valid credentials), and deploy the previous saved code version privately. Recheck access, health, catalog and a harmless tool. For legacy fixture-only PoC rollback, restore the old single-owner binding and exact fixture; do not disable its owner check by accident or connect it to private data.
- If a security incident is suspected, disable access/unpublish using the supported Sites controls and revoke exposed upstream credentials at the upstream. Do not rely on secret removal without deployment or on Site permissions to revoke already issued download links.

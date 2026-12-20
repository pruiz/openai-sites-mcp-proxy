# Reusable ChatGPT Sites installation prompt

Copy the text below into a ChatGPT conversation that has access to Sites and the source repository. Replace the placeholders with non-secret values. Provide actual credentials only through a supported secret-binding flow, never by pasting them into the prompt.

> Install the OpenAI Sites MCP Proxy from https://github.com/pruiz/openai-sites-mcp-proxy at the reviewed revision <tag-or-commit>. Read AGENTS.md, README.md, docs/deployment.md, docs/configuration.md and docs/security.md.
>
> Create a new owner-only private Site named <site-name> (or explicitly upgrade the existing Site <site-id-or-url>, preserving its identity and access). Deploy the repository's existing Worker implementation as-is, using its MCP capability and the Sites-supported Worker build and publication workflow. Do not scaffold a new proxy, create an independent plugin, change the upstream server or modify the GitHub repository.
>
> Use upstream <reviewed-https-mcp-endpoint>, authentication mode <none|bearer|api_key>, and the current Site owner's verified email as MCP_ALLOWED_EMAILS. Confirm the email from Site access settings; do not guess it. If updating a legacy installation, remove MCP_OWNER_EMAIL when setting MCP_ALLOWED_EMAILS. Set MCP_UPSTREAM_TOKEN through the native secret mechanism only if the mode requires it. For API key mode use X-API-Key (or explicitly requested X-Auth-Token). If no secure secret input is available, stop before deploying an authenticated upstream and ask me to set the binding securely. Delete stale mode-specific bindings when changing modes. Never forward a real secret to a test fixture.
>
> Keep the Site private and the runtime secrets separate from source. Use the Site's own .openai/hosting.json, not another deployment's. Run npm ci and npm test, package the worker and its sibling modules, and deploy using the supported Sites workflow. Keep credentials and account-specific identifiers out of the upstream GitHub repository. Do not reuse Site access credentials as upstream MCP authentication.
>
> Confirm successful deployment, active code and configuration revisions, owner-only access and the personal MCP plugin connection. Test an anonymous request and use a harmless read-only plugin tool; report any verification blocked by plugin catalog provisioning or unavailable tools. Do not republish, reinstall, broaden access or repeat discovery tests indefinitely to work around an unavailable catalog. Report exactly what succeeded and what remains pending.

For the first run use a synthetic fixture and authentication mode `none`. For subsequent installations point at the reviewed service endpoint and provision a deployment-specific scoped credential. Keep each independently authorized upstream in its own Site.

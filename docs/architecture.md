# Architecture for v1

This describes the reusable v1 Worker. Legacy fixture-only PoC deployments remain on their original code until explicitly upgraded.

## Deployment model

Each private ChatGPT Site serves one administrator-configured HTTPS MCP endpoint. Use separate Sites for different upstreams, permission levels or credentials. One allowed email is the personal default. Multiple allowed users share the same upstream principal and must be entitled to the same data and tools.

ChatGPT personal plugin → Sites ingress → Worker → remote MCP server

## Request lifecycle

1. Route only the exact /mcp path with no query. Support GET, POST and DELETE. Return 404 for unknown paths and 405 with Allow for other methods.
2. Validate local configuration without making network calls. Fail closed with 503 on invalid bindings.
3. Check the identity supplied by Sites against the configured emails. Return 403 on missing or unauthorized identity before contacting the upstream.
4. Build a fresh request to the fixed destination. Select protocol headers, then apply server-side authentication. Stream the original body. Preserve client cancellation.
5. Reject redirects without following them. Preserve upstream status codes, JSON-RPC errors, binary content and event streams. Filter response headers and force Cache-Control no-store.
6. Release timers and readers on completion, failure or disconnect. Return 502 on connection failure or redirect and 504 on timeout before response headers. After headers have been sent, terminate the stream on failure.

## Boundaries

Keep the Fetch handler and injectable fetcher for tests. Separate binding validation, caller authorization, outbound credentials, relay and logging. No MCP SDK, JSON-RPC transformations, tool aggregation, catalog cache or resource-link rewriting.

The timeout covers the wait for upstream response headers. It does not impose a total duration on SSE. Propagate cancellation during streaming and test a slow first byte separately from a long-lived response.

GET /health validates configuration locally. Return only 200 or 503 with a constant minimal body. Do not fetch the upstream or expose binding values.

See [configuration](configuration.md), [security](security.md) and [operational limits](limitations.md).

# Observed limits and operating guidance

## Binary delivery

Synthetic tests on 18 December 2026 compared embedded ZIP resources through the personal plugin with HTTPS downloads from Cloudflare.

| ZIP size | Embedded via plugin | HTTPS download |
| --- | --- | --- |
| 1, 2 and 5 MiB | SHA-256 matched the download | Successful |
| 10 and 20 MiB | Transport closed twice per size | Successful |

Direct MCP calls to Cloudflare for 10 and 20 MiB returned complete blobs matching the download hashes. The failing component and precise threshold remain unknown. Base64 increases payload size. These results concern synthetic ZIP bytes, not a guaranteed platform limit.

For larger documents have the upstream offer a short-lived scoped HTTPS link. A resource link is a separate access path. Site permissions do not protect the download. The relay cannot turn an oversized response into a link after transport failure. Flyio should expose both delivery options and avoid permanent public URLs for private content.

## Discovery

The current conversation once advertised probe A while get_catalog_version returned B. A later conversation exposed B and the two large ZIP tools. A deployment of unchanged code and bindings succeeded. Timing and causality remain unproven.

When diagnosing stale tools, compare upstream tools/list, runtime version and visible plugin names separately. Record the deployment ID and UTC time. Check a fresh conversation before taking any explicit plugin action. No independent catalog refresh operation was found in the management tools inspected.

## Scope

The proxy cannot supply delegated OAuth, per-tool authorization or private network connectivity. The hosted logs returned no events during earlier tests, including a successful control. See [the experiment record](poc-results.md).

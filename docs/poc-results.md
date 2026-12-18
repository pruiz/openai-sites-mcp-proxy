# Hosted observations

Tests on 16 December 2026 used synthetic fixtures. The imported proxy source corresponds to Sites version 3 at commit b45207ab3668e99f824d30b7ef804db6a5372698.

| Experiment | Observation |
| --- | --- |
| Runtime change | Saving revision 2 left revision 1 live until redeployment. The public bearer fixture then reported a redacted Authorization header. |
| Private ingress | Anonymous GET and POST, a supplied identity header and an invalid bearer returned 401. Worker logs were empty even for successful calls. |
| Owner check | Authenticated echo succeeded with owner matching enabled. Identity presence was inferred from the check. A second authenticated account remains untested. |
| Separate fixture Site | Public file GETs returned matching bytes. MCP initialize and tools/list still returned 401. |
| SondaHub | Direct probes returned PNG, mixed content and 512 KiB text. The proxy plugin later returned echo successfully. |
| Cloudflare | Direct discovery listed ten tools including catalog_probe_b, get_large_zip and get_large_zip_link. |
| Catalog caching | The plugin returned version B while advertising probe A. Redeploying version 3 with revision 6 unchanged succeeded. Immediate tool visibility did not establish the refresh interval. |

These observations do not establish production readiness. Direct upstream discovery alone cannot verify delivery through ChatGPT.

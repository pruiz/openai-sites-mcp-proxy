# Development plan

## 1. Reproduce the baseline

- [x] Preserve the version 3 relay, owner check, fixture allowlist and regression tests.
- [x] Verify private deployment and redeployment with unchanged configuration.
- [ ] Run CI on a clean GitHub runner and record the result.

## 2. Measure tool discovery

- [ ] Record UTC time, deployment ID, code version and configuration revision for each run.
- [ ] Compare direct tools/list, plugin get_catalog_version and visible probe names in existing and new conversations.
- [ ] Change only the upstream catalog. Measure visibility before and after a no-change redeployment. Record the first successful call to the new tool.

## 3. Verify binary delivery

- [ ] Compare embedded PDF, ZIP and large ZIP bytes against upstream SHA-256 and length. Test HTTPS links separately.
- [ ] Check native PNG dimensions and mixed content rendering. Record truncation, latency and client errors by size.

## 4. Evaluate private upstream support

- [ ] Validate owner mismatch with an authorized second test identity and document ingress behavior.
- [ ] Review outbound authentication, secret rotation, resource URL access, timeouts and payload limits before enabling private data.
- [ ] Define a Flyio pilot with synthetic flight packages, scoped credentials, acceptance tests and rollback.

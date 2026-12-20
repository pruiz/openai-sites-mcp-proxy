# Working on this repository

- Use English for code, comments and documentation.
- Run `npm ci` and `npm test` from the repository root. Keep public integration probes opt-in.
- Edit src/worker.ts and src/config.ts and add regression tests under tests/. The build regenerates dist/.
- Keep the proxy opaque. Preserve streaming, cancellation, header filtering and redirect rejection.
- Require explicit review for upstream changes. Test origin, path, credentials, query, fragment and owner mismatch. Never forward inbound cookies, identities or bearer tokens.
- Keep secrets, live hosting identifiers, generated files and user data out of Git and logs.
- Deployment is separate from commits. Do not change sharing, runtime settings or plugin state as a side effect of testing.
- Record hosted observations separately from local results. Update PLAN.md as experiments are completed.

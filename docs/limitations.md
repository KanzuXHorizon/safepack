# Limitations

- SafePack cannot guarantee a package is safe.
- A clean report is not a security certification.
- Static pattern matching can miss payloads and can produce false positives.
- Docker sandbox tracing in Phase 1 is not a full behavioral malware analysis engine.
- Valid provenance can still originate from a compromised trusted workflow.
- Live registry metadata can change between runs.
- OSV checks only report known vulnerabilities already represented in OSV data.
- `scan --signatures` depends on the installed npm CLI and registry signature/provenance support.
- SARIF and accepted-risk baselines improve CI workflow ergonomics; they do not certify package safety.

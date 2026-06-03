# Phase 1 Readiness Audit

Date: 2026-06-03

## Verdict

Phase 1 is now ready to execute as a greenfield implementation plan.

Readiness score: 8.5/10.

The plan is strong enough for an executor because it defines the product slice, command contract, implementation tasks, fixture strategy, safety boundaries, and verification gates. The remaining risk is normal implementation uncertainty around Docker behavior capture and YAML workflow edge cases.

## Strengths

- Starts with a working CLI instead of a dashboard.
- Targets npm first but preserves extension points.
- Includes GitHub Actions audit in MVP, which is necessary for TanStack-shaped failures.
- Keeps AI advisory and deterministic policy authoritative.
- Uses local fixtures instead of live malware.
- Defines build, typecheck, test, smoke, and behavioral verification.

## Gaps Found and Closed

- Added locked Phase 1 tooling choices.
- Added CLI exit-code contract.
- Added minimum JSON report shape.
- Added policy schema contract.
- Added fixture contract.
- Added Windows path support requirement.
- Added AI redaction/interface task.
- Added CI/release hygiene task.
- Added legal/ethical test boundary.
- Added telemetry/privacy requirement.

## Remaining Risks

- Docker sandbox telemetry can sprawl. Keep the first version focused on lifecycle execution evidence, stdout/stderr, exit code, and coarse network/process signals.
- GitHub Actions audit can produce false positives. Each finding should include an explanation and recommended mitigation.
- Provenance checks are Phase 2. Phase 1 must not imply it proves artifact integrity fully.
- Live registry metadata can change. Unit tests should use fixtures; live checks should be manual smoke only.

## Ready-to-execute Sequence

1. Implement Task 1 and create the TypeScript CLI skeleton.
2. Implement Task 4's policy/report data model early, because analyzers need a stable evidence shape.
3. Implement npm tarball inspection and static analyzer fixtures.
4. Implement GitHub Actions audit fixtures.
5. Add Docker sandbox only after static checks and policy output are stable.
6. Add safe install flow after blocked decisions are proven to prevent host installs.
7. Finish docs and CI last.

## Stop Conditions

Pause execution if:

- Docker sandbox requires mounting host secrets to function.
- A test needs a real malicious package.
- The implementation cannot prevent host install after a block decision.
- AI output starts influencing block/allow decisions before deterministic policy is done.


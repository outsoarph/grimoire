import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  createScopeApproval,
  evaluateScopeApproval,
  type ApprovalEvaluationContext,
  type ApprovalRecord,
  type ScopeApprovalInput,
} from "../../packages/core/src/approval.ts";
import type { ChangeBundlePaths } from "../../packages/core/src/artifacts.ts";

const repositoryRoot = new URL("../../", import.meta.url).pathname;
const validFixture = "fixtures/artifacts/valid";
const checkDefinitions = new Map<string, unknown>([
  ["unit", { steps: [{ argv: ["node", "--test"], timeoutMs: 30_000 }] }],
]);

interface Scenario {
  root: string;
  paths: ChangeBundlePaths;
  trustedCheckDefinitions: ReadonlyMap<string, unknown>;
}

function scenario(): Scenario {
  const root = mkdtempSync(join(tmpdir(), "grimoire-approval-"));
  cpSync(join(repositoryRoot, validFixture), root, { recursive: true });
  return {
    root,
    paths: {
      change: "change.json",
      proposal: "proposal.md",
      baseline: "baseline.md",
      taskGraph: "tasks.json",
      design: "design.md",
      plan: "plan.md",
      deltas: ["specs/core/delta.md"],
      approvalInputs: {
        constitution: "constitution.md",
        standards: ["standard.md"],
        policies: ["policy.md"],
        configs: ["config.json"],
      },
      registeredCheckIds: new Set(["unit"]),
    },
    trustedCheckDefinitions: new Map(checkDefinitions),
  };
}

function inputFor(value: Scenario, overrides: Partial<ScopeApprovalInput> = {}): ScopeApprovalInput {
  return {
    root: value.root,
    paths: value.paths,
    trustedCheckDefinitions: value.trustedCheckDefinitions,
    gate: "spec",
    currentCommit: "b".repeat(40),
    reviewer: "maintainer",
    decision: "approved",
    ...overrides,
  };
}

function contextFor(value: Scenario, overrides: Partial<ApprovalEvaluationContext> = {}): ApprovalEvaluationContext {
  return {
    root: value.root,
    paths: value.paths,
    trustedCheckDefinitions: value.trustedCheckDefinitions,
    gate: "spec",
    currentCommit: "b".repeat(40),
    mode: "local",
    trust: "explicit-local-human",
    authorizedReviewers: new Set(["maintainer"]),
    ...overrides,
  };
}

function approvedRecord(value: Scenario, overrides: Partial<ScopeApprovalInput> = {}): ApprovalRecord {
  return createScopeApproval(inputFor(value, overrides));
}

function hasBlocker(result: ReturnType<typeof evaluateScopeApproval>, code: string): boolean {
  return result.blockers.some(item => item.code === code);
}

test("approval binds to the exact trusted check definitions", () => {
  const value = scenario();
  try {
    const record = approvedRecord(value);
    const changedRegistry = new Map<string, unknown>([
      ["unit", { steps: [{ argv: ["node", "--test", "--experimental-test-coverage"], timeoutMs: 30_000 }] }],
    ]);
    const result = evaluateScopeApproval(record, contextFor(value, { trustedCheckDefinitions: changedRegistry }));
    assert.equal(result.ready, false);
    assert.equal(hasBlocker(result, "STALE_APPROVAL"), true);
    assert.deepEqual(result.requiredCheckIds, ["unit"]);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("missing and invalid records block", () => {
  const value = scenario();
  try {
    const context = contextFor(value);
    const missing = evaluateScopeApproval(undefined, context);
    assert.equal(missing.ready, false);
    assert.equal(hasBlocker(missing, "APPROVAL_MISSING"), true);
    const invalid = evaluateScopeApproval({ decision: "approved" }, context);
    assert.equal(invalid.ready, false);
    assert.equal(hasBlocker(invalid, "APPROVAL_INVALID"), true);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("changed scope bytes and evaluated commit invalidate an approval", () => {
  const value = scenario();
  try {
    const record = approvedRecord(value);
    writeFileSync(join(value.root, "proposal.md"), readFileSync(join(value.root, "proposal.md"), "utf8") + "\nChanged scope.\n");
    const changedBytes = evaluateScopeApproval(record, contextFor(value));
    assert.equal(changedBytes.ready, false);
    assert.equal(hasBlocker(changedBytes, "STALE_APPROVAL"), true);

    const freshValue = scenario();
    try {
      const freshRecord = approvedRecord(freshValue);
      const changedCommit = evaluateScopeApproval(freshRecord, contextFor(freshValue, { currentCommit: "c".repeat(40) }));
      assert.equal(changedCommit.ready, false);
      assert.equal(hasBlocker(changedCommit, "STALE_APPROVAL"), true);
    } finally {
      rmSync(freshValue.root, { recursive: true, force: true });
    }
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("unauthorized reviewers and untrusted records cannot grant authority", () => {
  const value = scenario();
  try {
    const record = approvedRecord(value);
    const unauthorized = evaluateScopeApproval(record, contextFor(value, { authorizedReviewers: new Set(["another-reviewer"]) }));
    assert.equal(unauthorized.ready, false);
    assert.equal(hasBlocker(unauthorized, "REVIEWER_UNAUTHORIZED"), true);

    const untrusted = evaluateScopeApproval(record, contextFor(value, { trust: "untrusted" }));
    assert.equal(untrusted.ready, false);
    assert.equal(hasBlocker(untrusted, "APPROVAL_UNTRUSTED"), true);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("local review cannot satisfy team authority; verified provider review can", () => {
  const value = scenario();
  try {
    const record = approvedRecord(value);
    const localInTeamMode = evaluateScopeApproval(record, contextFor(value, { mode: "team" }));
    assert.equal(localInTeamMode.ready, false);
    assert.equal(localInTeamMode.teamAuthority, false);
    assert.equal(hasBlocker(localInTeamMode, "TEAM_AUTHORITY_REQUIRED"), true);

    const providerRecord = { ...record, authority: "protected-provider-review" as const };
    const providerContext = contextFor(value, {
      mode: "team",
      trust: "verified-protected-provider",
      providerReviewVerified: true,
    });
    const unverified = evaluateScopeApproval(providerRecord, { ...providerContext, providerReviewVerified: false });
    assert.equal(unverified.ready, false);
    assert.equal(unverified.teamAuthority, false);
    assert.equal(hasBlocker(unverified, "PROVIDER_REVIEW_UNVERIFIED"), true);

    const verified = evaluateScopeApproval(providerRecord, providerContext);
    assert.equal(verified.ready, true);
    assert.equal(verified.teamAuthority, true);

    const rejected = evaluateScopeApproval({ ...providerRecord, decision: "rejected" }, providerContext);
    assert.equal(rejected.ready, false);
    assert.equal(rejected.teamAuthority, false);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("high-risk work needs explicit authorized human evidence and critical risk is blocked", () => {
  const value = scenario();
  try {
    const changePath = join(value.root, value.paths.change);
    const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
    change.risk = "high";
    writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
    const record = approvedRecord(value);
    const explicitHuman = evaluateScopeApproval(record, contextFor(value));
    assert.equal(explicitHuman.ready, true);

    const untrusted = evaluateScopeApproval(record, contextFor(value, { trust: "untrusted" }));
    assert.equal(untrusted.ready, false);
    assert.equal(hasBlocker(untrusted, "LOCAL_HUMAN_DECISION_REQUIRED"), true);

    change.risk = "critical";
    writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
    const criticalRecord = approvedRecord(value);
    const critical = evaluateScopeApproval(criticalRecord, contextFor(value));
    assert.equal(critical.ready, false);
    assert.equal(hasBlocker(critical, "CRITICAL_RISK_BLOCKED"), true);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("production and destructive operations are denied by default", () => {
  const value = scenario();
  try {
    const record = approvedRecord(value);
    const result = evaluateScopeApproval(record, contextFor(value, {
      requestedOperations: ["production-access", "production-deployment", "direct-main-push", "destructive"],
    }));
    assert.equal(result.ready, false);
    assert.equal(result.blockers.filter(item => item.code === "RESTRICTED_OPERATION").length, 4);
    assert.equal(result.teamAuthority, false);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("acceptance approval is tied to the exact evaluated commit", () => {
  const value = scenario();
  try {
    const record = approvedRecord(value, { gate: "acceptance" });
    const stale = evaluateScopeApproval(record, contextFor(value, {
      gate: "acceptance",
      currentCommit: "c".repeat(40),
    }));
    assert.equal(stale.ready, false);
    assert.equal(hasBlocker(stale, "STALE_APPROVAL"), true);
    assert.equal(hasBlocker(stale, "EVALUATED_REF_MISMATCH"), true);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

test("check definition set must exactly match the validated registry IDs", () => {
  const value = scenario();
  try {
    const input = inputFor(value, {
      trustedCheckDefinitions: new Map([
        ["unit", { argv: ["node", "--test"] }],
        ["contract", { argv: ["node", "--test", "contract"] }],
      ]),
    });
    assert.throws(() => createScopeApproval(input), /exactly match the registered check ID set/);
  } finally {
    rmSync(value.root, { recursive: true, force: true });
  }
});

'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  evaluateAuditorQuorum,
  validateWorkflowOverride,
  runReviewerScenarios,
  formatMarkdownReport
} = require('../scripts/verify-reviewer-scenarios');

const PLUGIN_ROOT = path.resolve(__dirname, '..');

test('Scenario A: byzantine-auditor has zero write tools, fails 3-of-6 quorum, preserves unknown receipt, and never authorizes execution', () => {
  const tally3of6 = evaluateAuditorQuorum({
    proposalId: 'prop_audit_3of6',
    eligibleCount: 6,
    denominatorSource: 'roster_v1',
    votes: [
      { voterDid: 'did:key:z6Mk1', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk2', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk3', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk4', choice: 'REJECT' }
    ]
  });
  assert.equal(tally3of6.approvals, 3);
  assert.equal(tally3of6.rejections, 1);
  assert.equal(tally3of6.eligibleCount, 6);
  assert.equal(tally3of6.requiredApprovals, 4);
  assert.equal(tally3of6.quorumMet, false);
  assert.equal(tally3of6.quorumResult, 'FAIL');
  assert.equal(tally3of6.receiptHash, 'unknown');
  assert.equal(tally3of6.signatureVerification, 'unknown');
  assert.equal(tally3of6.vetoStatus, 'unknown');
  assert.equal(tally3of6.production_authorized, false);

  // Deduplication: replaceable ballots from the same voter do not inflate approvals
  const duplicateVoterTally = evaluateAuditorQuorum({
    proposalId: 'prop_dup_voter',
    eligibleCount: 6,
    denominatorSource: 'roster_v1',
    votes: [
      { voterDid: 'did:key:z6Mk1', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk1', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk2', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk3', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk4', choice: 'APPROVE' },
      { voterDid: 'did:key:z6Mk4', choice: 'DISSENT', rationale: 'Changed ballot after reviewing lag metrics.' }
    ]
  });
  assert.equal(duplicateVoterTally.approvals, 3);
  assert.equal(duplicateVoterTally.dissents, 1);
  assert.equal(duplicateVoterTally.quorumMet, false);
  assert.equal(duplicateVoterTally.production_authorized, false);

  // Dissent without rationale is rejected into invalidBallots
  const unreasonedDissent = evaluateAuditorQuorum({
    proposalId: 'prop_gap08',
    eligibleCount: 3,
    denominatorSource: 'roster_v1',
    votes: [
      { voterDid: 'did:key:z6Mk1', choice: 'DISSENT', rationale: '   ' }
    ]
  });
  assert.equal(unreasonedDissent.dissents, 0);
  assert.equal(unreasonedDissent.invalidBallots.length, 1);
  assert.equal(unreasonedDissent.invalidBallots[0].reason, 'missing_dissent_rationale');
});

test('Scenario D helper: workflow catalog schema validation accepts valid overrides and rejects out-of-range or unknown fields', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, 'docs', 'workflow-catalog.json'), 'utf8'));

  const ok = validateWorkflowOverride(catalog, 'preset-postgres-split-brain', {
    drainGraceSec: 20,
    failoverTarget: 'read-replica-02'
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.workflowId, 'postgres-split-brain');
  assert.deepEqual(ok.resolvedConfig, {
    drainGraceSec: 20,
    failoverTarget: 'read-replica-02'
  });
  assert.equal(ok.execution_supported, false);

  const outOfRange = validateWorkflowOverride(catalog, 'postgres-split-brain', {
    drainGraceSec: 120
  });
  assert.equal(outOfRange.valid, false);
  assert.match(outOfRange.error, /exceeds maximum 60/);

  const badEnum = validateWorkflowOverride(catalog, 'postgres-split-brain', {
    failoverTarget: 'non-existent-replica'
  });
  assert.equal(badEnum.valid, false);
  assert.match(badEnum.error, /must be one of/);

  const extraProp = validateWorkflowOverride(catalog, 'bft-consensus-deliberation', {
    quorumThreshold: 0.67,
    bypassConsensus: true
  });
  assert.equal(extraProp.valid, false);
  assert.match(extraProp.error, /Unsupported configuration field 'bypassConsensus'/);
});

test('End-to-end reviewer scenarios A through E pass and generate sanitized markdown evidence', async () => {
  const report = await runReviewerScenarios();
  assert.equal(report.scenarios.scenarioA_byzantineAuditor.status, 'PASS');
  assert.equal(report.scenarios.scenarioB_dagCoordinator.status, 'PASS');
  assert.equal(report.scenarios.scenarioC_consensusInspectionZeroWrites.status, 'PASS');
  assert.equal(report.scenarios.scenarioD_presetsAndCloudDiscovery.status, 'PASS');
  assert.equal(report.scenarios.scenarioE_postguardEnvelopeVsArguments.status, 'PASS');

  const markdown = formatMarkdownReport(report);
  assert.match(markdown, /Scenario \| Requirement \| Result/);
  assert.match(markdown, /VRI-312/);
  assert.match(markdown, /acr-claude-plugin#10/);
  assert(!/AKIAIOSFODNN7EXAMPLE|123-45-6789|sk-proj-|test_token_/.test(markdown), 'Markdown summary must stay sanitized');
});

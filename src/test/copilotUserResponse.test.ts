import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCopilotUserResponse } from '../copilotUserResponse';

const SAMPLE_RESPONSE = {
    login: 'octocat',
    copilot_plan: 'individual_max',
    quota_reset_date: '2027-01-01',
    quota_reset_date_utc: '2027-01-01T00:00:00.000Z',
    quota_snapshots: {
        chat: { entitlement: 0, remaining: 0, percent_remaining: 100, unlimited: true, quota_id: 'chat' },
        completions: { entitlement: 0, remaining: 0, percent_remaining: 100, unlimited: true, quota_id: 'completions' },
        premium_interactions: { entitlement: 20000, remaining: 14011, percent_remaining: 70.055, unlimited: false, quota_id: 'premium_interactions' },
    },
};

function withPremium(premium: object, overrides: object = {}): string {
    return JSON.stringify({ ...SAMPLE_RESPONSE, ...overrides, quota_snapshots: { premium_interactions: premium } });
}

test('parses premium request usage from a typical response', () => {
    const quota = parseCopilotUserResponse(JSON.stringify(SAMPLE_RESPONSE));

    assert.equal(quota.plan, 'individual_max');
    assert.equal(quota.unlimited, false);
    assert.equal(quota.entitlement, 20000);
    assert.equal(quota.used, 5989);
    assert.ok(Math.abs(quota.usedPercent - 29.945) < 1e-9);
    assert.equal(quota.resetDate, '2027-01-01T00:00:00.000Z');
});

test('falls back to the local reset date when the UTC one is missing', () => {
    const quota = parseCopilotUserResponse(withPremium(SAMPLE_RESPONSE.quota_snapshots.premium_interactions, { quota_reset_date_utc: undefined }));

    assert.equal(quota.resetDate, '2027-01-01');
});

test('clamps usage to 100% when over quota', () => {
    const quota = parseCopilotUserResponse(withPremium({ entitlement: 300, remaining: -20, percent_remaining: -6.67, unlimited: false }));

    assert.equal(quota.usedPercent, 100);
});

test('reports unlimited plans', () => {
    const quota = parseCopilotUserResponse(withPremium({ entitlement: 0, remaining: 0, percent_remaining: 100, unlimited: true }));

    assert.equal(quota.unlimited, true);
});

test('throws when the response has no premium request quota', () => {
    assert.throws(() => parseCopilotUserResponse(JSON.stringify({ copilot_plan: 'free' })), /No premium request quota/);
});

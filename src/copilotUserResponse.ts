export interface CopilotQuota {
    plan: string;
    unlimited: boolean;
    entitlement: number;
    used: number;
    usedPercent: number;
    resetDate?: string;
}

interface QuotaSnapshot {
    entitlement?: number;
    remaining?: number;
    percent_remaining?: number;
    unlimited?: boolean;
}

interface CopilotUserResponse {
    copilot_plan?: string;
    quota_reset_date?: string;
    quota_reset_date_utc?: string;
    quota_snapshots?: { premium_interactions?: QuotaSnapshot };
}

export function parseCopilotUserResponse(body: string): CopilotQuota {
    const data = JSON.parse(body) as CopilotUserResponse;
    const snapshot = data.quota_snapshots?.premium_interactions;
    if (!snapshot) {
        throw new Error(`No premium request quota found for this account. Response: ${body}`);
    }

    const entitlement = snapshot.entitlement ?? 0;
    return {
        plan: data.copilot_plan ?? 'unknown',
        unlimited: snapshot.unlimited ?? false,
        entitlement,
        used: Math.max(0, entitlement - (snapshot.remaining ?? entitlement)),
        usedPercent: clampPercent(100 - (snapshot.percent_remaining ?? 100)),
        resetDate: data.quota_reset_date_utc ?? data.quota_reset_date,
    };
}

function clampPercent(value: number): number {
    return Math.min(100, Math.max(0, value));
}

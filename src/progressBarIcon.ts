// Must match STEP_PERCENT and ICON_PREFIX in scripts/build-progress-bar-font.js; enforced by src/test/progressBarIcon.test.ts.
export const PROGRESS_ICON_PREFIX = 'copilot-usage-bar';
export const PROGRESS_ICON_STEP_PERCENT = 5;

export function progressBarIconId(usedPercent: number): string {
    const step = Math.round(usedPercent / PROGRESS_ICON_STEP_PERCENT) * PROGRESS_ICON_STEP_PERCENT;
    return `${PROGRESS_ICON_PREFIX}-${step}`;
}

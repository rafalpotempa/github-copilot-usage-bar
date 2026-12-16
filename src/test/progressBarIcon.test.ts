import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test } from 'node:test';
import { progressBarIconId } from '../progressBarIcon';

const ROOT = path.resolve(__dirname, '..', '..');

interface IconContribution {
    default: { fontPath: string; fontCharacter: string };
}

function contributedIcons(): Record<string, IconContribution> {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    return manifest.contributes.icons;
}

test('package.json contributes exactly the icons the status bar can request', () => {
    const requested = new Set<string>();
    for (let percent = 0; percent <= 100; percent += 0.5) {
        requested.add(progressBarIconId(percent));
    }

    assert.deepEqual([...requested].sort(), Object.keys(contributedIcons()).sort());
});

test('every contributed icon points to an existing font file', () => {
    for (const [id, icon] of Object.entries(contributedIcons())) {
        assert.ok(fs.existsSync(path.join(ROOT, icon.default.fontPath)), `${id}: missing ${icon.default.fontPath}`);
    }
});

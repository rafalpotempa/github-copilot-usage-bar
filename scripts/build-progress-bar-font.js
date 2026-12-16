// Generates media/progress-bar.ttf with one pill-shaped progress bar glyph per STEP_PERCENT and registers them as icons in package.json.
const fs = require('fs');
const path = require('path');
const svg2ttf = require('svg2ttf');

const STEP_PERCENT = 5;
const ICON_PREFIX = 'copilot-usage-bar';
const FONT_FILE = 'media/progress-bar.ttf';
const FIRST_CODE_POINT = 0xe000;

const EM = 1000;
const GLYPH_WIDTH = 3000;
const BAR = { x: 60, y: 180, width: 2880, height: 640 };
const OUTLINE_THICKNESS = 80;
const FILL_GAP = 70;

const root = path.resolve(__dirname, '..');

function main() {
    const steps = [];
    for (let percent = 0; percent <= 100; percent += STEP_PERCENT) {
        steps.push({ percent, codePoint: FIRST_CODE_POINT + steps.length });
    }
    writeFont(steps);
    registerIcons(steps);
    console.log(`Wrote ${steps.length} glyphs to ${FONT_FILE}`);
}

function writeFont(steps) {
    const glyphs = steps
        .map(({ percent, codePoint }) => `<glyph glyph-name="${ICON_PREFIX}-${percent}" unicode="&#x${codePoint.toString(16)};" horiz-adv-x="${GLYPH_WIDTH}" d="${barPath(percent)}"/>`)
        .join('\n');
    const svgFont = `<?xml version="1.0" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg"><defs>
<font id="${ICON_PREFIX}" horiz-adv-x="${GLYPH_WIDTH}">
<font-face font-family="${ICON_PREFIX}" units-per-em="${EM}" ascent="${EM}" descent="0"/>
<missing-glyph horiz-adv-x="0"/>
${glyphs}
</font></defs></svg>`;
    const ttf = svg2ttf(svgFont, { ts: 0 });
    fs.writeFileSync(path.join(root, FONT_FILE), Buffer.from(ttf.buffer));
}

function registerIcons(steps) {
    const packagePath = path.join(root, 'package.json');
    const manifest = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    manifest.contributes.icons = Object.fromEntries(
        steps.map(({ percent, codePoint }) => [
            `${ICON_PREFIX}-${percent}`,
            {
                description: `Copilot usage progress bar at ${percent}%`,
                default: { fontPath: FONT_FILE, fontCharacter: `\\${codePoint.toString(16).toUpperCase()}` },
            },
        ]),
    );
    fs.writeFileSync(packagePath, `${JSON.stringify(manifest, null, 2)}\n`);
}

function barPath(percent) {
    const outer = pill(BAR.x, BAR.y, BAR.width, BAR.height, false);
    const inset = OUTLINE_THICKNESS;
    const inner = pill(BAR.x + inset, BAR.y + inset, BAR.width - 2 * inset, BAR.height - 2 * inset, true);
    if (percent === 0) {
        return `${outer} ${inner}`;
    }

    const fillInset = OUTLINE_THICKNESS + FILL_GAP;
    const fillHeight = BAR.height - 2 * fillInset;
    const maxFillWidth = BAR.width - 2 * fillInset;
    const fillWidth = fillHeight + (maxFillWidth - fillHeight) * (percent / 100);
    const fill = pill(BAR.x + fillInset, BAR.y + fillInset, fillWidth, fillHeight, false);
    return `${outer} ${inner} ${fill}`;
}

// A stadium shape; reversed contours cut holes under the nonzero fill rule.
function pill(x, y, width, height, reversed) {
    const r = height / 2;
    const left = x + r;
    const right = x + width - r;
    const top = y + height;
    if (reversed) {
        return `M${left} ${y}A${r} ${r} 0 0 0 ${left} ${top}L${right} ${top}A${r} ${r} 0 0 0 ${right} ${y}Z`;
    }
    return `M${left} ${y}L${right} ${y}A${r} ${r} 0 0 1 ${right} ${top}L${left} ${top}A${r} ${r} 0 0 1 ${left} ${y}Z`;
}

main();

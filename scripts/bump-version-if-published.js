// Bumps the version only when package.json matches the latest version on the Marketplace.
// Usage: node scripts/bump-version-if-published.js <patch|minor|major|x.y.z>

const { execSync } = require('child_process');
const path = require('path');

const bump = process.argv[2] || 'patch';
const manifest = require(path.join(__dirname, '..', 'package.json'));
const extensionId = `${manifest.publisher}.${manifest.name}`;

const publishedVersion = getPublishedVersion(extensionId);

if (publishedVersion === manifest.version) {
    console.log(`${manifest.version} is already on the Marketplace, bumping (${bump}).`);
    execSync(`npm version ${bump} --no-git-tag-version`, { stdio: 'inherit' });
} else {
    console.log(`Marketplace has ${publishedVersion ?? 'no version'}, publishing local ${manifest.version} as is.`);
}

function getPublishedVersion(id) {
    try {
        const output = execSync(`npx vsce show ${id} --json`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
        return JSON.parse(output).versions?.[0]?.version;
    } catch {
        return undefined;
    }
}

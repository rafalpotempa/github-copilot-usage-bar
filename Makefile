.PHONY: test regenerate-lock bump build publish

# Version bump for make publish: patch, minor, major, or an explicit version like 1.2.0.
BUMP ?= patch

test:
	npm test

# npm version bumps package.json and package-lock.json together.

bump:
	node scripts/bump-version-if-published.js $(BUMP)

# Packages the extension into github-copilot-usage-bar-<version>.vsix.
build: test
	npm run package

# Bumps only if the local version is already on the Marketplace.
publish: bump test
	npx vsce publish

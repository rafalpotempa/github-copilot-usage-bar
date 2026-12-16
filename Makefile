.PHONY: test regenerate-lock

test:
	npm test

regenerate-lock:
	node -e "require('fs').rmSync('package-lock.json', { force: true }); require('fs').rmSync('node_modules', { recursive: true, force: true })"
	npm install

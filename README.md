![logo](media/icon.png)

# GitHub Copilot Usage Bar


Shows your GitHub Copilot premium request usage as a pill-shaped progress bar with a percentage in the VS Code status bar. Click it to refresh; hover for details (plan, used/total, reset date).

![showcase](media/showcase.png)

The bar is drawn with a custom icon font ([media/progress-bar.ttf](media/progress-bar.ttf)) containing one glyph per 5% step, so it follows the status bar's text color in any theme.

It signs in with your existing GitHub account in VS Code and reads usage from GitHub's `copilot_internal/user` endpoint (an undocumented API that may change). Requests go over Node's `http2` module because VS Code's patched `https`/`fetch` can stall in the extension host; as a result, VS Code proxy settings are not applied. Logs are in the "Copilot Usage Bar" Output channel (set log level to Trace for request details).

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `githubCopilotUsageBar.refreshIntervalMinutes` | `5` | Refresh interval |
| `githubCopilotUsageBar.priority` | `100.1` | Status bar priority; the default matches the Copilot icon so the bar sits right next to it |
| `githubCopilotUsageBar.warningPercent` | `75` | Warning color threshold |
| `githubCopilotUsageBar.criticalPercent` | `90` | Critical color threshold |

## Development

```
npm install
npm run compile
```

To change the bar's shape, edit [scripts/build-progress-bar-font.js](scripts/build-progress-bar-font.js) and run `npm run build:font`; it regenerates the font and the `contributes.icons` entries in `package.json`.

Press F5 in VS Code (the "Run Extension" launch config) to open an Extension Development Host with the extension loaded.

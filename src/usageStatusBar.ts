import * as vscode from 'vscode';
import { fetchCopilotQuota, getGitHubSession } from './copilotQuota';
import { CopilotQuota } from './copilotUserResponse';
import { progressBarIconId } from './progressBarIcon';

const REFRESH_COMMAND = 'githubCopilotUsageBar.refresh';

export class UsageStatusBar implements vscode.Disposable {
    private item: vscode.StatusBarItem;
    private timer: NodeJS.Timeout | undefined;
    private readonly log = vscode.window.createOutputChannel('Copilot Usage Bar', { log: true });
    private readonly disposables: vscode.Disposable[] = [this.log];

    constructor() {
        this.item = this.createItem();
        this.disposables.push(
            vscode.commands.registerCommand(REFRESH_COMMAND, () => this.refresh(true)),
            vscode.authentication.onDidChangeSessions((e) => {
                if (e.provider.id === 'github') {
                    this.refresh(false);
                }
            }),
            vscode.workspace.onDidChangeConfiguration((e) => {
                if (!e.affectsConfiguration('githubCopilotUsageBar')) {
                    return;
                }
                if (e.affectsConfiguration('githubCopilotUsageBar.priority')) {
                    this.item.dispose();
                    this.item = this.createItem();
                }
                this.schedule();
                this.refresh(false);
            }),
        );
        this.schedule();
        this.refresh(false);
    }

    dispose(): void {
        clearInterval(this.timer);
        this.item.dispose();
        this.disposables.forEach((d) => d.dispose());
    }

    private createItem(): vscode.StatusBarItem {
        // Copilot's own entry is anchored right of Language Mode (priority 100.1); sharing that priority places this item right after Copilot.
        const priority = this.config().get<number>('priority', 100.1);
        const item = vscode.window.createStatusBarItem('githubCopilotUsageBar', vscode.StatusBarAlignment.Right, priority);
        item.name = 'Copilot Usage';
        item.command = REFRESH_COMMAND;
        item.text = '$(sync~spin)';
        item.show();
        return item;
    }

    private schedule(): void {
        clearInterval(this.timer);
        const minutes = this.config().get<number>('refreshIntervalMinutes', 5);
        this.timer = setInterval(() => this.refresh(false), minutes * 60_000);
    }

    private async refresh(interactive: boolean): Promise<void> {
        this.log.info(`Refreshing (interactive: ${interactive})`);
        try {
            const session = await getGitHubSession(interactive);
            if (!session) {
                this.log.info('No GitHub session');
                this.showMessage('$(account) Copilot usage', 'Click to sign in to GitHub');
                return;
            }
            this.log.info(`Using GitHub session for ${session.account.label} (scopes: ${session.scopes.join(', ')})`);
            const quota = await fetchCopilotQuota(session, (message) => this.log.trace(message));
            this.log.info(`Quota: ${JSON.stringify(quota)}`);
            this.showQuota(quota);
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            this.log.error(`Refresh failed: ${reason}`);
            this.showMessage('$(warning) Copilot usage', `Failed to load usage: ${reason}\n\nClick to retry`);
        }
    }

    private showQuota(quota: CopilotQuota): void {
        const config = this.config();
        if (quota.unlimited) {
            this.showMessage('Copilot ∞', `Plan: ${quota.plan}\nPremium requests: unlimited`);
            return;
        }

        const percent = Math.round(quota.usedPercent);
        this.item.text = `$(${progressBarIconId(quota.usedPercent)}) ${percent}%`;
        this.item.backgroundColor = undefined;
        if (percent >= config.get<number>('criticalPercent', 90)) {
            this.item.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
        } else if (percent >= config.get<number>('warningPercent', 75)) {
            this.item.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        }

        const reset = quota.resetDate ? `\nResets: ${new Date(quota.resetDate).toLocaleDateString()}` : '';
        this.item.tooltip = `Copilot premium requests (${quota.plan})\nUsed: ${quota.used} / ${quota.entitlement} (${percent}%)${reset}\n\nClick to refresh`;
    }

    private showMessage(text: string, tooltip: string): void {
        this.item.text = text;
        this.item.tooltip = tooltip;
        this.item.backgroundColor = undefined;
    }

    private config(): vscode.WorkspaceConfiguration {
        return vscode.workspace.getConfiguration('githubCopilotUsageBar');
    }
}

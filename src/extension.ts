import * as vscode from 'vscode';
import { UsageStatusBar } from './usageStatusBar';

export function activate(context: vscode.ExtensionContext): void {
    context.subscriptions.push(new UsageStatusBar());
}

export function deactivate(): void {}

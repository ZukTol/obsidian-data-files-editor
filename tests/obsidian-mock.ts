import type {Menu, TAbstractFile, ViewCreator} from "obsidian";

export const notices: string[] = [];

type FileMenuHandler = (menu: Menu, file: TAbstractFile) => void;

export class Plugin {
	data: unknown = null;
	views: Array<{type: string; creator: ViewCreator}> = [];
	extensions: Array<{extensions: string[]; viewType: string}> = [];
	fileMenuHandlers: FileMenuHandler[] = [];
	cleanups: Array<() => unknown> = [];
	private settingsTabReady: () => void = () => undefined;
	settingsTabAdded = new Promise<void>(resolve => this.settingsTabReady = resolve);
	app: {viewRegistry?: unknown; workspace: {on: (name: string, callback: FileMenuHandler) => unknown}} = {
		workspace: {
			on: (_name: string, callback: FileMenuHandler) => {
				this.fileMenuHandlers.push(callback);
				return {};
			}
		}
	};

	async loadData(): Promise<unknown> {
		return this.data;
	}

	menuFor(file: TAbstractFile) {
		const commands: Array<{title: string; click: () => Promise<void>}> = [];
		const menuItem = {
			title: "",
			setTitle(title: string) { this.title = title; return this; },
			setIcon() { return this; },
			onClick(click: () => Promise<void>) { commands.push({title: this.title, click}); }
		};
		const menu = {addItem: (callback: (item: typeof menuItem) => void) => callback(menuItem)};
		for (const handler of this.fileMenuHandlers)
			handler(menu as unknown as Menu, file);
		return commands;
	}

	registerView(type: string, creator: ViewCreator): void {
		this.views.push({type, creator});
	}

	registerExtensions(extensions: string[], viewType: string): void {
		// Mirror Obsidian, which forwards to the app's view registry when one exists.
		(this.app.viewRegistry as {registerExtensions?: (extensions: string[], viewType: string) => void} | undefined)
			?.registerExtensions?.(extensions, viewType);
		this.extensions.push({extensions, viewType});
	}

	registerEvent(): void {
	}

	register(cleanup: () => unknown): void {
		this.cleanups.push(cleanup);
	}

	unload(): void {
		for (const cleanup of this.cleanups.splice(0))
			cleanup();
		for (const entry of this.extensions.splice(0))
			(this.app.viewRegistry as {unregisterExtensions?: (extensions: string[]) => void} | undefined)
				?.unregisterExtensions?.(entry.extensions);
	}

	addSettingTab(): void {
		this.settingsTabReady();
	}
}

export class PluginSettingTab {
	constructor(..._args: unknown[]) {
	}
}

export class TFile {
}

export const Platform = {isDesktop: false};

export class FileSystemAdapter {
	constructor(readonly getFullPath: (path: string) => string) {}
}

export class Setting {
}

export function normalizePath(path: string): string {
	return path.replace(/^\/+/, "").replace(/\/{2,}/g, "/");
}

export class Notice {
	constructor(message: string) {
		notices.push(message);
	}
}

export class TextFileView {
	file: {name: string} | null = null;
	saved: Array<boolean | undefined> = [];

	constructor(..._args: unknown[]) {
	}

	async save(clear?: boolean): Promise<void> {
		this.saved.push(clear);
	}

	async onUnloadFile(): Promise<void> {}

	async onRename(): Promise<void> {}

	onClose(): Promise<void> {
		return Promise.resolve();
	}
}

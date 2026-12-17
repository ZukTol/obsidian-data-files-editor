import {Notice, Plugin, TFile, WorkspaceLeaf} from 'obsidian';
import LoaderSettingTab from './loader-settings-tab';
import * as constants from './constants'
import {createUntitledFile} from "./services/file-creation";
import BaseView from "./views/base-view";
import JsonView from "./views/json-view";
import JsonlView from "./views/jsonl-view";
import TxtView from "./views/txt-view";
import YamlView from "./views/yaml-view";
import {DEFAULT_SETTINGS, LoaderPluginSettings} from "./loader-plugin-settings";
import {registerExtensionsSafely} from "./services/extension-registration";

export default class LoaderPlugin extends Plugin {
	settings: LoaderPluginSettings;
	private creationQueue = Promise.resolve();

	onload(): void {
		void this.loadSettings().then(() => {
			// Add the settings tab first so it stays available even if a format fails to register.
			this.addSettingTab(new LoaderSettingTab(this.app, this));

			const registrations: Array<[string, () => void]> = [
				["TXT", () => this.TryRegisterTxt()],
				["JSON", () => this.tryRegisterJson()],
				["JSONL", () => this.tryRegisterJsonl()],
				["XML", () => this.tryRegisterXml()],
				["YAML", () => this.tryRegisterYaml()],
			];
			for (const [format, register] of registrations) {
				try {
					register();
				} catch (error) {
					console.error(`Data Files Editor: failed to register ${format} support.`, error);
				}
			}
		}).catch((error: unknown) => {
			console.error("Data Files Editor: failed to load.", error);
		});
	}
	
	private TryRegisterTxt(): void {
		if (this.settings.doLoadTxt || this.settings.doLoadXml)
			this.registerView(constants.VIEW_TYPE_TXT, (leaf: WorkspaceLeaf) => new TxtView(leaf, this));

		if (this.settings.doLoadTxt)
			registerExtensionsSafely(this, [constants.EXT_TXT], constants.VIEW_TYPE_TXT);

		if (this.settings.doCreateTxt)
			this.registerContextMenuCommand(constants.EXT_TXT);
	}

	private tryRegisterJson(): void {
		if (this.settings.doLoadJson) {
			this.registerView(constants.VIEW_TYPE_JSON, (leaf: WorkspaceLeaf) => new JsonView(leaf, this));
			registerExtensionsSafely(this, [constants.EXT_JSON], constants.VIEW_TYPE_JSON);
		}

		if (this.settings.doCreateJson)
			this.registerContextMenuCommand(constants.EXT_JSON);
	}

	private tryRegisterJsonl(): void {
		if (this.settings.doLoadJsonl) {
			this.registerView(constants.VIEW_TYPE_JSONL, (leaf: WorkspaceLeaf) => new JsonlView(leaf, this));
			registerExtensionsSafely(this, [constants.EXT_JSONL], constants.VIEW_TYPE_JSONL);
		}

		if (this.settings.doCreateJsonl)
			this.registerContextMenuCommand(constants.EXT_JSONL);
	}

	private tryRegisterXml(): void {
		if (this.settings.doLoadXml)
			registerExtensionsSafely(this, [constants.EXT_XML, constants.EXT_XSD], constants.VIEW_TYPE_TXT);

		if (this.settings.doCreateXml) {
			this.registerContextMenuCommand(constants.EXT_XML);
		}
	}

	private tryRegisterYaml(): void {
		if (this.settings.doLoadYaml) {
			this.registerView(constants.VIEW_TYPE_YAML, (leaf: WorkspaceLeaf) => new YamlView(leaf, this));
			registerExtensionsSafely(this, [constants.EXT_YAML, constants.EXT_YML], constants.VIEW_TYPE_YAML);
		}
		if (this.settings.doCreateYaml)
			this.registerContextMenuCommand(constants.EXT_YAML);
	}

	onunload(): void {
	}

	async loadSettings(): Promise<void> {
		const loadedSettings: unknown = await this.loadData();
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			loadedSettings && typeof loadedSettings === "object" ? loadedSettings : {}
		);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	private registerContextMenuCommand(fileExt: string): void {
		this.registerEvent(
			this.app.workspace.on("file-menu", (menu, file) => {
				const parent = file instanceof TFile ? file.parent : file;

				menu.addItem((item) => {
					item
						.setTitle(`Create .${fileExt} file`)
						.setIcon("document")
						.onClick(() => {
							if (parent)
								this.creationQueue = this.creationQueue.then(() => this.createFile(parent.path, fileExt));
							return this.creationQueue;
						});
				});
			})
		);
	}

	private async createFile(dirPath: string, extension: string): Promise<void> {
		try {
			const file = await createUntitledFile(this.app.vault, dirPath, extension);
			const leaf = this.app.workspace.getLeaf(false);
			await leaf.openFile(file, {active: true});
			const {view} = leaf;
			if (view.getViewType() === "empty")
				new Notice(`Created ${file.path}, but Obsidian could not open it.`);
			else if (view instanceof BaseView && view.file === file)
				view.startNaming(file);
		} catch (error) {
			new Notice(error instanceof Error ? error.message : String(error));
		}
	}
}

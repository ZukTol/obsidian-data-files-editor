import {strict as assert} from "node:assert";
import type {Plugin} from "obsidian";
import LoaderPlugin from "../src/main";
import {registerExtensionsSafely} from "../src/services/extension-registration";
import {Plugin as PluginMock} from "./obsidian-mock";

/** Mimics Obsidian's internal view registry, which throws for extensions it already knows. */
class FakeViewRegistry {
	typeByExtension: Record<string, string | undefined>;
	updates = 0;

	constructor(initial: Record<string, string | undefined>) {
		this.typeByExtension = {...initial};
	}

	registerExtensions(extensions: string[], viewType: string): void {
		for (const extension of extensions)
			if (Object.prototype.hasOwnProperty.call(this.typeByExtension, extension))
				throw new Error(`Attempting to register an existing file extension "${extension}"`);
		for (const extension of extensions)
			this.typeByExtension[extension] = viewType;
		this.updates++;
	}

	unregisterExtensions(extensions: string[]): void {
		for (const extension of extensions)
			delete this.typeByExtension[extension];
		this.updates++;
	}

	trigger(): void {
		this.updates++;
	}

	has(extension: string): boolean {
		return Object.prototype.hasOwnProperty.call(this.typeByExtension, extension);
	}
}

const ALL_ENABLED = {
	doLoadTxt: true, doCreateTxt: true,
	doLoadXml: true, doCreateXml: true,
	doLoadJson: true, doCreateJson: true,
	doLoadJsonl: true, doCreateJsonl: true,
	doLoadYaml: true, doCreateYaml: true
};

const PLUGIN_EXTENSIONS = ["txt", "json", "jsonl", "xml", "xsd", "yaml", "yml"];

function createPlugin(registry?: FakeViewRegistry): {plugin: LoaderPlugin; mock: PluginMock} {
	const plugin = new LoaderPlugin(null as never, null as never);
	const mock = plugin as unknown as PluginMock;
	mock.app.viewRegistry = registry;
	mock.data = {...ALL_ENABLED};
	return {plugin, mock};
}

function mapping(registry: FakeViewRegistry): Record<string, string | undefined> {
	return Object.fromEntries(PLUGIN_EXTENSIONS.map(extension => [extension, registry.typeByExtension[extension]]));
}

async function withConsoleCaptured<T>(action: () => Promise<T>): Promise<{result: T; messages: string[]}> {
	const messages: string[] = [];
	const {warn, error} = console;
	console.warn = (...args: unknown[]) => messages.push(args.map(String).join(" "));
	console.error = (...args: unknown[]) => messages.push(args.map(String).join(" "));
	try {
		return {result: await action(), messages};
	} finally {
		console.warn = warn;
		console.error = error;
	}
}

async function run(): Promise<void> {
	// Obsidian 1.15+ reserves `.json` (and other extensions) without assigning a view.
	{
		const registry = new FakeViewRegistry({md: "markdown", json: undefined, docx: undefined});
		const {plugin, mock} = createPlugin(registry);
		const {messages} = await withConsoleCaptured(async () => {
			plugin.onload();
			await mock.settingsTabAdded;
		});

		assert.deepEqual(messages, [], "loads without errors when Obsidian reserves .json");
		assert.deepEqual(mock.views.map(view => view.type), ["txt", "json", "jsonl", "yaml"],
			"registers every view after a reserved extension");
		assert.deepEqual(mapping(registry), {
			txt: "txt", json: "json", jsonl: "jsonl", xml: "txt", xsd: "txt", yaml: "yaml", yml: "yaml"
		}, "routes every enabled extension, including the reserved .json, to the plugin views");

		mock.unload();
		assert.ok(registry.has("json"), "restores Obsidian's .json reservation on unload");
		assert.equal(registry.typeByExtension.json, undefined, "restored .json reservation has no view");
		for (const extension of PLUGIN_EXTENSIONS.filter(extension => extension !== "json"))
			assert.ok(!registry.has(extension), `unregisters .${extension} on unload`);
		assert.equal(registry.typeByExtension.md, "markdown", "leaves unrelated extensions untouched");
		assert.ok(registry.has("docx"), "leaves unrelated reservations untouched");

		// Re-enabling the plugin after unloading must work again.
		const reloaded = createPlugin(registry);
		reloaded.plugin.onload();
		await reloaded.mock.settingsTabAdded;
		assert.equal(registry.typeByExtension.json, "json", "registers .json again after a reload");
	}

	// Extensions already handled by another view are left alone.
	{
		const registry = new FakeViewRegistry({json: "other-json-view"});
		const mock = new PluginMock();
		mock.app.viewRegistry = registry;
		const {messages} = await withConsoleCaptured(async () =>
			registerExtensionsSafely(mock as unknown as Plugin, ["json", "jsonl"], "json"));

		assert.equal(registry.typeByExtension.json, "other-json-view", "does not take over another view's extension");
		assert.equal(registry.typeByExtension.jsonl, "json", "still registers the remaining extensions");
		assert.equal(messages.length, 1, "warns about the skipped extension");
		assert.match(messages[0], /\.json/);

		mock.unload();
		assert.equal(registry.typeByExtension.json, "other-json-view", "keeps another view's extension on unload");
		assert.ok(!registry.has("jsonl"), "unregisters its own extension on unload");
	}

	// Without access to the view registry, registration uses the public Plugin API.
	{
		const mock = new PluginMock();
		registerExtensionsSafely(mock as unknown as Plugin, ["xml", "xsd"], "txt");
		assert.deepEqual(mock.extensions, [
			{extensions: ["xml"], viewType: "txt"},
			{extensions: ["xsd"], viewType: "txt"}
		]);
	}

	// A failure while registering one format does not prevent the others or the settings tab.
	{
		class FailingJsonlRegistry extends FakeViewRegistry {
			registerExtensions(extensions: string[], viewType: string): void {
				if (extensions.includes("jsonl"))
					throw new Error("jsonl registration failed");
				super.registerExtensions(extensions, viewType);
			}
		}
		const registry = new FailingJsonlRegistry({});
		const {plugin, mock} = createPlugin(registry);
		const {messages} = await withConsoleCaptured(async () => {
			plugin.onload();
			await mock.settingsTabAdded;
		});

		assert.equal(messages.length, 1, "reports the failed format");
		assert.match(messages[0], /JSONL/);
		assert.deepEqual(mapping(registry), {
			txt: "txt", json: "json", jsonl: undefined, xml: "txt", xsd: "txt", yaml: "yaml", yml: "yaml"
		}, "registers the formats that follow the failed one");
	}

	console.log("Extension registration tests passed");
}

export default run();

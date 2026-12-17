import {strict as assert} from "node:assert";
import {mkdtemp, readFile, rm, rmdir, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import type {TAbstractFile, TFile as VaultFile} from "obsidian";
import LoaderPlugin from "../src/main";
import BaseView from "../src/views/base-view";
import {FileSystemAdapter, notices, Platform, Plugin, TFile} from "./obsidian-mock";

async function setup(data = {}) {
	notices.length = 0;
	const plugin = new LoaderPlugin(null as never, null as never);
	const mock = plugin as unknown as Plugin;
	mock.data = data;
	const entries = new Map<string, unknown>();
	const disk = new Set<string>();
	const writes: string[] = [];
	const vault = {
		getAbstractFileByPath: (path: string) => entries.get(path),
		adapter: {
			exists: async (path: string, sensitive: boolean) => sensitive ? disk.has(path) :
				[...disk].some(entry => entry.toLowerCase() === path.toLowerCase())
		},
		async create(path: string, content: string) {
			writes.push(path);
			await Promise.resolve();
			const file = Object.assign(new TFile(), {
				path, content, parent: {path: path.split("/").slice(0, -1).join("/") || "/"},
				basename: path.split("/").pop()!.split(".")[0], extension: path.split(".").pop()
			});
			entries.set(path, file);
			return file;
		}
	};
	const requests: boolean[] = [];
	const opened: Array<{file: TFile; state: unknown}> = [];
	const leaf = {
		view: {getViewType: () => "external-editor"},
		async openFile(file: TFile, state: unknown) { opened.push({file, state}); }
	};
	Object.assign(mock.app, {vault});
	Object.assign(mock.app.workspace, {
		getLeaf(newLeaf: boolean) { requests.push(newLeaf); return leaf; },
		getActiveViewOfType: () => leaf.view
	});
	plugin.onload();
	await mock.settingsTabAdded;
	function create(ext: string, target: object = {path: "config"}) {
		const command = mock.menuFor(target as TAbstractFile).find(item => item.title === `Create .${ext} file`);
		assert.ok(command);
		return command.click();
	}
	return {mock, entries, disk, writes, vault, create, leaf, requests, opened};
}

function editorFor(mock: Plugin, extension: string) {
	const route = mock.extensions.find(entry => entry.extensions.includes(extension));
	const factory = mock.views.find(view => view.type === route?.viewType);
	const view = factory?.creator(null as never);
	assert.ok(view instanceof BaseView);
	const document = {activeElement: null as unknown};
	const input = {
		ownerDocument: document, value: "", selected: "", readOnly: false,
		focus() { document.activeElement = this; },
		select() { this.selected = this.value; },
		addEventListener(_type: string, handler: (event: object) => void) { this.keydown = handler; },
		keydown(_event: object) {},
		press(key: string) { this.keydown({key, preventDefault() {}, stopPropagation() {}}); }
	};
	const field = {
		visible: false, suffix: "",
		createEl: () => input,
		createSpan({text}: {text: string}) { this.suffix = text; },
		remove() { this.visible = false; }
	};
	const editor = {focus() { document.activeElement = this; }, destroy() {}};
	Object.assign(view, {
		app: mock.app, cmEditor: editor,
		editorEl: {createEl: () => field, prepend() { field.visible = true; }}
	});
	return {view, document, input, field, editor};
}

async function namingSession(ext = "txt") {
	const {create, mock, leaf, entries, disk} = await setup();
	const ui = editorFor(mock, ext);
	leaf.view = ui.view;
	leaf.openFile = async file => { ui.view.file = file as VaultFile; };
	const renames: string[] = [];
	const fileManager = {
		async renameFile(file: VaultFile, destination: string) {
			renames.push(destination);
			entries.delete(file.path);
			file.path = destination;
			entries.set(destination, file);
			await ui.view.onRename(file);
		}
	};
	Object.assign(mock.app, {fileManager});
	await create(ext);
	function submit(value: string) {
		ui.input.value = value;
		ui.input.press("Enter");
		return new Promise<void>(resolve => setImmediate(resolve));
	}
	return {...ui, file: ui.view.file!, entries, disk, renames, fileManager, leaf, submit};
}

async function testDesktopCreationCollision(): Promise<void> {
	const {vault, create, entries, opened} = await setup();
	const folder = await mkdtemp(join(tmpdir(), "data-files-loader-"));
	const occupied = "Untitled.txt";
	const next = "Untitled 1.txt";
	const original = "Written by another process";
	const file = Object.assign(new TFile(), {path: next});
	const adapter = new FileSystemAdapter(path => join(folder, path));
	let removedListener = false;
	Object.assign(vault, {
		adapter: Object.assign(adapter, {
			async exists(path: string) {
				if (path === occupied)
					await writeFile(adapter.getFullPath(path), original, {flag: "wx"});
				return false;
			}
		}),
		async create(path: string, content: string) {
			await writeFile(adapter.getFullPath(path), content);
			return Object.assign(new TFile(), {path});
		},
		on(_event: string, callback: (created: TFile) => void) {
			setImmediate(() => {
				entries.set(next, file);
				callback(file);
			});
			return callback;
		},
		offref() { removedListener = true; }
	});
	const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
	Object.defineProperty(globalThis, "window", {configurable: true, value: {setTimeout, clearTimeout}});
	Platform.isDesktop = true;
	try {
		await create("txt", {path: "/"});
		assert.equal(await readFile(adapter.getFullPath(occupied), "utf8"), original);
		assert.equal(await readFile(adapter.getFullPath(next), "utf8"), "");
		assert.deepEqual(opened, [{file, state: {active: true}}]);
		assert.deepEqual(notices, []);
		assert.equal(removedListener, true);
	} finally {
		Platform.isDesktop = false;
		if (windowDescriptor)
			Object.defineProperty(globalThis, "window", windowDescriptor);
		else
			Reflect.deleteProperty(globalThis, "window");
		await rm(adapter.getFullPath(occupied), {force: true});
		await rm(adapter.getFullPath(next), {force: true});
		await rmdir(folder);
	}
}

async function run() {
	await testDesktopCreationCollision();
	{
		const {create, entries} = await setup();
		const sibling = Object.assign(new TFile(), {path: "config/settings.md", parent: {path: "config"}});
		for (const ext of ["txt", "json", "jsonl", "xml", "yaml"]) {
			await create(ext, ext === "json" ? sibling : undefined);
			assert.equal((entries.get(`config/Untitled.${ext}`) as {content: string}).content, "");
		}
		await create("txt", {path: "/"});
		assert.ok(entries.has("Untitled.txt"));
	}
	{
		const {create, entries, writes, disk} = await setup();
		const file = new TFile();
		const folder = {children: []};
		entries.set("config/Untitled.xml", file);
		entries.set("config/Untitled 1.xml", folder);
		entries.set("config/Untitled 3.xml", folder);
		disk.add("config/untitled.txt");
		await create("xml");
		await create("txt");
		assert.deepEqual(writes, ["config/Untitled 2.xml", "config/Untitled 1.txt"]);
		assert.equal(entries.get("config/Untitled.xml"), file);
		assert.equal(entries.get("config/Untitled 1.xml"), folder);
	}
	{
		const {create, writes} = await setup();
		await Promise.all([create("jsonl"), create("jsonl")]);
		assert.deepEqual(writes, ["config/Untitled.jsonl", "config/Untitled 1.jsonl"]);
		assert.deepEqual(notices, []);
	}
	{
		const {vault, create, entries, writes} = await setup();
		const original = vault.create;
		vault.create = async path => {
			entries.set(path, "another writer");
			vault.create = original;
			throw new Error("collision");
		};
		await create("yaml");
		assert.equal(entries.get("config/Untitled.yaml"), "another writer");
		assert.deepEqual(writes, ["config/Untitled 1.yaml"]);
		assert.deepEqual(notices, []);
	}
	{
		const {vault, create, entries} = await setup();
		const original = vault.create;
		vault.create = async () => { throw new Error("disk full"); };
		await create("txt");
		assert.deepEqual(notices, ["disk full"]);
		assert.equal(entries.size, 0);
		vault.create = original;
		await create("txt");
		assert.ok(entries.has("config/Untitled.txt"));
	}
	{
		const {create, requests, opened, entries, leaf} = await setup({doLoadJson: false});
		leaf.view = {getViewType: () => "empty"};
		await create("json");
		assert.deepEqual(requests, [false]);
		assert.deepEqual(opened, [{file: entries.get("config/Untitled.json"), state: {active: true}}]);
		assert.ok(entries.has("config/Untitled.json"));
		assert.deepEqual(notices, ["Created config/Untitled.json, but Obsidian could not open it."]);
	}
	{
		const {create, entries, leaf} = await setup();
		leaf.openFile = async () => { throw new Error("open failed"); };
		await create("txt");
		assert.deepEqual(notices, ["open failed"]);
		assert.ok(entries.has("config/Untitled.txt"));
	}
	for (const ext of ["txt", "json", "jsonl", "xml", "yaml"]) {
		const {create, mock, leaf} = await setup();
		const {view, document, input, field, editor} = editorFor(mock, ext);
		leaf.view = view;
		leaf.openFile = async file => { view.file = file as VaultFile; };
		await leaf.openFile(new TFile(), {});
		assert.equal(field.visible, false, "ordinary opens skip naming");
		await create(ext);
		assert.equal(field.visible, true);
		assert.equal(field.suffix, "." + ext);
		assert.equal(document.activeElement, input);
		assert.equal(input.selected, "Untitled");
		input.press("Enter");
		assert.equal(field.visible, false);
		assert.equal(document.activeElement, editor);
		await create(ext);
		assert.equal(input.selected, "Untitled 1");
		input.value = "discard";
		input.press("Escape");
		assert.equal(view.file?.basename, "Untitled 1");
		assert.equal(field.visible, false);
		assert.equal(document.activeElement, editor);
		leaf.openFile = async () => {};
		await create(ext);
		assert.equal(field.visible, false, "a view showing another file skips naming");
	}
	{
		const {create, entries, leaf} = await setup({doLoadTxt: false});
		leaf.view = {getViewType: () => "empty"};
		let started = false;
		let externalFile: TFile | undefined;
		leaf.openFile = async file => {
			externalFile = file;
			const view = {getViewType: () => "external-editor", startNaming() { started = true; }};
			leaf.view = view;
		};
		await create("txt");
		assert.equal(externalFile, entries.get("config/Untitled.txt"));
		assert.equal(started, false, "other editors retain control of their UI");
		assert.deepEqual(notices, []);
	}
	for (const ext of ["txt", "json", "jsonl", "xml", "yaml"]) {
		const {submit, renames, entries, file, field, document, editor} = await namingSession(ext);
		await submit("App config.v2");
		assert.deepEqual(renames, [`config/App config.v2.${ext}`]);
		assert.equal(entries.get(renames[0]), file);
		assert.equal(field.visible, false);
		assert.equal(document.activeElement, editor);
	}
	{
		const {submit, entries, disk, file, fileManager, input, field, document, renames} = await namingSession();
		entries.set("config/Taken.txt", new TFile());
		entries.set("config/Folder.txt", {children: []});
		disk.add("config/elsewhere.txt");
		const originals = new Map(entries);
		for (const name of ["", "   ", ".", "..", "../out", "a/b", "a\\b", "Taken", "Folder", "Elsewhere"]) {
			await submit(name);
			assert.ok(notices.pop(), name);
			assert.equal(field.visible, true);
			assert.equal(input.readOnly, false);
			assert.equal(document.activeElement, input);
			assert.deepEqual(entries, originals);
		}
		assert.deepEqual(renames, []);
		const rename = fileManager.renameFile;
		fileManager.renameFile = async () => { throw new Error("rename failed"); };
		await submit("Try");
		assert.deepEqual(notices, ["rename failed"]);
		assert.equal(input.readOnly, false);
		assert.equal(field.visible, true);
		assert.equal(file.path, "config/Untitled.txt");
		fileManager.renameFile = rename;
		await submit("Corrected");
		assert.equal(file.path, "config/Corrected.txt");
		assert.equal(field.visible, false);
	}
	{
		const {submit, disk, file, renames} = await namingSession();
		disk.add(file.path);
		disk.add("config/UNTITLED.txt");
		await submit("UNTITLED");
		assert.deepEqual(renames, [], "preserves a separate file with that exact spelling");
		await submit("untitled");
		assert.deepEqual(renames, ["config/untitled.txt"]);
	}
	for (const notify of [true, false]) {
		const {submit, input, field, view, file, document, editor, renames} = await namingSession();
		input.value = "Draft";
		Object.assign(file, {path: "config/External.json", basename: "External", extension: "json"});
		if (notify) {
			await view.onRename(file);
			assert.equal(field.visible, false, "external rename closes the name field immediately");
		}
		await submit(input.value);
		assert.equal(file.path, "config/External.json");
		assert.deepEqual(renames, []);
		assert.equal(field.visible, false);
		assert.equal(document.activeElement, editor);
	}
	for (const action of ["switch tabs", "focus elsewhere", "unload", "close"]) {
		const {submit, input, field, fileManager, view, file, leaf, document, renames} = await namingSession();
		let finish!: () => void;
		const pending = new Promise<void>(resolve => { finish = resolve; });
		const rename = fileManager.renameFile;
		fileManager.renameFile = async (...args) => { await pending; await rename(...args); };
		await submit("Delayed");
		input.press("Enter");
		input.press("Escape");
		assert.equal(field.visible, true);
		if (action === "switch tabs") leaf.view = {getViewType: () => "empty"};
		if (action === "focus elsewhere") document.activeElement = {};
		if (action === "unload") await view.onUnloadFile(file);
		if (action === "close") await view.onClose();
		const focused = document.activeElement;
		finish();
		await new Promise<void>(resolve => setImmediate(resolve));
		assert.deepEqual(renames, ["config/Delayed.txt"]);
		assert.equal(field.visible, false);
		assert.equal(document.activeElement, focused, action);
	}
	console.log("File creation tests passed");
}

export default run();

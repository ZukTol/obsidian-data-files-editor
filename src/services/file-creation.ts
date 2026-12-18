import {App, FileSystemAdapter, Platform, TFile, Vault} from "obsidian";
import {path} from "../utils";

// The vault index is case-sensitive and may not yet include entries on disk.
async function isOccupied(vault: Vault, filePath: string, caseSensitive = false): Promise<boolean> {
	return !!vault.getAbstractFileByPath(filePath) || vault.adapter.exists(filePath, caseSensitive);
}

export async function renameCreatedFile(app: App, file: TFile, value: string): Promise<void> {
	const name = value.trim();
	if (!name || name.startsWith(".") || /[\\/:*?"<>|]/.test(name))
		throw new Error("Enter a file name without a leading dot, path separators or reserved characters.");
	if (!file.parent)
		throw new Error("The original folder is unavailable.");
	if (name === file.basename)
		return;

	const source = file.path;
	const destination = path.join(file.parent.path, `${name}.${file.extension}`);
	// A case-insensitive lookup would find the source itself for a case-only rename.
	const caseOnly = name.toLowerCase() === file.basename.toLowerCase();
	if (await isOccupied(app.vault, destination, caseOnly))
		throw new Error(`${destination} already exists. Choose a different name.`);
	if (file.path !== source)
		throw new Error("The file moved while you were naming it. Try again.");
	await app.fileManager.renameFile(file, destination);
}

function waitForIndexedFile(vault: Vault, filePath: string): Promise<TFile> {
	const existing = vault.getAbstractFileByPath(filePath);
	if (existing instanceof TFile)
		return Promise.resolve(existing);

	return new Promise((resolve, reject) => {
		const event = vault.on("create", file => {
			if (!(file instanceof TFile) || file.path !== filePath)
				return;
			window.clearTimeout(timeout);
			vault.offref(event);
			resolve(file);
		});
		const timeout = window.setTimeout(() => {
			vault.offref(event);
			reject(new Error(`Created ${filePath}, but it did not appear in Obsidian in time.`));
		}, 5000);
	});
}

export async function createUntitledFile(vault: Vault, folder: string, extension: string): Promise<TFile> {
	const {adapter} = vault;
	for (let index = 0; ; index++) {
		const name = index === 0 ? "Untitled" : `Untitled ${index}`;
		const candidate = path.join(folder, `${name}.${extension}`);
		if (await isOccupied(vault, candidate))
			continue;

		if (Platform.isDesktop && adapter instanceof FileSystemAdapter) {
			// eslint-disable-next-line @typescript-eslint/no-require-imports, no-undef -- Electron's CommonJS loader provides Node modules on desktop.
			const {promises} = require("fs") as typeof import("fs");
			try {
				await promises.writeFile(adapter.getFullPath(candidate), "", {flag: "wx"});
			} catch (error) {
				if ((error as {code?: string} | null)?.code === "EEXIST")
					continue;
				throw error;
			}
			return waitForIndexedFile(vault, candidate);
		}

		try {
			return await vault.create(candidate, "");
		} catch (error) {
			// Another writer may have claimed the name between the check and creation.
			if (!await isOccupied(vault, candidate))
				throw error;
		}
	}
}

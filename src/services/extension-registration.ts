import type {Plugin} from "obsidian";

/**
 * Subset of Obsidian's internal view registry used to detect extensions that are already known
 * to the app. It is not part of the public API, so every access is guarded.
 */
interface ViewRegistry {
	typeByExtension: Record<string, string | undefined>;
	registerExtensions(extensions: string[], viewType: string): void;
	trigger(name: string): void;
}

function getViewRegistry(app: unknown): ViewRegistry | undefined {
	const registry = (app as {viewRegistry?: Partial<ViewRegistry>} | null | undefined)?.viewRegistry;
	if (registry
		&& typeof registry.typeByExtension === "object"
		&& typeof registry.registerExtensions === "function"
		&& typeof registry.trigger === "function")
		return registry as ViewRegistry;
	return undefined;
}

/**
 * Registers file extensions for a view without aborting when Obsidian already knows them.
 *
 * Starting with Obsidian 1.15, the app reserves some extensions (for example `json`) in its view
 * registry without assigning a view to them. `Plugin.registerExtensions` throws for every
 * extension that is already present, which previously stopped the plugin's start-up.
 *
 * - Extensions unknown to Obsidian use the regular `Plugin.registerExtensions` path.
 * - Extensions reserved without a view are taken over, and the reservation is restored when the
 *   plugin unloads.
 * - Extensions already handled by another view are left untouched.
 */
export function registerExtensionsSafely(plugin: Plugin, extensions: string[], viewType: string): void {
	const registry = getViewRegistry(plugin.app);

	for (const extension of extensions) {
		if (!registry || !Object.prototype.hasOwnProperty.call(registry.typeByExtension, extension)) {
			plugin.registerExtensions([extension], viewType);
			continue;
		}

		const previousViewType = registry.typeByExtension[extension];
		if (previousViewType) {
			console.warn(`Data Files Editor: ".${extension}" is already handled by the "${previousViewType}" view; skipping.`);
			continue;
		}

		delete registry.typeByExtension[extension];
		try {
			registry.registerExtensions([extension], viewType);
		} catch (error) {
			registry.typeByExtension[extension] = previousViewType;
			throw error;
		}

		plugin.register(() => {
			if (registry.typeByExtension[extension] !== viewType)
				return;
			registry.typeByExtension[extension] = previousViewType;
			registry.trigger("extensions-updated");
		});
	}
}

import {build} from "esbuild";
import {createRequire} from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const obsidianMockPath = path.resolve("tests/obsidian-mock.ts");

for (const entryPoint of ["tests/base-view.test.ts", "tests/jsonl-validator.test.ts", "tests/format-registration.test.ts", "tests/file-creation.test.ts", "tests/extension-registration.test.ts", "tests/yaml-highlighting.test.ts"]) {
	const result = await build({
		entryPoints: [entryPoint],
		bundle: true,
		platform: "node",
		format: "cjs",
		write: false,
		plugins: [{
			name: "obsidian-mock",
			setup(build) {
				build.onResolve({filter: /^obsidian$/}, () => ({path: obsidianMockPath}));
			}
		}]
	});

	const testModule = {exports: {}};
	const execute = new Function("require", "module", "exports", result.outputFiles[0].text);
	execute(require, testModule, testModule.exports);
	await testModule.exports.default;
}

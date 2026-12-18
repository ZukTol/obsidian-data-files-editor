import {strict as assert} from "node:assert";
import type {TAbstractFile} from "obsidian";
import LoaderPlugin from "../src/main";
import {VIEW_TYPE_TXT} from "../src/constants";
import TxtView from "../src/views/txt-view";
import YamlView from "../src/views/yaml-view";
import {Plugin as PluginMock} from "./obsidian-mock";

function getMenuTitles(plugin: PluginMock): string[] {
	return plugin.menuFor({path: "folder"} as TAbstractFile).map(command => command.title);
}

async function run(): Promise<void> {
	const formats = ["Txt", "Json", "Jsonl", "Xml", "Yaml"];
	for (const disabled of [null, ...formats]) {
		const plugin = new LoaderPlugin(null as never, null as never);
		const mock = plugin as unknown as PluginMock;
		mock.data = disabled ? {[`doCreate${disabled}`]: false} :
			Object.fromEntries(formats.map(format => [`doLoad${format}`, false]));
		plugin.onload();
		await mock.settingsTabAdded;
		assert.deepEqual(getMenuTitles(mock), formats.filter(format => format !== disabled)
			.map(format => `Create .${format.toLowerCase()} file`));
		if (!disabled) {
			assert.deepEqual(mock.extensions, []);
			continue;
		}
		for (const [extension, View] of [["xsd", TxtView], ["yml", YamlView]] as const) {
			const route = mock.extensions.find(entry => entry.extensions.includes(extension));
			const factory = mock.views.find(view => view.type === route?.viewType);
			assert.ok(factory?.creator(null as never) instanceof View, `opens .${extension} in ${View.name}`);
		}
	}

	for (const doLoadTxt of [false, true]) {
		for (const doLoadXml of [false, true]) {
			for (const doCreateTxt of [false, true]) {
				for (const doCreateXml of [false, true]) {
					const plugin = new LoaderPlugin(null as never, null as never);
					const mock = plugin as unknown as PluginMock;
					mock.data = {
						doLoadTxt, doLoadXml, doCreateTxt, doCreateXml,
						doLoadJson: false, doCreateJson: false,
						doLoadJsonl: false, doCreateJsonl: false,
						doLoadYaml: false, doCreateYaml: false
					};
					plugin.onload();
					await mock.settingsTabAdded;

					const scenario = JSON.stringify(mock.data);
					assert.deepEqual(mock.views.map(view => view.type),
						doLoadTxt || doLoadXml ? [VIEW_TYPE_TXT] : [],
						`registers exactly one shared view when TXT or XML loading is enabled: ${scenario}`);
					if (mock.views.length > 0)
						assert.ok(mock.views[0].creator(null as never) instanceof TxtView);

					const expectedExtensions: string[] = [];
					if (doLoadTxt) expectedExtensions.push("txt");
					if (doLoadXml) expectedExtensions.push("xml", "xsd");
					assert.deepEqual(mock.extensions.flatMap(entry => entry.extensions), expectedExtensions,
						`TXT and XML/XSD extension gates remain independent: ${scenario}`);
					for (const entry of mock.extensions)
						assert.equal(entry.viewType, VIEW_TYPE_TXT);

					const expectedTitles: string[] = [];
					if (doCreateTxt) expectedTitles.push("Create .txt file");
					if (doCreateXml) expectedTitles.push("Create .xml file");
					assert.deepEqual(getMenuTitles(mock), expectedTitles,
						`creation commands remain independent of loading: ${scenario}`);
				}
			}
		}
	}
	console.log("Format registration tests passed");
}

export default run();

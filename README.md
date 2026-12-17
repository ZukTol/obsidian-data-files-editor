# Obsidian Data Files editor plugin
![Release workflow status](https://github.com/ZukTol/obsidian-data-files-editor/actions/workflows/release.yml/badge.svg) ![GitHub release (latest SemVer)](https://img.shields.io/github/v/release/ZukTol/obsidian-data-files-editor?style=plastic&sort=semver)

Create and edit `.txt`, `.json`, `.jsonl`, `.xml`, and `.yaml` files in [Obsidian](https://obsidian.md).
You can also edit existing `.xsd` and `.yml` files.

## Installation
1. Open Settings > Third-party plugin
2. Make sure Safe mode is **off**
3. Click "Browse community plugins"
4. Search for "Data Files Editor" in Obsidian's community plugins browser
5. Click Install
6. Once installed, close the community plugins window and activate the newly installed plugin

## Usage
### Settings
Enable loading and creation independently for each format. XML loading includes `.xsd` and
YAML loading includes `.yml`. Reload the plugin after changing these settings.
![screenshot of settings screen](images/settings.png)
### TXT editor
![txt editor](images/txt.png)
### JSON editor
![json editor](images/json.png)
### XML editor
Doesn't have highlighting yet, will be added in future releases
![xml editor](images/xml.png)
### File creation
Right-click a file or folder in the file explorer and choose the type of file to create.
When the name field appears, type a name and press **Enter** to start editing.

![context menu](images/context_menu.png)


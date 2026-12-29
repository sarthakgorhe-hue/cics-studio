# CICS Studio

Design IBM 3270 screens by dragging fields onto a character grid. CICS Studio turns the layout into CICS Basic Mapping Support (BMS) source, a COBOL copybook and a sample build job. The portable Windows app and the single-file browser version both work offline.

[Quick start](QUICKSTART.txt) · [Customer Inquiry example](examples/customer-inquiry/) · [Build from source](#build-from-source) · [Mainframe deployment](#mainframe-deployment)

![Customer Inquiry in CICS Studio. The component palette and field list are on the left, the 3270 screen is in the center and the selected field's properties are on the right.](docs/images/designer.png)

## Run the designer

| If you have | How to start |
| --- | --- |
| Windows 10 or 11 x64 package | Extract **all** of `CICS-Studio-Windows-x64.zip` and open `CICS Studio.exe`. Keep the DLLs and resource folders beside the executable. The portable build is unsigned. |
| Standalone HTML | Open `CICS-Studio.html` in a modern desktop browser. Fonts, scripts and templates are bundled in the file. |
| A clone or source ZIP | Follow [Build from source](#build-from-source) to create either package. |

The designer saves the current draft locally. Use **Ctrl+S** to keep a separate project file before starting a new project or moving to another computer. Project files contain plain text, so use fictional data in your designs.

## Create your first map

1. Open **Templates** and choose **Customer inquiry**. You can also press **Ctrl+O** and select the [editable sample project](examples/customer-inquiry/CUSTSET.cics.json).
2. Drag a component onto the terminal. Select a field to edit its name, position, length, initial value, colors and BMS attributes in **Properties**. Drag its right handle to resize it.
3. Click an empty cell to edit the map and mapset settings. Choose a terminal size from Model 2 (24 × 80), Model 3 (32 × 80), Model 4 (43 × 80) or Model 5 (27 × 132).
4. Choose **Preview** and try the input fields, Tab, Enter and function keys. Preview simulates keyboard interaction locally. It has no live connection to a CICS region.
5. Open **Source** to inspect each file. Select **Generate files** to check the layout, resolve any reported issues, then save one file or a ZIP.

To add another screen to the current project, use **Templates → Add to mapset**. The gallery also includes **Sign on**, **Main menu**, **Update customer**, **Account summary** and **Blank screen**.

### How the grid maps to BMS

In the [Customer Inquiry map](examples/customer-inquiry/CUSTSET.bms), the ten-character `CUSTID` input starts at row 5, column 24. The 3270 attribute occupies column 23. The exporter writes a stop attribute at column 34 to end the input area.

```asm
CUSTID   DFHMDF POS=(5,23),LENGTH=10,ATTRB=(UNPROT,NORM,IC),           X
               COLOR=GREEN,HILIGHT=UNDERLINE
         DFHMDF POS=(5,34),LENGTH=0,ATTRB=ASKIP
```

Keep fields on a single row and leave one cell before each for its attribute. Choose unique mapset, map and field names of one to seven letters or digits, starting with a letter. Unnamed labels and separators stay in the physical map and take no space in the symbolic copybook.

## Exported files

The links below open sample files for the `CUSTSET` mapset. Use the project JSON to resume editing. The designer does not import BMS source.

| File | Contents |
| --- | --- |
| [CUSTSET.bms](examples/customer-inquiry/CUSTSET.bms) | Fixed-column HLASM source for all maps in the mapset |
| [CUSTSET.cpy](examples/customer-inquiry/CUSTSET.cpy) | COBOL input and output layouts for named fields |
| [CUSTSET.jcl](examples/customer-inquiry/CUSTSET.jcl) | Sample DFHMAPS job with the BMS source included |
| [CUSTSET.cbl](examples/customer-inquiry/CUSTSET.cbl) | Starter COBOL transaction for the first map, including PF3 and PF12 exit handling |
| [CUSTSET.csv](examples/customer-inquiry/CUSTSET.csv) | Field inventory with positions, attributes, lengths and pictures |
| `CUSTSET.txt` | Fixed-width layouts for all screens, available from **Generate files** |
| [CUSTSET.cics.json](examples/customer-inquiry/CUSTSET.cics.json) | Editable project with all maps and settings |

<details>
<summary>View the file selection dialog</summary>

![Generate files dialog showing the seven selectable exports and ZIP download button](docs/images/export.png)

</details>

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Save or open a project | `Ctrl+S` or `Ctrl+O` |
| Undo or redo | `Ctrl+Z` or `Ctrl+Y` |
| Move the selected field one cell | Arrow keys |
| Shorten or lengthen a field | `Shift+←` or `Shift+→` |
| Duplicate a field | `Ctrl+D` |
| Copy or paste a field | `Ctrl+C` or `Ctrl+V` |
| Delete the selected field | `Delete` |
| Open preview | `Ctrl+Enter` |
| Close a dialog, cancel placement or deselect | `Esc` |

## Mainframe deployment

> **Review generated files before submitting a job.** Local validation checks screen geometry, field names, picture sizes and defaults. Assemble and test against the CICS, HLASM and Enterprise COBOL versions at your site.

1. Update the job card, DFHMAPS procedure, copy library and load library for your installation.
2. Transfer source using the site's text conversion and fixed 80-byte records. Preserve the continuation marker in column 72.
3. Assemble both physical and symbolic maps. Compare the local copybook with the host-generated layout and use the host-generated copybook for deployment.
4. Implement input validation, business logic, transaction routing and security. Translate, compile, link and install the application using your site's process.

The exporter targets unaligned, single-byte `MODE=INOUT` maps with `LANG=COBOL2`, `STORAGE=AUTO` and `TIOAPFX=YES`. Dynamic color and highlighting add two bytes per symbolic field. Numeric shift (`NUM`) is independent of the COBOL picture. The default is `X(length)`. Explicit pictures support `X` and `9` repetitions, implied decimals and a subset of edited numeric output formats. DBCS, aligned maps, field groups and `OCCURS` require separate host-side work.

## Build from source

Use **Node.js 24** and **npm**. Windows packaging also requires **Python 3.10+**. From the repository root, run the following commands.

```sh
npm ci
npm run build
```

Open `dist/CICS-Studio.html` to run the standalone build. For local development, run `npm run dev` and open the URL printed by Vite.

### Windows package

```sh
npm run windows
```

The [packaging script](scripts/windows.py) downloads the pinned Electron x64 runtime if needed, verifies its SHA-256 checksum and creates `release/CICS-Studio-Windows-x64.zip`. It also places the standalone HTML and a sample export ZIP in `release/`. If Python is available only as `python3`, run `python3 scripts/windows.py` after `npm run build`.

### Tests

```sh
npm test
npm run test:ui
```

- **Export tests** cover project round trips, field positions, input delimiters, copybook sizes, picture validation, continuation columns and ZIP contents.
- **UI tests** run the built HTML in headless Chromium and save screenshots and downloads in `build/ui/`. Set `CHROMIUM_PATH` to a Chromium executable or run `npx playwright install chromium` if a browser is missing.
- **Desktop smoke test on Linux** uses `node tests/desktop.cjs` after packaging. Set `ELECTRON_PATH` to the matching Linux Electron executable or extract the Linux runtime to `build/linux/`. The test substitutes a temporary destination for the system save dialog.

## Code guide

| Path | Responsibility |
| --- | --- |
| [src/model.ts](src/model.ts) | Project format, placement rules and validation |
| [src/templates.ts](src/templates.ts) | Sample screens and the blank map |
| [src/Terminal.tsx](src/Terminal.tsx) | Grid, drag gestures and preview |
| [src/generate.ts](src/generate.ts) | BMS, COBOL, JCL and supporting files |
| [desktop/](desktop/) | Electron window and isolated file-saving interface |
| [scripts/inline.mjs](scripts/inline.mjs) | Self-contained HTML build and dependency notices |

## IBM references

- [DFHMDF field definitions, positions, attributes and pictures](https://www.ibm.com/docs/en/cics-ts/5.6.0?topic=macros-dfhmdf)
- [DFHMSD mapset options](https://www.ibm.com/docs/en/cics-ts/5.5.0?topic=macros-dfhmsd)
- [DFHMAPS physical and symbolic installation example](https://www.ibm.com/docs/en/cics-ts/5.5.0?topic=together-jcl-install-physical-symbolic-description-maps)

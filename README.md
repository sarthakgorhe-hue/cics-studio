# CICS Studio

An offline drag-and-drop 3270 map designer with a portable Windows x64 shell and a self-contained browser build. Start with [the quick-start guide](QUICKSTART.txt). No service or account is required.

## Build

Use Node.js 24, npm and Python 3.10 or later. Run from the project root.

```sh
npm ci
npm run build
npm test
npm run test:ui
npm run windows
```

The UI check uses an installed Chromium at /usr/bin/chromium, a local executable selected via CHROMIUM_PATH, or Playwright's installed browser. It binds an ephemeral loopback port only for the duration of the test. The test captures screenshots and downloads under build/ui. For interactive development use `npm run dev`.

The Windows packager downloads the pinned official Electron x64 runtime from GitHub if absent, verifies its SHA-256 checksum, adds application resources and metadata, and checks the resulting archive. It requires the Python executable to be named `python`. You can also run `python3 scripts/windows.py` after `npm run build`. The ZIP is portable and unsigned. Build outputs live in release/ and are excluded from version control.

For an additional headless desktop test on Linux, extract the matching official Linux x64 Electron distribution into build/linux, or set ELECTRON_PATH. Run `node tests/desktop.cjs` after packaging. This test uses a fresh user profile and substitutes a temporary file destination for the system save picker.

## Implementation

- src/model.ts defines map data, placement, picture validation and the project loader.
- src/templates.ts builds five populated examples and a blank map.
- src/Terminal.tsx implements the grid, drag gestures and local preview.
- src/generate.ts creates fixed-column BMS, the COBOL copybook, JCL, starter program, field inventory and layout text.
- desktop/ contains the Electron main process and isolated save bridge. The renderer uses bundled fonts and scripts. Project data stays on the computer.
- scripts/inline.mjs creates a self-contained HTML file including third-party notices.
- scripts/windows.py packages the desktop runtime, examples and instructions.

## Export conventions and limits

The first data cell is one column to the right of POS. Screen models 2–5 use 24 × 80, 32 × 80, 43 × 80 and 27 × 132. Each field fits on a single row. Constant labels, key legends and rules can be unnamed. Project names for assembler symbols use a conservative alphanumeric subset. Named fields must have unique names across the project. The UI stores up to 100 maps and 100 undo steps.

Mapsets use unaligned INOUT, COBOL2, TIOAPFX=YES and STORAGE=AUTO. Optional dynamic color and highlighting add two bytes per symbolic field. NUM controls input shift. Pictures default to alphanumeric and support X or 9 repetitions, implied V decimals, and a limited set of Z, dollar and decimal-point output edits. Use the host compiler for full COBOL picture checking. The local preview approximates appearance, tab order, numeric entry and attention keys. It does not run EXEC CICS commands. There is no BMS source importer. Open saved project JSON for editing.

The output assumes printable ASCII design literals and the correct transfer code page for your installation. Additional architectures, DBCS, field groups, OCCURS, aligned maps and site-specific procedures need separate host-side work. Review the host handoff instructions in QUICKSTART.txt before using any generated job or program.

## IBM references

- [DFHMDF field definitions, position, attributes and pictures](https://www.ibm.com/docs/en/cics-ts/5.6.0?topic=macros-dfhmdf)
- [DFHMSD mapset options](https://www.ibm.com/docs/en/cics-ts/5.5.0?topic=macros-dfhmsd)
- [DFHMAPS physical and symbolic installation example](https://www.ibm.com/docs/en/cics-ts/5.5.0?topic=together-jcl-install-physical-symbolic-description-maps)

This is an independent design utility. Validate against the versions of CICS, HLASM and Enterprise COBOL installed at the deployment site.

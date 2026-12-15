# Third-Party Notices

This notice covers the ChatDraft Translator 0.1.0 release candidate built on December 16, 2026. The bundled production dependency graph was checked with `pnpm licenses list --prod --json`. The two WXT packages listed below are also included because application entrypoints import their runtime code. Build-only tools are not included in the extension archives.

## Bundled packages

| Package            | Version | License | Bundled role                            |
| ------------------ | ------- | ------- | --------------------------------------- |
| React              | 19.3.1  | MIT     | Popup and Options UI                    |
| React DOM          | 19.3.1  | MIT     | Browser UI rendering                    |
| scheduler          | 0.28.0  | MIT     | React scheduling                        |
| Zod                | 4.6.7   | MIT     | Runtime message and settings validation |
| `@wxt-dev/browser` | 0.3.10  | MIT     | Browser API binding                     |
| WXT                | 0.21.5  | MIT     | Background entrypoint helper            |

The package inventory contains six bundled components, all under the MIT License. Recheck the production dependency tree and bundled imports whenever dependencies or build entrypoints change.

## MIT License notices

### React, React DOM, and scheduler

Copyright (c) Meta Platforms, Inc. and affiliates.

### Zod

Copyright (c) 2025 Colin McDonnell.

### WXT and `@wxt-dev/browser`

Copyright (c) 2023 Aaron.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.


## Brand marks

The Discord name and mark are used only to identify the supported site in Settings. Discord is a trademark of Discord Inc. The Instagram name and mark are used only to identify the supported site. Instagram is a trademark of Meta Platforms, Inc. The site marks are based on the Simple Icons Discord and Instagram glyphs; Simple Icons is published under CC0 1.0. The README uses local copies of those marks under assets/sites/.

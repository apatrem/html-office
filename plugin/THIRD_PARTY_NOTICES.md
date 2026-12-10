# Third-party notices

The html-slides engine (`engine.js`, copied into each deck) includes these MIT-licensed libraries:

| Package | Version | Copyright |
|---|---|---|
| moveable, croact-moveable, gesto, css-to-mat, framework-utils, overlap-area, @daybrush/utils, @scena/dragscroll, @scena/event-emitter, @scena/matrix, croact, croact-css-styled, css-styled, keycon | see package-lock.json | Copyright (c) 2018-2020 Daybrush |
| @csstools/css-tokenizer | 3.0.4 | Copyright 2022 Romain Menke, Antonio Laguna <antonio@laguna.es> |
| selecto | 1.26.3 | Copyright (c) 2020 Daybrush |
| @egjs/agent, @egjs/children-differ, @egjs/list-differ | see package-lock.json | Copyright (c) 2015-present NAVER Corp. |

The CSS tokenizer is bundled in the engine and the authoring tools. Its full MIT licence is included in `plugin/skills/html-slides/assets/CSS-TOKENIZER-LICENSE.txt`.

The icons that `deck.mjs` embeds in a deck as pictures (`plugin/skills/html-slides/assets/icons.json`) are part of Lucide (ISC License, Copyright (c) Lucide Icons and Contributors; some icons derive from Feather, MIT License, Copyright (c) Cole Bemis). The full text is in `plugin/skills/html-slides/assets/LUCIDE-LICENSE.txt`, and each deck carries it with its engine.

ECharts (Apache License 2.0, Copyright The Apache Software Foundation) is separate from the engine: loaded from a CDN or embedded by `deck.mjs pack --offline` with its licence header. It is also shipped in `plugin/skills/html-slides/assets/echarts.min.js` for local rendering. The full Apache-2.0 licence is included in `plugin/skills/html-slides/assets/ECHARTS-LICENSE.txt`.

## MIT licence text

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## HTML validation (authoring tools only)

The plugin's `tools/validation.mjs` bundles parse5 8.0.1 (MIT) and entities (BSD-2-Clause), without adding them to the deck engine. Playwright 1.62.1 (Apache-2.0) is installed separately for development/rendering.

### parse5 — MIT licence

Copyright (c) 2013-2019 Ivan Nikulin (ifaaan@gmail.com, https://github.com/inikulin)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

### entities — BSD-2-Clause licence

Copyright (c) Felix Böhm
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS,
EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## html-data skill

Not in the 0.7.3 archive: `skills/html-data/` is kept in the repository and joins the plugin in a later release. It ships, for the html-data workbooks it creates:

- IronCalc 0.9.0 (MIT OR Apache-2.0) compiled to WebAssembly with its Rust dependencies (`engine/vendor/`), pinned by SHA-256 in `engine/manifest.json`;
- the editor runtime embedded in each workbook (`assets/runtime.json`), built from this repository (MIT);
- ECharts 6.1.0 (Apache-2.0, `assets/echarts.min.js`), checked against its pinned digest before use.
- SheetJS Community Edition 0.20.3 (Apache-2.0, `vendor/xlsx/xlsx.mini.min.js` with its `LICENSE`), embedded by offline workbooks for XLSX import and checked against its pinned SHA-384 digest before each build; standard workbooks fetch it from cdn.sheetjs.com only when an XLSX file is imported.

Their complete notices, each licence text stored once, are in `skills/html-data/assets/THIRD-PARTY-NOTICES.txt`; each workbook also embeds them under Help › Third-party notices. The bundled `tools/workbook.mjs` includes parse5 (MIT, above) and keeps the licence comments of what it bundles at its end.


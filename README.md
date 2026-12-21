# pdf-xref-audit

Zero-dependency Node.js CLI and library that inspects raw PDF byte structures offline to diagnose broken cross-reference (`xref`) tables, invalid `startxref` offsets, truncated `%%EOF` trailers, garbage byte prefixes, unbalanced `obj`/`endobj` blocks, and incremental shadow revisions.

## Interactive Browser Companion

Need to rebuild a damaged or truncated PDF into a clean single-revision (`1 %%EOF`) file directly in your browser without uploading sensitive documents? Use [PDFFields Repair PDF](https://www.pdffields.com/repair-pdf) or scrub shadow revisions with [PDFFields Metadata Remover](https://www.pdffields.com/remove-pdf-metadata).

## Usage

```bash
node bin/pdf-xref-audit.mjs statement.pdf
node bin/pdf-xref-audit.mjs statement.pdf --json --strict
```

## Programmatic API

```js
import fs from 'node:fs';
import { auditPdfXref } from './src/audit.mjs';

const report = auditPdfXref(fs.readFileSync('statement.pdf'));
console.log(report.status, report.eofCount, report.issues);
```

## License

MIT

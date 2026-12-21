#!/usr/bin/env node
import fs from 'node:fs';
import { auditPdfXref } from '../src/audit.mjs';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const strict = args.includes('--strict');
const file = args.find((a) => !a.startsWith('-'));
if (!file) {
  console.error('Usage: pdf-xref-audit <file.pdf> [--json] [--strict]');
  process.exit(2);
}
const report = auditPdfXref(fs.readFileSync(file));
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Status: ${report.status} | PDF ${report.pdfVersion ?? 'unknown'} | ${report.objectCount} objs | ${report.eofCount} %%EOF`);
  for (const issue of report.issues) {
    console.log(`  [${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}`);
  }
}
if (report.status === 'CORRUPT' || (strict && report.issues.length > 0)) process.exit(1);

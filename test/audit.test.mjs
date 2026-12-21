import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPdfXref } from '../src/audit.mjs';

test('healthy minimal single-revision PDF passes cleanly', () => {
  const head = '%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n';
  const xrefOff = head.length;
  const pdf = `${head}xref\n0 2\n0000000000 65535 f \n0000000009 00000 n \ntrailer\n<< /Size 2 /Root 1 0 R >>\nstartxref\n${xrefOff}\n%%EOF\n`;
  const r = auditPdfXref(Buffer.from(pdf, 'latin1'));
  assert.equal(r.status, 'HEALTHY');
  assert.equal(r.eofCount, 1);
  assert.equal(r.startxrefPointsValid, true);
  assert.equal(r.issues.length, 0);
});

test('detects broken startxref and missing %%EOF truncation', () => {
  const broken = '%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\nstartxref\n99999\n';
  const r = auditPdfXref(Buffer.from(broken, 'latin1'));
  assert.equal(r.status, 'CORRUPT');
  assert.ok(r.issues.some((i) => i.code === 'MISSING_EOF'));
  assert.ok(r.issues.some((i) => i.code === 'BROKEN_STARTXREF'));
});

test('flags incremental shadow revisions and garbage header prefix', () => {
  const head = 'JUNK%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n';
  const xrefOff = head.length;
  const pdf = `${head}xref\n0 1\ntrailer\n<< /Size 1 >>\nstartxref\n${xrefOff}\n%%EOF\n%%EOF\n`;
  const r = auditPdfXref(Buffer.from(pdf, 'latin1'));
  assert.equal(r.status, 'WARN');
  assert.equal(r.eofCount, 2);
  assert.ok(r.issues.some((i) => i.code === 'GARBAGE_PREFIX'));
  assert.ok(r.issues.some((i) => i.code === 'MULTIPLE_REVISIONS'));
});

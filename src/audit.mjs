export function auditPdfXref(bytes) {
  const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const latin1 = Buffer.from(buf).toString('latin1');
  const headerMatch = latin1.match(/%PDF-(\d+\.\d+)/);
  const headerOffset = headerMatch ? headerMatch.index : -1;
  const pdfVersion = headerMatch ? headerMatch[1] : null;
  const eofMatches = [...latin1.matchAll(/%%EOF/g)];
  const eofCount = eofMatches.length;
  const startxrefMatches = [...latin1.matchAll(/startxref\s*(\d+)/g)];
  const startxrefOffsets = startxrefMatches.map((m) => Number.parseInt(m[1], 10));
  const lastStartxref = startxrefOffsets.length ? startxrefOffsets[startxrefOffsets.length - 1] : null;
  const objMatches = [...latin1.matchAll(/(?:^|[\r\n])(\d+)\s+(\d+)\s+obj\b/g)];
  const endobjMatches = [...latin1.matchAll(/\bendobj\b/g)];
  const hasClassicXref = /(?:^|[\r\n])xref\s*[\r\n]/.test(latin1);
  const hasXrefStream = /\/Type\s*\/XRef\b/.test(latin1);
  const hasTrailer = /\btrailer\s*<</.test(latin1);
  const hasEncrypt = /\/Encrypt\b/.test(latin1);

  let startxrefPointsValid = false;
  if (lastStartxref !== null && lastStartxref >= 0 && lastStartxref < buf.length) {
    const slice = latin1.slice(lastStartxref, lastStartxref + 64);
    startxrefPointsValid = /^\s*xref\b/.test(slice) || /^\s*\d+\s+\d+\s+obj\b/.test(slice);
  }

  const issues = [];
  if (!pdfVersion) issues.push({ code: 'MISSING_HEADER', severity: 'critical', message: 'Missing %PDF-x.y header.' });
  else if (headerOffset > 0) issues.push({ code: 'GARBAGE_PREFIX', severity: 'warning', message: `Header starts at byte offset ${headerOffset} instead of 0.` });
  if (eofCount === 0) issues.push({ code: 'MISSING_EOF', severity: 'critical', message: 'Missing %%EOF trailer marker (truncated PDF).' });
  if (eofCount > 1) issues.push({ code: 'MULTIPLE_REVISIONS', severity: 'info', message: `${eofCount} incremental %%EOF revisions found; older shadow objects may persist.` });
  if (lastStartxref === null) issues.push({ code: 'MISSING_STARTXREF', severity: 'critical', message: 'Missing startxref byte pointer.' });
  else if (!startxrefPointsValid) issues.push({ code: 'BROKEN_STARTXREF', severity: 'critical', message: `startxref offset ${lastStartxref} does not point to xref table or XRef stream.` });
  if (!hasClassicXref && !hasXrefStream) issues.push({ code: 'MISSING_XREF', severity: 'critical', message: 'No classic xref table or /Type /XRef stream found.' });
  if (objMatches.length !== endobjMatches.length) issues.push({ code: 'UNBALANCED_OBJECTS', severity: 'warning', message: `Object count (${objMatches.length}) does not match endobj count (${endobjMatches.length}).` });

  const status = issues.some((i) => i.severity === 'critical') ? 'CORRUPT' : issues.some((i) => i.severity === 'warning') ? 'WARN' : 'HEALTHY';
  return {
    status,
    byteLength: buf.length,
    pdfVersion,
    headerOffset,
    eofCount,
    incrementalRevisions: Math.max(0, eofCount - 1),
    objectCount: objMatches.length,
    endobjCount: endobjMatches.length,
    hasClassicXref,
    hasXrefStream,
    hasTrailer,
    hasEncrypt,
    lastStartxref,
    startxrefPointsValid,
    issues
  };
}

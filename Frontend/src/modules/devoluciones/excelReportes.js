// Generador mínimo de .xlsx (Open XML + ZIP sin compresión), sin dependencias ni llamadas al backend.
const encoder = new TextEncoder();
const xml = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function uint16(n) { return [n & 255, n >>> 8 & 255]; }
function uint32(n) { return [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]; }
const table = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let v = i;
  for (let j = 0; j < 8; j++)
    v = (v & 1) ? 0xEDB88320 ^ (v >>> 1) : v >>> 1;
  table[i] = v >>> 0;
}
function crc(bytes) {
  let c = 0xffffffff; for (const b of bytes)
    c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
}
function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  for (const [name, body] of files) {
    const path = encoder.encode(name), data = encoder.encode(body), check = crc(data);
    const local = Uint8Array.from([...uint32(0x04034b50), ...uint16(20), ...uint16(0), ...uint16(0), ...uint16(0), ...uint16(0), ...uint32(check), ...uint32(data.length), ...uint32(data.length), ...uint16(path.length), ...uint16(0), ...path]);
    parts.push(local, data);
    central.push(Uint8Array.from([...uint32(0x02014b50), ...uint16(20), ...uint16(20), ...uint16(0), ...uint16(0), ...uint16(0), ...uint16(0), ...uint32(check), ...uint32(data.length), ...uint32(data.length), ...uint16(path.length), ...uint16(0), ...uint16(0), ...uint16(0), ...uint16(0), ...uint32(0), ...uint32(offset), ...path]));
    offset += local.length + data.length;
  }
  const centralSize = central.reduce((n, b) => n + b.length, 0);
  parts.push(...central, Uint8Array.from([...uint32(0x06054b50), ...uint16(0), ...uint16(0), ...uint16(files.length), ...uint16(files.length), ...uint32(centralSize), ...uint32(offset), ...uint16(0)]));
  return new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const columns = n => {
  let s = ''; for (n++; n > 0; n = Math.floor((n - 1) / 26))
    s = String.fromCharCode(65 + (n - 1) % 26) + s; return s;
};
function sheet(headers, rows) {
  const all = [headers, ...rows];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + all.map((row, i) => '<row r="' + (i + 1) + '">' + row.map((v, j) => '<c r="' + columns(j) + (i + 1) + '" t="inlineStr"><is><t>' + xml(v) + '</t></is></c>').join('') + '</row>').join('') + '</sheetData></worksheet>';
}
export function crearExcel(rows) {
  const one = sheet(['Código', 'Factura', 'Cliente', 'Sucursal', 'Fecha', 'Estado', 'Importe (BOB)', 'Reembolso', 'Motivo'], rows.map(r => [r.codigo, r.factura, r.cliente, 'La Paz · Central', r.fecha, r.estado, r.importe, r.reembolso, r.motivo]));
  const two = sheet(['Código devolución', 'Factura', 'Estado nota', 'Contabilidad', 'N.º asiento'], rows.map(r => [r.codigo, r.factura, r.nota, r.contabilidad, r.asiento || '']));
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Devoluciones" sheetId="1" r:id="rId1"/><sheet name="Notas de crédito" sheetId="2" r:id="rId2"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', one], ['xl/worksheets/sheet2.xml', two]
  ]);
}

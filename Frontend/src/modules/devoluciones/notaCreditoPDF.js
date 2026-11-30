// Documento PDF descargable de ejemplo. No es una nota de credito fiscal.
import { money } from './datosPrueba.js';

function ascii(value) {
  return String(value ?? '—')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '-');
}

function escaped(text) {
  return ascii(text).replace(/[\\()]/g, '\\$&');
}

function texto(x, y, value, size = 11, bold = false) {
  return `BT /${bold ? 'F2' : 'F1'} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${escaped(value)}) Tj ET`;
}

function crearBytes(registro) {
  const instrucciones = [];
  let y = 796;
  const agregar = (value, size = 11, bold = false, gap = 23) => {
    instrucciones.push(texto(48, y, value, size, bold));
    y -= gap;
  };

  agregar('RePay | Nota de credito - documento de prueba', 17, true, 34);
  agregar('SIN VALIDEZ FISCAL - NO EMITIDO ANTE IMPUESTOS', 11, true, 34);
  instrucciones.push('0.7 w 48 721 m 547 721 l S');
  y = 690;
  agregar(`Devolucion: ${registro.codigo}`, 13, true);
  agregar(`Factura original: ${registro.factura}`);
  agregar(`Cliente: ${registro.cliente}`);
  agregar(`Fecha de prueba: ${new Date().toLocaleDateString('es-BO')}`);
  agregar(`Importe: ${money(registro.importe)}`, 13, true);
  agregar(`Tipo: ${registro.tipo}`);
  agregar(`Motivo: ${registro.motivo}`);
  agregar(`Pago original: ${registro.pago}`);
  agregar(`Reembolso seleccionado: ${registro.reembolso}`);
  if (registro.observaciones) {
    agregar(`Observaciones: ${String(registro.observaciones).slice(0, 75)}`);
  }
  y -= 15;
  agregar('Este archivo muestra una vista previa local para pruebas del frontend.', 10);
  agregar('No sustituye una nota de credito electronica emitida por el backend.', 10);

  const stream = instrucciones.join('\n') + '\n';
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
  ];
  let contenido = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, objeto] of objetos.entries()) {
    offsets.push(contenido.length);
    contenido += `${index + 1} 0 obj\n${objeto}\nendobj\n`;
  }
  const inicioXref = contenido.length;
  contenido += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    contenido += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  contenido += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
  return new TextEncoder().encode(contenido);
}

export function crearNotaCreditoPDF(registro) {
  return new Blob([crearBytes(registro)], { type: 'application/pdf' });
}

export function descargarNotaCreditoPDF(registro) {
  const url = URL.createObjectURL(crearNotaCreditoPDF(registro));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `nota-credito-${registro.codigo}.pdf`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function previsualizarNotaCreditoPDF(registro) {
  const url = URL.createObjectURL(crearNotaCreditoPDF(registro));
  const nuevaVentana = window.open(url, '_blank', 'noopener,noreferrer');
  if (!nuevaVentana) {
    descargarNotaCreditoPDF(registro);
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

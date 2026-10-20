function cleanText(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '?');
}

function escapePdfText(value: string) {
  return cleanText(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapCell(value: string, width: number, maxLines = 8) {
  const words = cleanText(value).split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (word.length > width) {
      if (line) lines.push(line);
      line = '';
      for (let offset = 0; offset < word.length; offset += width) {
        const part = word.slice(offset, offset + width);
        if (part.length === width) lines.push(part);
        else line = part;
      }
    } else if (!line) {
      line = word;
    } else if (line.length + word.length + 1 <= width) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (!lines.length) return [''];
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(0, width - 3))}...`;
  }
  return lines;
}

function cellValue(value: unknown) {
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === 'object' && value !== null) return JSON.stringify(value);
  return String(value ?? '');
}

export type PdfTableSection = {
  title: string;
  headers: readonly string[];
  rows: Array<Record<string, unknown>>;
};

function jpegDimensions(jpeg: Buffer) {
  let offset = 2;
  while (offset < jpeg.length) {
    if (jpeg[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = jpeg[offset + 1];
    const segmentLength = jpeg.readUInt16BE(offset + 2);
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      const height = jpeg.readUInt16BE(offset + 5);
      const width = jpeg.readUInt16BE(offset + 7);
      const components = jpeg[offset + 9];
      if (!width || !height || ![1, 3, 4].includes(components)) {
        throw new Error('Unsupported school logo JPEG format.');
      }
      return { width, height, colorSpace: components === 1 ? 'DeviceGray' : components === 4 ? 'DeviceCMYK' : 'DeviceRGB' };
    }
    if (marker === 0xd9 || marker === 0xda) break;
    offset += 2 + segmentLength;
  }
  throw new Error('Unable to read school logo JPEG dimensions.');
}

export function createTablePdf(title: string, sections: PdfTableSection[], logo: Buffer, watermark: Buffer) {
  const logoDimensions = jpegDimensions(logo);
  const watermarkDimensions = jpegDimensions(watermark);
  const pageWidth = 842;
  const margin = 36;
  const tableWidth = pageWidth - margin * 2;
  const headerHeight = 26;
  const bottomLimit = 42;
  const pageContents: string[][] = [];
  let commands: string[] = [];
  let y = 0;

  const text = (value: string, x: number, baseline: number, font = 'F1', size = 8) =>
    `BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${baseline.toFixed(2)} Tm (${escapePdfText(value)}) Tj ET`;

  const startPage = (sectionTitle: string, headers: readonly string[]) => {
    commands = [];
    pageContents.push(commands);
    commands.push(`q 220 0 0 220 ${(pageWidth - 220) / 2} 165 cm /Watermark Do Q`);
    commands.push(`q 48 0 0 48 ${margin} 532 cm /Logo Do Q`);
    commands.push(text(title, margin + 58, 558, 'F2', 16));
    commands.push(text(sectionTitle, margin + 58, 540, 'F2', 10));
    const columnWidth = tableWidth / headers.length;
    commands.push('0.91 0.87 0.96 rg');
    commands.push(`${margin} 492 ${tableWidth} ${headerHeight} re f`);
    commands.push('0.50 0.39 0.64 RG 0.6 w');
    commands.push(`${margin} 492 ${tableWidth} ${headerHeight} re S`);
    headers.forEach((header, index) => {
      const x = margin + index * columnWidth;
      if (index > 0) commands.push(`${x.toFixed(2)} 492 m ${x.toFixed(2)} 518 l S`);
      commands.push(text(header.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), x + 5, 502, 'F2', 8));
    });
    y = 492;
  };

  for (const section of sections) {
    if (!section.headers.length) continue;
    const rows = section.rows.length
      ? section.rows
      : [{ [section.headers[0]]: 'No records found' }];
    if (!commands.length || y < 110) startPage(section.title, section.headers);
    else {
      commands.push(text(section.title, margin, y - 17, 'F2', 10));
      y -= 28;
      if (y < bottomLimit + headerHeight) startPage(section.title, section.headers);
      else {
        const columnWidth = tableWidth / section.headers.length;
        commands.push('0.91 0.87 0.96 rg');
        commands.push(`${margin} ${(y - headerHeight).toFixed(2)} ${tableWidth} ${headerHeight} re f`);
        commands.push('0.50 0.39 0.64 RG 0.6 w');
        commands.push(`${margin} ${(y - headerHeight).toFixed(2)} ${tableWidth} ${headerHeight} re S`);
        section.headers.forEach((header, index) => {
          const x = margin + index * columnWidth;
          if (index > 0) commands.push(`${x.toFixed(2)} ${(y - headerHeight).toFixed(2)} m ${x.toFixed(2)} ${y.toFixed(2)} l S`);
          commands.push(text(header.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), x + 5, y - 16, 'F2', 8));
        });
        y -= headerHeight;
      }
    }

    const columnWidth = tableWidth / section.headers.length;
    for (const row of rows) {
      const cells = section.headers.map((header) => {
        const value = wrapCell(cellValue(row[header]), Math.max(10, Math.floor((columnWidth - 10) / 4.2)));
        return value;
      });
      const rowHeight = Math.max(24, Math.max(...cells.map((lines) => lines.length)) * 10 + 10);
      if (y - rowHeight < bottomLimit) startPage(section.title, section.headers);
      const rowBottom = y - rowHeight;
      commands.push('0.72 0.69 0.77 RG 0.45 w');
      commands.push(`${margin} ${rowBottom.toFixed(2)} ${tableWidth} ${rowHeight.toFixed(2)} re S`);
      cells.forEach((lines, index) => {
        const x = margin + index * columnWidth;
        if (index > 0) commands.push(`${x.toFixed(2)} ${rowBottom.toFixed(2)} m ${x.toFixed(2)} ${y.toFixed(2)} l S`);
        lines.forEach((line, lineIndex) => {
          commands.push(text(line, x + 5, y - 14 - lineIndex * 10, 'F1', 8));
        });
      });
      y = rowBottom;
    }
    commands.push(text(`${section.rows.length} record${section.rows.length === 1 ? '' : 's'}`, margin, Math.max(bottomLimit - 8, y - 14), 'F1', 8));
    y -= 27;
  }

  if (!pageContents.length) startPage(title, ['Information']);

  const objects = new Map<number, Buffer>();
  const pageIds = pageContents.map((_, index) => 8 + index * 2);
  objects.set(1, Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'ascii'));
  objects.set(2, Buffer.from(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageContents.length} >>`, 'ascii'));
  objects.set(3, Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', 'ascii'));
  objects.set(4, Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>', 'ascii'));
  objects.set(5, Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${logoDimensions.width} /Height ${logoDimensions.height} /ColorSpace /${logoDimensions.colorSpace} /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.length} >>\nstream\n`, 'ascii'),
    logo,
    Buffer.from('\nendstream', 'ascii')
  ]));
  objects.set(6, Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${watermarkDimensions.width} /Height ${watermarkDimensions.height} /ColorSpace /${watermarkDimensions.colorSpace} /BitsPerComponent 8 /Filter /DCTDecode /Length ${watermark.length} >>\nstream\n`, 'ascii'),
    watermark,
    Buffer.from('\nendstream', 'ascii')
  ]));

  pageContents.forEach((page, index) => {
    const contentId = 7 + index * 2;
    const pageId = 8 + index * 2;
    const content = Buffer.from(page.join('\n'), 'ascii');
    objects.set(contentId, Buffer.concat([
      Buffer.from(`<< /Length ${content.length} >>\nstream\n`, 'ascii'),
      content,
      Buffer.from('\nendstream', 'ascii')
    ]));
    objects.set(pageId, Buffer.from(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} 595] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Logo 5 0 R /Watermark 6 0 R >> >> /Contents ${contentId} 0 R >>`,
      'ascii'
    ));
  });

  const objectCount = 6 + pageContents.length * 2;
  const header = Buffer.from('%PDF-1.4\n', 'ascii');
  const chunks: Buffer[] = [header];
  let byteOffset = header.length;
  const offsets = [0];
  for (let id = 1; id <= objectCount; id += 1) {
    const objectHeader = Buffer.from(`${id} 0 obj\n`, 'ascii');
    const object = objects.get(id);
    if (!object) throw new Error(`Missing PDF object ${id}.`);
    const objectFooter = Buffer.from('\nendobj\n', 'ascii');
    offsets[id] = byteOffset;
    chunks.push(objectHeader, object, objectFooter);
    byteOffset += objectHeader.length + object.length + objectFooter.length;
  }
  const xrefOffset = byteOffset;
  const xref = [
    `xref\n0 ${objectCount + 1}`,
    '0000000000 65535 f ',
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n `)
  ].join('\n');
  chunks.push(Buffer.from(
    `${xref}\ntrailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
    'ascii'
  ));
  return Buffer.concat(chunks);
}

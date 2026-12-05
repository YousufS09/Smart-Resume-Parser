// Builds tests/test-files/scanned.pdf: the sample resume as a picture with no text layer,
// like a scanned document. Run once: node scripts/make-scanned-fixture.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { pdf } from 'pdf-to-img';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const source = await readFile(new URL('../tests/test-files/sample.pdf', import.meta.url));
const document = await pdf(source, { scale: 2 });
const png = await document.getPage(1);

// Decode the PNG into raw RGB pixels
const image = await loadImage(png);
const { width, height } = image;
const canvas = createCanvas(width, height);
const context = canvas.getContext('2d');
context.fillStyle = '#ffffff';
context.fillRect(0, 0, width, height);
context.drawImage(image, 0, 0);
const rgba = context.getImageData(0, 0, width, height).data;
const rgb = Buffer.alloc(width * height * 3);
for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
  rgb[j] = rgba[i];
  rgb[j + 1] = rgba[i + 1];
  rgb[j + 2] = rgba[i + 2];
}
const pixels = deflateSync(rgb);

// A one-page PDF whose only content is that image (US Letter, 612 x 792 points)
const pageWidth = 612;
const pageHeight = Math.round((pageWidth * height) / width);
const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  { dict: `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${pixels.length} >>`, data: pixels },
  { dict: `<< /Length ${Buffer.byteLength(content)} >>`, data: Buffer.from(content) },
];

const chunks = [Buffer.from('%PDF-1.4\n')];
const offsets = [];
let size = chunks[0].length;
const push = (buffer) => {
  chunks.push(buffer);
  size += buffer.length;
};

objects.forEach((object, index) => {
  offsets.push(size);
  if (typeof object === 'string') {
    push(Buffer.from(`${index + 1} 0 obj\n${object}\nendobj\n`));
  } else {
    push(Buffer.from(`${index + 1} 0 obj\n${object.dict}\nstream\n`));
    push(object.data);
    push(Buffer.from('\nendstream\nendobj\n'));
  }
});

const xrefStart = size;
const xref = [`xref\n0 ${objects.length + 1}\n`, '0000000000 65535 f \n', ...offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`)].join('');
push(Buffer.from(`${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`));

const out = new URL('../tests/test-files/scanned.pdf', import.meta.url);
await writeFile(out, Buffer.concat(chunks));
console.log(`Wrote ${out.pathname} (${width}x${height} image, ${size} bytes)`);

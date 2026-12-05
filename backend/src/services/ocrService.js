const os = require('os');
const path = require('path');

/*
  OCR for scanned or image-only PDFs.

  pdf-parse only reads a PDF's text layer. A scanned resume has none, so its pages are
  rendered to images (pdf-to-img, which uses pdfjs) and read with Tesseract (tesseract.js).
  Both run inside Node; no external service or API key is needed.

  Settings:
    OCR_ENABLED      'false' turns OCR off (default: on)
    OCR_MAX_PAGES    pages to read, from the first (default: 3; resumes are short and OCR is slow)
    OCR_LANG         Tesseract language code(s), e.g. 'eng' or 'eng+fra' (default: 'eng')
*/

// Below this many letters/digits, a PDF's text layer is treated as missing
const MIN_TEXT_CHARACTERS = 40;

// Rendering scale: 2x gives Tesseract enough resolution for normal resume font sizes
const RENDER_SCALE = 2;

exports.isOcrEnabled = () => process.env.OCR_ENABLED !== 'false';

const getMaxPages = () => {
  const value = Number(process.env.OCR_MAX_PAGES);
  return Number.isInteger(value) && value > 0 ? Math.min(value, 10) : 3;
};

/** True when extracted text is too short to be a real resume text layer. */
exports.needsOcr = (text) => (String(text || '').match(/[\p{L}\p{N}]/gu) || []).length < MIN_TEXT_CHARACTERS;

// One Tesseract worker is created on first use and reused, because starting one
// (loading the language data) takes several seconds.
let workerPromise = null;

const getWorker = () => {
  if (!workerPromise) {
    const { createWorker } = require('tesseract.js');
    workerPromise = createWorker(process.env.OCR_LANG || 'eng', 1, {
      // Language data is downloaded once and cached here
      cachePath: path.join(os.tmpdir(), 'resume-parser-tessdata'),
    }).catch((error) => {
      workerPromise = null; // allow a retry on the next request
      throw error;
    });
  }
  return workerPromise;
};

/**
 * Renders the first pages of a PDF and returns the text Tesseract reads from them.
 * Returns '' when nothing could be read.
 */
exports.ocrPdf = async (buffer) => {
  // pdf-to-img is an ES module, so it is loaded with import() from this CommonJS file
  const { pdf } = await import('pdf-to-img');
  const document = await pdf(buffer, { scale: RENDER_SCALE });
  const worker = await getWorker();
  const pageCount = Math.min(document.length, getMaxPages());
  const pages = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const image = await document.getPage(pageNumber);
    const { data } = await worker.recognize(image);
    if (data?.text) {
      pages.push(data.text);
    }
  }

  return pages.join('\n');
};

/** Stops the Tesseract worker (used by tests and on shutdown). */
exports.terminateOcr = async () => {
  if (workerPromise) {
    const worker = await workerPromise.catch(() => null);
    workerPromise = null;
    await worker?.terminate();
  }
};

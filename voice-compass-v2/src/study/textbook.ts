/** Reads a PDF, photo or text file in the browser. Scanned pages go through OCR (English, Hindi, Bengali). */
export async function readBook(file: File, progress: (message: string) => void): Promise<string[]> {
  const ocr = async (image: File | HTMLCanvasElement) => {
    const { recognize } = await import('tesseract.js');
    return (await recognize(image, 'eng+hin+ben+tam+tel')).data.text;
  };
  let text = '';
  if (file.type.startsWith('image/')) text = await ocr(file);
  else if (file.type === 'application/pdf') {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    for (let n = 1; n <= doc.numPages; n++) {
      progress(`Reading page ${n} of ${doc.numPages}`);
      const page = await doc.getPage(n);
      let found = (await page.getTextContent()).items.map(i => ('str' in i ? i.str : '')).join(' ');
      if (found.trim().length < 30) {
        const viewport = page.getViewport({ scale: 2 });
        const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height });
        await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
        found = await ocr(canvas);
      }
      text += ` ${found}`;
    }
  } else text = await file.text();
  return text.replace(/\s+/g, ' ').match(/.{1,600}(\s|$)/g) ?? [];
}

/** The two passages sharing the most words with the question. */
export function relevant(chunks: string[], question: string) {
  const words = question.toLowerCase().split(/[\s,.?!।]+/).filter(w => w.length > 2);
  const score = (c: string) => words.filter(w => c.toLowerCase().includes(w)).length;
  return [...chunks].sort((a, b) => score(b) - score(a)).slice(0, 2).join('\n');
}

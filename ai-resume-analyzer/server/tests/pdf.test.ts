import { describe, it, expect, vi } from 'vitest';
import { pdfService } from '../src/services/pdf.service';
import { ApiError } from '../src/utils/apiError';

const textPdf = `%PDF-1.5
1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj
2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj
3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources <</Font <</F1 5 0 R>>>>>> endobj
4 0 obj <</Length 180>> stream
BT
/F1 14 Tf 72 720 Td (Mostafa Mahmoud Gadallah) Tj
/F1 11 Tf 0 -20 Td (Software Engineer & Computer Science Student) Tj
/F1 11 Tf 0 -30 Td (SKILLS: React, Node.js, TypeScript, Express, PHP, Laravel) Tj
ET
endstream endobj
5 0 obj <</Type /Font /Subtype /Type1 /BaseFont /Helvetica>> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000236 00000 n 
0000000468 00000 n 
trailer <</Size 6 /Root 1 0 R>>
startxref
547
%%EOF`;

const scannedPdf = `%PDF-1.5
1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj
2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj
3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R>> endobj
4 0 obj <</Length 10>> stream
BI ID EI
endstream endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000201 00000 n 
trailer <</Size 5 /Root 1 0 R>>
startxref
260
%%EOF`;

describe('pdf extraction', () => {
  it('extracts the text of a text-based PDF', async () => {
    const text = await pdfService.extractText(Buffer.from(textPdf));

    expect(text).toContain('Mostafa Mahmoud Gadallah');
    expect(text).toContain('TypeScript');
  });

  it('refuses a scanned PDF with no text layer', async () => {
    await expect(pdfService.extractText(Buffer.from(scannedPdf))).rejects.toMatchObject({
      code: 'PDF_NO_TEXT',
    });
  });

  it('reports a controlled error for a file that is not a PDF', async () => {
    await expect(pdfService.extractText(Buffer.from('not a pdf at all'))).rejects.toBeInstanceOf(ApiError);
  });

  it('never writes the resume text to the log, only its size', async () => {
    const logged: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
      logged.push(args.map((arg) => String(arg)).join(' '));
    });

    try {
      await pdfService.extractText(Buffer.from(textPdf));
    } finally {
      spy.mockRestore();
    }

    expect(logged.length).toBeGreaterThan(0);
    const joined = logged.join('\n');
    expect(joined).not.toContain('Mostafa Mahmoud Gadallah');
    expect(joined).not.toContain('Backend Engineer');
    expect(joined).toMatch(/length/i);
  });
});

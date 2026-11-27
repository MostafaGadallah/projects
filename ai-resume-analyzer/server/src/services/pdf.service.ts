import { PDFParse } from 'pdf-parse';
import { ApiError } from '../utils/apiError';

export class PdfService {
  /**
   * Extracts clean, normalized text from a text-based PDF file buffer.
   * Throws controlled ApiErrors:
   * - PDF_EXTRACTION_FAILED: If parsing fails (corrupted, password protected, invalid PDF structure)
   * - PDF_NO_TEXT: If extraction returns empty text (scanned / image-only PDF)
   */
  public async extractText(buffer: Buffer): Promise<string> {
    if (!buffer || buffer.length === 0) {
      throw new ApiError(400, 'PDF_EXTRACTION_FAILED', 'Uploaded PDF buffer is empty.');
    }

    const bufferSizeKb = (buffer.length / 1024).toFixed(1);
    console.log(`[PdfService] Processing PDF buffer size: ${bufferSizeKb} KB`);

    let rawText: string | undefined = undefined;
    let parseError: unknown = null;

    // 1. Try PDFParse v2 class API (with Uint8Array)
    try {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      const result = await parser.getText({ pageJoiner: '\n' });
      rawText = result.text || '';
      await parser.destroy();
    } catch (v2Err: unknown) {
      parseError = v2Err;
      console.warn('[PdfService] PDFParse v2 class API encountered error:', v2Err instanceof Error ? v2Err.message : v2Err);
      
      // 2. Fallback to function call import if v2 class API fails
      try {
        const pdfModule = await import('pdf-parse');
        const parseFn =
          typeof pdfModule === 'function'
            ? pdfModule
            : typeof (pdfModule as any)?.default === 'function'
            ? (pdfModule as any).default
            : null;

        if (typeof parseFn === 'function') {
          const fallbackData = await parseFn(buffer);
          rawText = fallbackData.text || '';
          parseError = null;
        }
      } catch (fallbackErr) {
        console.error('[PdfService] Fallback PDF parser also failed:', fallbackErr);
      }
    }

    // If PDF parsing failed completely
    if (rawText === undefined && parseError) {
      throw new ApiError(
        400,
        'PDF_EXTRACTION_FAILED',
        'Unable to read this PDF. Please try exporting the resume as PDF again.'
      );
    }

    // Normalize text
    const cleanedText = this.normalizeText(rawText || '');

    console.log(`[PdfService] Extracted text length: ${cleanedText.length}`);
    if (cleanedText.length > 0) {
      const preview = cleanedText.slice(0, 100).replace(/\n/g, ' ');
      console.log(`[PdfService] Text preview (first 100 chars): "${preview}..."`);
    }

    // Validate that non-empty text exists
    if (cleanedText.length === 0 || !/[a-zA-Z0-9]/.test(cleanedText)) {
      throw new ApiError(
        400,
        'PDF_NO_TEXT',
        'No readable text was found in this PDF. Scanned image-only PDFs are not supported.'
      );
    }

    return cleanedText;
  }

  /**
   * Normalizes whitespace and removes control characters while preserving section structure.
   */
  private normalizeText(text: string): string {
    return text
      // Replace carriage returns
      .replace(/\r\n/g, '\n')
      // Remove null and non-printable control characters except tab and newline
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
      // Replace multiple horizontal spaces/tabs with a single space
      .replace(/[ \t]+/g, ' ')
      // Limit consecutive blank lines to at most 2
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
}

export const pdfService = new PdfService();

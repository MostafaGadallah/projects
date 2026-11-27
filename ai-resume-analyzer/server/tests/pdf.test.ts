import { pdfService } from '../src/services/pdf.service';
import { ApiError } from '../src/utils/apiError';

async function runPdfUnitTests() {
  console.log('=== RUNNING DIRECT PDF EXTRACTION TESTS ===');

  // Test 1: Valid Word-exported style text PDF
  const validTextPdf = `%PDF-1.5
1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj
2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj
3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources <</Font <</F1 5 0 R>>>>>> endobj
4 0 obj <</Length 180>> stream
BT
/F1 14 Tf 72 720 Td (Mostafa Mahmoud Gadallah) Tj
/F1 11 Tf 0 -20 Td (Software Engineer & Computer Science Student) Tj
/F1 11 Tf 0 -30 Td (SKILLS: React, Node.js, TypeScript, Express, PHP, Laravel) Tj
/F1 11 Tf 0 -30 Td (EXPERIENCE: Built full stack AI Resume Analyzer web application.) Tj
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

  try {
    const text = await pdfService.extractText(Buffer.from(validTextPdf));
    if (text && text.includes('Mostafa Mahmoud Gadallah')) {
      console.log('✓ TEST 1 PASSED: Valid Word-exported PDF text extracted successfully. Length:', text.length);
    } else {
      console.error('✗ TEST 1 FAILED: Unexpected extracted text:', text);
    }
  } catch (err) {
    console.error('✗ TEST 1 FAILED with exception:', err);
  }

  // Test 2: Scanned / Empty PDF (no text streams)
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

  try {
    await pdfService.extractText(Buffer.from(scannedPdf));
    console.error('✗ TEST 2 FAILED: Expected PDF_NO_TEXT error for scanned/empty PDF');
  } catch (err: any) {
    if (err instanceof ApiError && err.code === 'PDF_NO_TEXT') {
      console.log('✓ TEST 2 PASSED: Scanned/empty PDF threw PDF_NO_TEXT as expected.');
    } else {
      console.error('✗ TEST 2 FAILED with unexpected error:', err);
    }
  }

  // Test 3: Malformed PDF binary
  try {
    await pdfService.extractText(Buffer.from('Corrupted non-PDF raw binary stream data'));
    console.error('✗ TEST 3 FAILED: Expected PDF_EXTRACTION_FAILED for malformed file');
  } catch (err: any) {
    if (err instanceof ApiError && (err.code === 'PDF_EXTRACTION_FAILED' || err.code === 'PDF_NO_TEXT')) {
      console.log('✓ TEST 3 PASSED: Malformed PDF threw controlled error code:', err.code);
    } else {
      console.error('✗ TEST 3 FAILED with unexpected error:', err);
    }
  }

  console.log('=== ALL DIRECT PDF EXTRACTION TESTS COMPLETED ===');
}

runPdfUnitTests();

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

const textPdf = `%PDF-1.5
1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj
2 0 obj <</Type /Pages /Kids [3 0 R] /Count 1>> endobj
3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources <</Font <</F1 5 0 R>>>>>> endobj
4 0 obj <</Length 120>> stream
BT
/F1 14 Tf 72 720 Td (Mostafa Mahmoud Gadallah) Tj
/F1 11 Tf 0 -20 Td (Backend Engineer, TypeScript, Node.js) Tj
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

describe('health', () => {
  it('answers on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/analysis', () => {
  it('rejects a request with no file', async () => {
    const res = await request(app).post('/api/analysis').field('jobDescription', 'Backend engineer');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects a file that is not a PDF', async () => {
    const res = await request(app)
      .post('/api/analysis')
      .attach('resume', Buffer.from('plain text, not a pdf'), { filename: 'cv.txt', contentType: 'text/plain' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  it('analyzes a PDF offline when no model key is configured', async () => {
    const res = await request(app)
      .post('/api/analysis')
      .field('jobDescription', 'Backend engineer with TypeScript, Node.js and Kubernetes')
      .attach('resume', Buffer.from(textPdf), { filename: 'cv.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.engine).toBe('local');

    const analysis = res.body.data.analysis;
    expect(analysis.heuristicMatchScore).toBeGreaterThan(0);
    expect(analysis.heuristicMatchScore).toBeLessThanOrEqual(100);
    expect(analysis.skills.map((skill: { name: string }) => skill.name)).toContain('TypeScript');
    expect(analysis.missingSkills.map((skill: { skill: string }) => skill.skill)).toContain('Kubernetes');
  });

  it('answers 404 with the shared shape for an unknown route', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

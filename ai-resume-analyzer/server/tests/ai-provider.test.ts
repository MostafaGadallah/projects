import { describe, it, expect, afterEach, afterAll, vi } from 'vitest';
import { GeminiAIService } from '../src/services/ai/ai.service';
import { env } from '../src/config/env';
import { ApiError } from '../src/utils/apiError';

const originalKey = env.AI_API_KEY;
const originalMaxChars = env.AI_MAX_RESUME_CHARS;

/** A provider reply in the shape the service parses. */
function geminiReply(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
    }),
    text: async () => '',
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  env.AI_API_KEY = originalKey;
  env.AI_MAX_RESUME_CHARS = originalMaxChars;
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('the model provider client', () => {
  it('gives up on a provider that never answers, with a 504', async () => {
    env.AI_API_KEY = 'test-key';
    const timeout = Object.assign(new Error('The operation was aborted due to timeout'), {
      name: 'TimeoutError',
    });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(timeout));

    const service = new GeminiAIService();

    await expect(service.analyzeResume('a resume', 'a job description')).rejects.toMatchObject({
      statusCode: 504,
      code: 'AI_TIMEOUT',
    });
  });

  it('turns a provider error status into a 502 without leaking the provider body', async () => {
    env.AI_API_KEY = 'test-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'internal provider detail that must not reach the client',
      } as unknown as Response)
    );

    const service = new GeminiAIService();

    await expect(service.analyzeResume('a resume', 'a job description')).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_SERVICE_UNAVAILABLE',
    });
  });

  it('refuses a reply that is not JSON', async () => {
    env.AI_API_KEY = 'test-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'not json at all' }] } }] }),
        text: async () => '',
      } as unknown as Response)
    );

    const service = new GeminiAIService();

    await expect(service.analyzeResume('a resume', 'a job description')).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_MALFORMED_JSON',
    });
  });

  it('refuses an empty reply', async () => {
    env.AI_API_KEY = 'test-key';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [] }),
        text: async () => '',
      } as unknown as Response)
    );

    const service = new GeminiAIService();

    await expect(service.analyzeResume('a resume', 'a job description')).rejects.toMatchObject({
      statusCode: 502,
      code: 'AI_EMPTY_RESPONSE',
    });
  });

  it('cuts a long resume to the configured cap before it reaches the model', async () => {
    env.AI_API_KEY = 'test-key';
    env.AI_MAX_RESUME_CHARS = 50;

    const fetchMock = vi.fn().mockResolvedValue(geminiReply({ summary: 'ok' }));
    vi.stubGlobal('fetch', fetchMock);

    const longResume = `${'A'.repeat(50)}${'B'.repeat(5000)}`;
    const service = new GeminiAIService();
    await service.analyzeResume(longResume, 'a job description');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    const prompt: string = body.contents[0].parts[0].text;

    expect(prompt).toContain('A'.repeat(50));
    expect(prompt).not.toContain('B'.repeat(100));
  });

  it('passes the whole resume when it is under the cap', async () => {
    env.AI_API_KEY = 'test-key';
    env.AI_MAX_RESUME_CHARS = 10_000;

    const fetchMock = vi.fn().mockResolvedValue(geminiReply({ summary: 'ok' }));
    vi.stubGlobal('fetch', fetchMock);

    const service = new GeminiAIService();
    await service.analyzeResume('Kubernetes and Go', 'a job description');

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.contents[0].parts[0].text).toContain('Kubernetes and Go');
  });

  it('refuses to run at all without a key', async () => {
    env.AI_API_KEY = '';
    const service = new GeminiAIService();

    const failure = service.analyzeResume('a resume', 'a job description');
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ code: 'AI_CONFIG_ERROR' });
  });
});

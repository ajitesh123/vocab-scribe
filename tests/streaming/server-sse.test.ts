import { describe, it, expect, vi } from 'vitest';
import { POST } from '@/app/api/transcribe/route';
import { NextRequest } from 'next/server';

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class {
      models = {
        generateContentStream: vi.fn().mockResolvedValue({
          [Symbol.asyncIterator]: async function* () {
            yield { text: 'test transcription' };
          },
        }),
      };
    },
  };
});

function createMockRequest(body: any, apiKey?: string): NextRequest {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (apiKey) headers.set('X-API-Key', apiKey);
  return new NextRequest('http://localhost/api/transcribe', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

describe('/api/transcribe POST', () => {
  it('returns 401 when API key is missing', async () => {
    const req = createMockRequest({ fileUri: 'files/abc', mimeType: 'audio/mp3' });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('returns 400 when fileUri is missing', async () => {
    const req = createMockRequest({ mimeType: 'audio/mp3' }, 'test-key');
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 when mimeType is missing', async () => {
    const req = createMockRequest({ fileUri: 'files/abc' }, 'test-key');
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns SSE content-type header on success', async () => {
    const req = createMockRequest({ fileUri: 'files/abc', mimeType: 'audio/mp3' }, 'test-key');
    const res = await POST(req);
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');
  });

  it('streams data in correct SSE format', async () => {
    const req = createMockRequest({ fileUri: 'files/abc', mimeType: 'audio/mp3' }, 'test-key');
    const res = await POST(req);
    
    // Read the body
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let result = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      result += decoder.decode(value);
    }
    
    expect(result).toContain('data: {"text":"test transcription"}');
    expect(result).toContain('data: [DONE]');
  });
});

import { describe, it, expect, vi } from 'vitest';
import { consumeSSEStream } from '@/lib/geminiService';

function createMockSSEResponse(chunks: string[]): Response {
  let index = 0;
  const stream = new ReadableStream({
    pull(controller) {
      if (index < chunks.length) {
        controller.enqueue(new TextEncoder().encode(chunks[index]));
        index++;
      } else {
        controller.close();
      }
    },
  });
  return new Response(stream);
}

describe('consumeSSEStream', () => {
  it('parses single SSE data chunk correctly', async () => {
    const response = createMockSSEResponse(['data: {"text":"Hello world"}\n\ndata: [DONE]\n\n']);
    const onChunk = vi.fn();
    const result = await consumeSSEStream(response, onChunk);
    expect(result).toBe('Hello world');
    expect(onChunk).toHaveBeenCalledWith('Hello world');
  });

  it('accumulates text across multiple chunks', async () => {
    const response = createMockSSEResponse(['data: {"text":"Hello "}\n\ndata: {"text":"world"}\n\ndata: [DONE]\n\n']);
    const onChunk = vi.fn();
    const result = await consumeSSEStream(response, onChunk);
    expect(result).toBe('Hello world');
    expect(onChunk).toHaveBeenCalledTimes(2);
    expect(onChunk).toHaveBeenNthCalledWith(1, 'Hello ');
    expect(onChunk).toHaveBeenNthCalledWith(2, 'Hello world');
  });

  it('handles data split across multiple reader.read() calls', async () => {
    const response = createMockSSEResponse(['data: {"tex', 't":"hello"}\n\ndata: [DONE]\n\n']);
    const onChunk = vi.fn();
    const result = await consumeSSEStream(response, onChunk);
    expect(result).toBe('hello');
    expect(onChunk).toHaveBeenCalledWith('hello');
  });

  it('handles error events in stream', async () => {
    const response = createMockSSEResponse(['data: {"text":"partial"}\n\ndata: {"error":"Something broke"}\n\n']);
    const onChunk = vi.fn();
    await expect(consumeSSEStream(response, onChunk)).rejects.toThrow('Something broke');
  });

  it('handles empty lines gracefully (keepalives)', async () => {
    const response = createMockSSEResponse(['\n\ndata: {"text":"hello"}\n\n\n\ndata: [DONE]\n\n']);
    const onChunk = vi.fn();
    const result = await consumeSSEStream(response, onChunk);
    expect(result).toBe('hello');
    expect(onChunk).toHaveBeenCalledWith('hello');
  });

  it('returns empty string when stream has only DONE', async () => {
    const response = createMockSSEResponse(['data: [DONE]\n\n']);
    const onChunk = vi.fn();
    const result = await consumeSSEStream(response, onChunk);
    expect(result).toBe('');
    expect(onChunk).not.toHaveBeenCalled();
  });
});

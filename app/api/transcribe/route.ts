import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TRANSCRIPTION_MODEL = 'gemini-3.8-flash';

const TRANSCRIPTION_PROMPT =
  'Please provide a highly accurate, verbatim transcription of the audio in this file. If there are multiple speakers, label them as Speaker 1, Speaker 2, etc. Format the output with clear paragraph breaks. Do not add any preamble or postscript, just provide the transcript text.';

function extractStreamText(chunk: {
  text?: string;
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
  }>;
}): string {
  const parts = chunk.candidates?.[0]?.content?.parts;
  if (!parts?.length) {
    return chunk.text ?? '';
  }

  // Skip thought parts so only the transcript streams to the UI
  return parts
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text!)
    .join('');
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get('X-API-Key');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Missing X-API-Key header' }), { status: 401 });
    }

    const body = await request.json();
    const { fileUri, mimeType } = body;

    if (!fileUri || !mimeType) {
      return new Response(JSON.stringify({ error: 'Missing fileUri or mimeType' }), { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        // Flush headers/proxy buffers immediately so the client enters streaming mode
        controller.enqueue(encoder.encode(': connected\n\n'));

        try {
          const responseStream = await ai.models.generateContentStream({
            model: TRANSCRIPTION_MODEL,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    fileData: {
                      fileUri,
                      mimeType,
                    },
                  },
                  {
                    text: TRANSCRIPTION_PROMPT,
                  },
                ],
              },
            ],
            config: {
              // Default is medium thinking, which buffers the whole answer until reasoning finishes.
              // LOW is the lowest level Gemini 3.8 Flash accepts (MINIMAL returns an error).
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.LOW,
              },
            },
          });

          for await (const chunk of responseStream) {
            const text = extractStreamText(chunk);
            if (!text) continue;

            const data = JSON.stringify({ text });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }

          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error: any) {
          console.error('Streaming error:', error);
          const data = JSON.stringify({ error: error.message || 'Streaming failed' });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error: any) {
    console.error('API Error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Internal server error' }), { status: 500 });
  }
}

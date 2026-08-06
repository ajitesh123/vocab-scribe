import { GoogleGenAI } from '@google/genai';
import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get('X-API-Key');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Missing X-API-Key header' }), { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const mimeType = formData.get('mimeType') as string;

    if (!file || !mimeType) {
      return new Response(JSON.stringify({ error: 'Missing file or mimeType' }), { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const fileBuffer = await file.arrayBuffer();
          let fileState = await ai.files.upload({
            file: new Blob([fileBuffer], { type: mimeType }),
            config: { mimeType },
          });

          while (fileState.state === 'PROCESSING') {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            fileState = await ai.files.get({ name: fileState.name! });
          }

          if (fileState.state === 'FAILED') {
            throw new Error('File processing failed');
          }

          const responseStream = await ai.models.generateContentStream({
            model: 'gemini-2.5-flash',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    fileData: {
                      fileUri: fileState.uri!,
                      mimeType: mimeType,
                    },
                  },
                  {
                    text: 'Please provide a highly accurate, verbatim transcription of the audio in this file. If there are multiple speakers, label them as Speaker 1, Speaker 2, etc. Format the output with clear paragraph breaks. Do not add any preamble or postscript, just provide the transcript text.',
                  },
                ],
              },
            ],
          });

          for await (const chunk of responseStream) {
            if (chunk.text) {
              const data = JSON.stringify({ text: chunk.text });
              controller.enqueue(new TextEncoder().encode(`data: ${data}\n\n`));
            }
          }
          
          controller.enqueue(new TextEncoder().encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error: any) {
          console.error('Streaming error:', error);
          const data = JSON.stringify({ error: error.message || 'Streaming failed' });
          controller.enqueue(new TextEncoder().encode(`data: ${data}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('API Error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Internal server error' }), { status: 500 });
  }
}

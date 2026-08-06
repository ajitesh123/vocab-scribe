import { uploadFileToGemini } from './geminiFileUpload';

interface TranscribeOptions {
  file: File;
  mimeType: string;
  apiKey: string;
  onChunk: (text: string) => void;
  onUploadProgress?: (progress: number) => void;
}

export const consumeSSEStream = async (response: Response, onChunk: (text: string) => void): Promise<string> => {
  if (!response.body) {
    throw new Error('Response body is null');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || ''; // Keep the incomplete line in the buffer

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim();
        if (data === '[DONE]') {
          return fullText;
        }

        let parsed: any;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          continue;
        }

        if (parsed.error) {
          throw new Error(parsed.error);
        }

        if (parsed.text) {
          fullText += parsed.text;
          onChunk(fullText);
        }
      }
    }
  }

  return fullText;
};

/**
 * Upload the media file directly to Gemini (client → Gemini), then ask our
 * API to stream the transcription using only the resulting file URI.
 * This keeps request bodies tiny and avoids Vercel FUNCTION_PAYLOAD_TOO_LARGE.
 */
export const transcribeMedia = async (options: TranscribeOptions): Promise<string> => {
  options.onUploadProgress?.(0);

  const { fileUri, mimeType } = await uploadFileToGemini({
    file: options.file,
    mimeType: options.mimeType,
    apiKey: options.apiKey,
    onProgress: options.onUploadProgress,
  });

  const response = await fetch('/api/transcribe', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': options.apiKey,
    },
    body: JSON.stringify({
      fileUri,
      mimeType,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Transcription failed: ${errorText}`);
  }

  return consumeSSEStream(response, options.onChunk);
};

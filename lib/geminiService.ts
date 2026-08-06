interface TranscribeOptions {
  file: File;
  base64Data?: string;
  mimeType: string;
  apiKey: string;
  isLargeFile: boolean;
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

const transcribeSmallFile = async (options: TranscribeOptions): Promise<string> => {
  const response = await fetch('/api/transcribe', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': options.apiKey,
    },
    body: JSON.stringify({
      base64Data: options.base64Data,
      mimeType: options.mimeType,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Transcription failed: ${errorText}`);
  }

  return consumeSSEStream(response, options.onChunk);
};

const transcribeLargeFile = async (options: TranscribeOptions): Promise<string> => {
  options.onUploadProgress?.(0);
  
  const formData = new FormData();
  formData.append('file', options.file);
  formData.append('mimeType', options.mimeType);

  const response = await fetch('/api/transcribe-large', {
    method: 'POST',
    headers: {
      'X-API-Key': options.apiKey,
    },
    body: formData,
  });

  options.onUploadProgress?.(100);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Transcription failed: ${errorText}`);
  }

  return consumeSSEStream(response, options.onChunk);
};

export const transcribeMedia = async (options: TranscribeOptions): Promise<string> => {
  if (options.isLargeFile) {
    return transcribeLargeFile(options);
  }
  return transcribeSmallFile(options);
};

export const transcribeMedia = async (
  base64Data: string, 
  mimeType: string,
  onChunk: (text: string) => void
): Promise<string> => {
  try {
    const response = await fetch('/api/transcribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ base64Data, mimeType }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to transcribe.');
    }

    if (!response.body) {
      throw new Error('ReadableStream not supported.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      
      const lines = buffer.split('\n');
      // Keep the last partial line in the buffer
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.substring(6);
          if (dataStr === '[DONE]') {
            continue;
          }
          try {
            const data = JSON.parse(dataStr);
            if (data.error) {
              throw new Error(data.error);
            }
            if (data.text) {
              fullText += data.text;
              onChunk(fullText);
            }
          } catch (e: any) {
            if (e.message !== 'Unexpected end of JSON input') {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }
    }

    return fullText;
  } catch (error) {
    console.error("Transcription failed:", error);
    throw error;
  }
};

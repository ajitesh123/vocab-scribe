const GEMINI_UPLOAD_URL = 'https://generativelanguage.googleapis.com/upload/v1beta/files';
const GEMINI_FILES_URL = 'https://generativelanguage.googleapis.com/v1beta';

interface GeminiFileResource {
  name?: string;
  uri?: string;
  mimeType?: string;
  state?: string;
  error?: { message?: string };
}

interface UploadFileOptions {
  file: File;
  mimeType: string;
  apiKey: string;
  onProgress?: (progress: number) => void;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForFileActive(
  fileName: string,
  apiKey: string,
  onProgress?: (progress: number) => void
): Promise<GeminiFileResource> {
  let attempts = 0;
  const maxAttempts = 90; // ~3 minutes at 2s intervals

  while (attempts < maxAttempts) {
    const response = await fetch(`${GEMINI_FILES_URL}/${fileName}?key=${apiKey}`);
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to check file status: ${errorText}`);
    }

    const file = (await response.json()) as GeminiFileResource;
    if (file.state === 'ACTIVE') {
      onProgress?.(100);
      return file;
    }
    if (file.state === 'FAILED') {
      throw new Error(file.error?.message || 'File processing failed on Gemini');
    }

    // Map processing wait into 80–99%
    onProgress?.(Math.min(99, 80 + Math.floor(attempts / 5)));
    await sleep(2000);
    attempts += 1;
  }

  throw new Error('Timed out waiting for Gemini to process the uploaded file');
}

/**
 * Upload a file directly from the browser to the Gemini Files API.
 * Avoids proxying large payloads through the Next.js/Vercel function
 * (hard ~4.5MB request limit).
 */
export async function uploadFileToGemini(options: UploadFileOptions): Promise<{
  fileUri: string;
  mimeType: string;
}> {
  const { file, mimeType, apiKey, onProgress } = options;
  onProgress?.(5);

  const startResponse = await fetch(`${GEMINI_UPLOAD_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'X-Goog-Upload-Protocol': 'resumable',
      'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(file.size),
      'X-Goog-Upload-Header-Content-Type': mimeType,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      file: {
        display_name: file.name,
      },
    }),
  });

  if (!startResponse.ok) {
    const errorText = await startResponse.text();
    throw new Error(`Failed to start Gemini upload: ${errorText}`);
  }

  const uploadUrl = startResponse.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('Gemini did not return an upload URL');
  }

  onProgress?.(20);

  const uploadResponse = await new Promise<Response>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl);
    xhr.setRequestHeader('X-Goog-Upload-Offset', '0');
    xhr.setRequestHeader('X-Goog-Upload-Command', 'upload, finalize');
    xhr.responseType = 'json';

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      // Reserve 20–80% for the binary upload
      const ratio = event.loaded / event.total;
      onProgress?.(20 + Math.round(ratio * 60));
    };

    xhr.onload = () => {
      resolve(
        new Response(JSON.stringify(xhr.response), {
          status: xhr.status,
          statusText: xhr.statusText,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    };
    xhr.onerror = () => reject(new Error('Network error while uploading to Gemini'));
    xhr.send(file);
  });

  if (!uploadResponse.ok) {
    const errorText = await uploadResponse.text();
    throw new Error(`Failed to upload file to Gemini: ${errorText}`);
  }

  const payload = await uploadResponse.json();
  const uploaded = (payload.file ?? payload) as GeminiFileResource;

  if (!uploaded.name || !uploaded.uri) {
    throw new Error('Gemini upload response missing file name or URI');
  }

  onProgress?.(80);

  const ready =
    uploaded.state === 'ACTIVE'
      ? uploaded
      : await waitForFileActive(uploaded.name, apiKey, onProgress);

  if (!ready.uri) {
    throw new Error('Gemini file is active but missing URI');
  }

  return {
    fileUri: ready.uri,
    mimeType: ready.mimeType || mimeType,
  };
}

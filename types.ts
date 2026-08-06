export interface TranscriptionResult {
  text: string;
  timestamp: number;
}

export enum UploadStatus {
  IDLE = 'IDLE',
  QUEUED = 'QUEUED',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface FileData {
  id: string;
  file: File;
  previewUrl?: string;
  base64?: string;
  mimeType: string;
}

export interface TranscriptionItem extends FileData {
  status: UploadStatus;
  transcription?: string;
  errorMessage?: string;
  uploadProgress?: number;
}

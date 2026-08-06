'use client';

import React, { useCallback, useState } from 'react';
import { FileData } from '../types';
import { UploadIcon, CloseIcon } from './Icons';

interface FileUploadProps {
  onFilesSelected: (files: FileData[]) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE_MB = 200;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const FileUpload: React.FC<FileUploadProps> = ({ onFilesSelected, disabled }) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const processFiles = (fileList: FileList | File[]) => {
    setError(null);

    const filesArray = Array.from(fileList);
    const validFiles: FileData[] = [];
    let hasError = false;

    for (const file of filesArray) {
      if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
        setError(`Skipped "${file.name}": Invalid audio/video format.`);
        hasError = true;
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`Skipped "${file.name}": File too large (> ${MAX_FILE_SIZE_MB}MB).`);
        hasError = true;
        continue;
      }

      validFiles.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        mimeType: file.type || 'audio/mp3',
      });
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
      if (!hasError) setError(null);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [onFilesSelected]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="mb-10 w-full">
      <div
        className={`relative group w-full rounded-lg border border-dashed transition-colors duration-200
        ${dragActive
          ? 'border-foreground bg-surface-hover'
          : 'border-border-strong bg-surface hover:border-neutral-400 hover:bg-surface-hover'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          onChange={handleChange}
          accept="audio/*,video/*"
          multiple
          disabled={disabled}
        />

        <div className="pointer-events-none flex flex-col items-center justify-center px-6 py-14 text-center">
          <div
            className={`mb-3 flex h-9 w-9 items-center justify-center rounded-md border transition-colors ${
              dragActive
                ? 'border-foreground bg-foreground text-accent-fg'
                : 'border-border bg-background text-muted group-hover:text-foreground'
            }`}
          >
            <UploadIcon className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-medium text-foreground">
            {dragActive ? 'Drop files here' : 'Upload audio or video'}
          </h3>
          <p className="mt-1.5 max-w-xs text-sm text-muted">
            Drag and drop MP3, WAV, or MP4 files (up to 200MB).
          </p>
        </div>
      </div>

      {error && (
        <div className="animate-fade-in mt-3 flex items-center rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <CloseIcon className="mr-2 h-3.5 w-3.5 flex-shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
};

export default FileUpload;

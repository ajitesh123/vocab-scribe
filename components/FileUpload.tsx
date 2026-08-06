'use client';

import React, { useCallback, useState } from 'react';
import { FileData } from '../types';
import { UploadIcon, CloseIcon } from './Icons';

interface FileUploadProps {
  onFilesSelected: (files: FileData[]) => void;
  disabled?: boolean;
}

const LARGE_FILE_THRESHOLD = 20 * 1024 * 1024; // 20MB
const MAX_FILE_SIZE_MB = 200;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const FileUpload: React.FC<FileUploadProps> = ({ onFilesSelected, disabled }) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const processFiles = async (fileList: FileList | File[]) => {
    setError(null);
    setIsReading(true);

    const filesArray = Array.from(fileList);
    const validFiles: FileData[] = [];
    let hasError = false;

    const readFile = (file: File): Promise<FileData> => {
      return new Promise((resolve, reject) => {
        // Skip base64 conversion for large files (> 20MB)
        if (file.size > LARGE_FILE_THRESHOLD) {
          resolve({
            id: crypto.randomUUID(),
            file,
            previewUrl: URL.createObjectURL(file),
            base64: undefined,
            mimeType: file.type || 'audio/mp3',
          });
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve({
            id: crypto.randomUUID(),
            file,
            previewUrl: URL.createObjectURL(file),
            base64,
            mimeType: file.type || 'audio/mp3',
          });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    };

    try {
      const promises = filesArray.map(file => {
        if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
          setError(`Skipped "${file.name}": Invalid audio/video format.`);
          hasError = true;
          return null;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          setError(`Skipped "${file.name}": File too large (> ${MAX_FILE_SIZE_MB}MB).`);
          hasError = true;
          return null;
        }
        return readFile(file);
      });

      const results = await Promise.all(promises);

      results.forEach(res => {
        if (res) validFiles.push(res);
      });

      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
        if (!hasError) setError(null);
      }
    } catch (err) {
      console.error('Error reading files', err);
      setError('Failed to process some files.');
    } finally {
      setIsReading(false);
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
    <div className="w-full max-w-2xl mx-auto mb-8">
      <div 
        className={`relative group w-full h-52 rounded-2xl border-2 border-dashed transition-all duration-300 ease-out
        ${dragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-600 bg-slate-800/50 hover:border-slate-500 hover:bg-slate-800'}
        ${(disabled || isReading) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer disabled:cursor-not-allowed"
          onChange={handleChange}
          accept="audio/*,video/*"
          multiple
          disabled={disabled || isReading}
        />
        
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
          <div className={`p-3 rounded-full mb-3 transition-colors ${dragActive ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400 group-hover:text-white group-hover:bg-slate-600'}`}>
             <UploadIcon className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-200 mb-1">
            {isReading ? 'Processing files...' : (dragActive ? 'Drop files here' : 'Upload Audio or Video')}
          </h3>
          <p className="text-slate-400 text-sm max-w-xs">
            Drag & drop multiple MP3, WAV, or MP4 files (up to 200MB).
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center animate-fade-in">
          <CloseIcon className="w-4 h-4 mr-2 flex-shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
};

export default FileUpload;

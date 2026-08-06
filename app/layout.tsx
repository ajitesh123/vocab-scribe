import type { Metadata } from 'next';
import { ApiKeyProvider } from '@/components/ApiKeyProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vocal Scribe - AI Audio Transcription',
  description: 'Upload multiple audio or video files and transcribe them in parallel using Gemini AI. Fast, accurate, streaming transcription.',
  keywords: ['transcription', 'audio', 'video', 'AI', 'Gemini', 'speech-to-text'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <ApiKeyProvider>
          {children}
        </ApiKeyProvider>
      </body>
    </html>
  );
}

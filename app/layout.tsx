import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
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
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className={`${GeistSans.className} antialiased bg-background text-foreground`}>
        <ApiKeyProvider>
          {children}
        </ApiKeyProvider>
      </body>
    </html>
  );
}

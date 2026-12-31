import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Why Vocal Scribe',
  description:
    'A free transcription tool. Bring your own Gemini keys, keep your files in your own Google project, and transcribe many files in parallel.',
};

const why = [
  'Bring your own Gemini keys. No account, no sign-up.',
  'Your files go from your browser straight to Gemini under your key, so they stay in your Google project.',
  'Add several keys and files are transcribed in parallel across them.',
  'Free. You only pay whatever Google bills your own key.',
  'Large files are fine: up to 200MB each, audio or video.',
  'Drop many files at once and watch each transcript stream in.',
];

const keys = [
  'Keys are kept in your browser (sessionStorage) and cleared when you close the tab.',
  'A key is sent with each request and never saved on our server.',
  'Transcripts are shown on the page and stored nowhere else.',
];

export default function WhyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 font-mono text-sm text-foreground sm:px-6 sm:py-16">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        &larr; Vocal Scribe
      </Link>

      <h1 className="mt-8 text-base font-semibold">Why Vocal Scribe</h1>
      <p className="mt-2 leading-relaxed text-muted">
        A free tool to transcribe audio and video with your own Gemini keys.
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
        {why.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>

      <h2 className="mt-10 text-base font-semibold">Where your keys go</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
        {keys.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </main>
  );
}

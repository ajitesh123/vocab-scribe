# Vocal Scribe

Open-source **parallel audio/video transcription** powered by Gemini Flash.

Educators and others often need to transcribe long class recordings, lectures, or interviews and then analyze them. Doing that one file at a time is slow. Vocal Scribe queues many files and runs them in parallel, distributing work across multiple Gemini API keys in round-robin so you can finish a batch efficiently.

**Gemini Flash** is the workhorse here — fast, capable, and well suited to high-volume transcription without overkill cost.

## Features

- Upload multiple audio or video files and transcribe them concurrently
- Round-robin across multiple Gemini API keys (concurrency scales with key count)
- Streaming transcripts as they arrive
- Keys stay in the browser (`sessionStorage`) and are sent per request — not stored on the server
- Speaker-aware verbatim transcripts (Speaker 1, Speaker 2, …)

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), add one or more [Gemini API keys](https://aistudio.google.com/apikey), then drop in your media files.

```bash
npm test    # vitest
npm run build
```

## How it works

1. You paste one or more Gemini API keys (comma- or newline-separated).
2. Files upload directly to the Gemini Files API (avoids proxy payload limits).
3. The Next.js `/api/transcribe` route streams transcription via `gemini-3.8-flash`.
4. A task queue fans out jobs; keys rotate round-robin so parallel runs share rate limits.

## Stack

- Next.js 15 + React 19 + TypeScript
- `@google/genai` + Gemini 3.8 Flash
- Tailwind CSS 4
- Vitest

## Contributing

Contributions are welcome — bug fixes, UX polish, better prompts, tests, or docs. Open an issue or PR and we can iterate from there.

## License

See the repository for license details. If none is present yet, please open an issue before redistributing.

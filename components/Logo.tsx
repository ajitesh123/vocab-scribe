import { FileAudio } from 'lucide-react';

/** Vocal Scribe mark: white file-audio glyph on black. Keep in sync with app/icon.svg. */
export function Logo() {
  return (
    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-black">
      <FileAudio className="h-4 w-4 text-white" strokeWidth={1.75} />
    </div>
  );
}

"use client";

import { FileAudio } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui";
import type { VoiceProvider, VoiceProviderProps } from "./types";

function AudioFileControl({ disabled, onAudio }: VoiceProviderProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => input.current?.click()} disabled={disabled}>
        <FileAudio aria-hidden className="size-4" />
        Add audio file
      </Button>
      <input
        ref={input}
        type="file"
        accept="audio/*"
        className="hidden"
        aria-label="Audio file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // so picking the same file again still works
          if (file) void onAudio(file);
        }}
      />
    </>
  );
}

export const audioFile: VoiceProvider = { id: "audio-file", label: "Audio file", Control: AudioFileControl };

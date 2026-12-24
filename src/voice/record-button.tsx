"use client";

import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui";
import { useRecorder } from "./use-recorder";

export function RecordButton({
  label,
  disabled,
  onAudio,
  onError,
}: {
  label: string;
  disabled: boolean;
  onAudio: (audio: Blob) => void;
  onError: (message: string) => void;
}) {
  const { status, seconds, start, stop } = useRecorder(onAudio, onError);
  if (status === "recording") {
    return (
      <Button variant="record" onClick={stop}>
        <Square aria-hidden className="size-4 fill-current" />
        Stop recording
        <span className="tabular-nums" aria-hidden>
          {seconds}s
        </span>
      </Button>
    );
  }
  return (
    <Button variant="record" onClick={start} disabled={disabled || status === "starting"}>
      <Mic aria-hidden className="size-4" />
      {label}
    </Button>
  );
}

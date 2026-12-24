"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { VoiceProvider, VoiceProviderProps } from "./types";

function describeMicError(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "The browser blocked the microphone. Allow it from the icon next to the address bar, then try again.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "No microphone found. Plug one in, or add an audio file instead.";
  }
  return "The microphone couldn't start. Close other apps that use it, then try again.";
}

function MicrophoneControl({ disabled, onAudio, onError }: VoiceProviderProps) {
  const [status, setStatus] = useState<"idle" | "starting" | "recording">("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      // Leaving the scene mid-recording throws the take away and frees the mic.
      mounted.current = false;
      const active = recorder.current;
      if (active && active.state !== "inactive") {
        active.onstop = null;
        active.stop();
        active.stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (status !== "recording") return;
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 200);
    return () => clearInterval(timer);
  }, [status]);

  async function start() {
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true },
      });
      const stopTracks = () => stream.getTracks().forEach((track) => track.stop());
      if (!mounted.current) return stopTracks();
      const active = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      active.ondataavailable = (event) => chunks.push(event.data);
      active.onstop = () => {
        stopTracks();
        setStatus("idle");
        void onAudio(new Blob(chunks, { type: active.mimeType }));
      };
      recorder.current = active;
      active.start();
      setSeconds(0);
      setStatus("recording");
    } catch (error) {
      setStatus("idle");
      onError(describeMicError(error));
    }
  }

  if (status === "recording") {
    return (
      <Button variant="record" onClick={() => recorder.current?.stop()}>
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
      Record voice
    </Button>
  );
}

export const microphone: VoiceProvider = { id: "microphone", label: "Microphone", Control: MicrophoneControl };

import { spawn, type ChildProcess } from "node:child_process";
import { access, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { VOICE_LANGUAGES, type SpeechJob, type VoiceLanguage } from "@/core/cloned-voice";
import { storage } from "./storage";

/** The engine holds a few GB of memory, so it stops when it isn't used. */
const IDLE_MS = 10 * 60_000;
/** Finished speech is fetched right away. This only catches a closed browser. */
const KEEP_JOBS = 20;

const script = path.join(/* turbopackIgnore: true */ process.cwd(), "voice-engine", "engine.py");

export interface EngineCommand {
  command: string;
  args: string[];
  /** The last file the setup adds. Without it, the setup never finished. */
  lastFile?: string;
}

const inVoiceDir = (...parts: string[]) => path.join(/* turbopackIgnore: true */ storage.voiceDir(), ...parts);

/** Each language has its own Python, because the two models need different libraries. */
function installedEngine(language: VoiceLanguage): EngineCommand {
  const python = process.platform === "win32" ? ["Scripts", "python.exe"] : ["bin", "python"];
  const args = ["-u", script];
  if (language === "en") return { command: inVoiceDir("engine", ...python), args };
  return {
    command: inVoiceDir("egyptian", ...python),
    args,
    lastFile: inVoiceDir("egyptian", "model", "audio_tokenizer", "model.safetensors"),
  };
}

type Message =
  | { id: string; type: "progress"; done: number; total: number }
  | { id: string; type: "done" }
  | { id: string; type: "error"; message: string };

interface Speech {
  job: SpeechJob;
  language: VoiceLanguage;
  output: string;
  audio: Buffer<ArrayBuffer> | null;
}

/** Runs the Python voice engine in the background and hands it one line per text. */
export class VoiceEngine {
  private processes = new Map<VoiceLanguage, ChildProcess>();
  private speeches = new Map<string, Speech>();
  private idle: NodeJS.Timeout | undefined;

  constructor(private readonly engine: (language: VoiceLanguage) => EngineCommand = installedEngine) {}

  isInstalled(language: VoiceLanguage): Promise<boolean> {
    const { command, lastFile = command } = this.engine(language);
    return Promise.all([access(command), access(lastFile)]).then(
      () => true,
      () => false,
    );
  }

  speak(text: string, language: VoiceLanguage): SpeechJob {
    const id = crypto.randomUUID();
    const job: SpeechJob = { id, status: "working", startedAt: Date.now(), done: 0, total: 0, error: null };
    const output = path.join(storage.voiceDir(), `speech-${id}.wav`);
    this.speeches.set(id, { job, language, output, audio: null });
    this.forgetOld();
    const line = JSON.stringify({
      id,
      text,
      language,
      sample: storage.voiceSamplePath(language),
      sampleText: VOICE_LANGUAGES[language].passage,
      output,
    });
    this.start(language).stdin?.write(`${line}\n`);
    this.watchIdle();
    return job;
  }

  get(id: string): SpeechJob | null {
    return this.speeches.get(id)?.job ?? null;
  }

  audio(id: string): Buffer<ArrayBuffer> | null {
    return this.speeches.get(id)?.audio ?? null;
  }

  /** The model can't be interrupted, so cancelling restarts the engine for the others. */
  cancel(id: string): SpeechJob | null {
    const speech = this.speeches.get(id);
    if (speech?.job.status === "working") {
      speech.job.status = "cancelled";
      this.stop("The voice was stopped because another scene's was cancelled. Try again.", speech.language);
    }
    return speech?.job ?? null;
  }

  /** Stops one language's engine, or both. */
  stop(reason = "The voice engine stopped.", only?: VoiceLanguage): void {
    for (const [language, running] of this.processes) {
      if (only && language !== only) continue;
      this.processes.delete(language);
      running.kill();
      this.failWaiting(reason, language);
    }
  }

  private isBusy(language: VoiceLanguage): boolean {
    return [...this.speeches.values()].some(
      (speech) => speech.language === language && speech.job.status === "working",
    );
  }

  private start(language: VoiceLanguage): ChildProcess {
    const running = this.processes.get(language);
    if (running) return running;
    // Two models at once can fill the memory, so the other one leaves if it has nothing to do.
    const other = language === "en" ? "ar" : "en";
    if (!this.isBusy(other)) this.stop(undefined, other);
    const { command, args } = this.engine(language);
    const child = spawn(command, args, {
      stdio: ["pipe", "pipe", "inherit"],
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: "1" },
    });
    this.processes.set(language, child);
    createInterface({ input: child.stdout! }).on("line", (line) => {
      void this.receive(JSON.parse(line) as Message);
    });
    const ended = () => {
      if (this.processes.get(language) !== child) return; // stopped on purpose, or already replaced
      this.processes.delete(language);
      this.failWaiting("The voice engine stopped. The terminal has the details.", language);
    };
    child.on("error", (error) => {
      console.error("The voice engine couldn't start", error);
      ended();
    });
    child.stdin!.on("error", ended); // writing to an engine that just died
    child.on("exit", ended);
    return child;
  }

  private async receive(message: Message): Promise<void> {
    const speech = this.speeches.get(message.id);
    if (speech?.job.status !== "working") return;
    const { job, output } = speech;
    this.watchIdle();
    if (message.type === "progress") {
      job.done = message.done;
      job.total = message.total;
    } else if (message.type === "error") {
      job.status = "failed";
      job.error = message.message;
    } else {
      try {
        speech.audio = await readFile(output);
        job.status = "done";
      } catch (error) {
        console.error(error);
        job.status = "failed";
        job.error = "The finished voice couldn't be read.";
      }
      await rm(output, { force: true });
    }
  }

  private failWaiting(reason: string, only: VoiceLanguage): void {
    for (const { job, language, output } of this.speeches.values()) {
      if (language !== only) continue;
      if (job.status === "working") {
        job.status = "failed";
        job.error = reason;
      }
      void rm(output, { force: true });
    }
  }

  private forgetOld(): void {
    for (const [id, { job }] of this.speeches) {
      if (this.speeches.size <= KEEP_JOBS) return;
      if (job.status !== "working") this.speeches.delete(id);
    }
  }

  private watchIdle(): void {
    clearTimeout(this.idle);
    this.idle = setTimeout(() => {
      if (this.isBusy("en") || this.isBusy("ar")) this.watchIdle();
      else this.stop();
    }, IDLE_MS);
    this.idle.unref();
  }
}

// Kept on globalThis for the same reason as the render queue.
const holder = globalThis as typeof globalThis & { explainerVoiceEngine?: VoiceEngine };
export const voiceEngine = (holder.explainerVoiceEngine ??= new VoiceEngine());

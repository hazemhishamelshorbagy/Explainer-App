"""Speaks text in a cloned voice. The app starts this and talks to it in JSON lines.

In:   {"id": "1", "text": "Hello.", "language": "en", "sample": "me.wav", "output": "speech.wav"}
Out:  {"id": "1", "type": "progress", "done": 0, "total": 2}
      {"id": "1", "type": "done"}   or   {"id": "1", "type": "error", "message": "..."}

It stops when its input closes, so it never outlives the app.
Run `python engine.py --download` to fetch the models ahead of time.
"""

import json
import os
import re
import sys
import tempfile
import wave
from functools import partial

EGYPTIAN_MODEL = "NAMAA-Space/NAMAA-Egyptian-TTS"
EGYPTIAN_VERSION = "bee585b6bc3a3180e257f57d5fd84fa14c31db83"
PAUSE_SECONDS = 0.25
# The model loses its way in long passages, so they are spoken in parts.
MAX_PART_CHARACTERS = 220


def split_text(text, limit=MAX_PART_CHARACTERS):
    """Cuts text into parts at sentence ends, or between words when a sentence is too long."""
    parts = []
    for sentence in re.split(r"(?<=[.!?؟…])\s+|\n+", text.strip()):
        words = sentence.split()
        if not words:
            continue
        part = words[0]
        for word in words[1:]:
            if len(part) + 1 + len(word) > limit:
                parts.append(part)
                part = word
            else:
                part += " " + word
        # Very short sentences sound better together with the one before.
        if parts and len(part) < 40 and len(parts[-1]) + 1 + len(part) <= limit:
            parts[-1] += " " + part
        else:
            parts.append(part)
    return parts


def pick_device():
    """The graphics card if it really works. Some cards are newer than this PyTorch."""
    import torch

    if torch.cuda.is_available():
        try:
            torch.ones(8, 8, device="cuda").matmul(torch.ones(8, 8, device="cuda")).sum().item()
            return "cuda"
        except Exception as error:
            print(f"The graphics card can't be used, so the processor is: {error}", file=sys.stderr)
    return "cpu"


def load_model(language, device):
    if language == "ar":
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        from huggingface_hub import hf_hub_download, snapshot_download

        # The original speaks Arabic with a formal or Levantine accent, so the part that
        # decides the pronunciation comes from a version trained on Egyptian speech.
        shared = snapshot_download(
            "ResembleAI/chatterbox",
            allow_patterns=["ve.pt", "s3gen.pt", "grapheme_mtl_merged_expanded_v1.json", "conds.pt", "Cangjie5_TC.json"],
        )
        egyptian = hf_hub_download(EGYPTIAN_MODEL, "t3_mtl23ls_v2.safetensors", revision=EGYPTIAN_VERSION)
        model = ChatterboxMultilingualTTS.from_local(shared, device, t3_model=egyptian)
        if device == "cpu":
            # 6 passes instead of 10 sound nearly the same and save about a fifth of the time.
            model.s3gen.inference = partial(model.s3gen.inference, n_cfm_timesteps=6)
        return model
    from chatterbox.tts_turbo import ChatterboxTurboTTS

    # Nano is the small version, made to run without a graphics card.
    return ChatterboxTurboTTS.from_pretrained(device=device, nano=device == "cpu")


def write_wav(target, samples, rate):
    import numpy as np

    with wave.open(target, "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(rate)
        file.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())


class Engine:
    def __init__(self):
        self.device = pick_device()
        self.language = None
        self.model = None

    def use_sample(self, path):
        import librosa

        # The model listens to the first seconds only, so silence there is wasted.
        samples, rate = librosa.load(path, sr=None, mono=True)
        samples, _ = librosa.effects.trim(samples, top_db=35)
        handle, trimmed = tempfile.mkstemp(suffix=".wav")
        os.close(handle)
        try:
            write_wav(trimmed, samples, rate)
            self.model.prepare_conditionals(trimmed)
        finally:
            os.remove(trimmed)

    def speak(self, text, language, sample, output, on_progress):
        import numpy as np

        parts = split_text(text)
        if not parts:
            raise ValueError("There is nothing to say.")
        on_progress(0, len(parts))
        if self.language != language:
            self.model = None  # frees the memory before the next one loads
            self.model = load_model(language, self.device)
            self.language = language
        self.use_sample(sample)
        options = {"language_id": language} if language == "ar" else {}
        rate = self.model.sr
        audio = []
        for index, part in enumerate(parts):
            if index:
                audio.append(np.zeros(int(rate * PAUSE_SECONDS), dtype=np.float32))
            audio.append(self.model.generate(part, **options).squeeze(0).cpu().numpy())
            on_progress(index + 1, len(parts))
        write_wav(output, np.concatenate(audio), rate)


def main():
    # Libraries print to stdout, which would mix with the messages. Send those to stderr.
    channel = os.fdopen(os.dup(sys.stdout.fileno()), "w", encoding="utf-8", buffering=1)
    os.dup2(sys.stderr.fileno(), sys.stdout.fileno())

    if "--download" in sys.argv:
        device = pick_device()
        print("Your voice will run on the " + ("graphics card." if device == "cuda" else "processor."), file=sys.stderr)
        for language in ("en", "ar"):
            load_model(language, device)
        return

    engine = None
    for line in sys.stdin.buffer:
        request = json.loads(line)
        send = lambda **message: print(json.dumps({"id": request["id"], **message}), file=channel, flush=True)
        try:
            engine = engine or Engine()
            engine.speak(
                request["text"],
                request["language"],
                request["sample"],
                request["output"],
                lambda done, total: send(type="progress", done=done, total=total),
            )
            send(type="done")
        except Exception as error:
            import traceback

            traceback.print_exc()
            send(type="error", message=str(error).split("\n")[0] or type(error).__name__)


if __name__ == "__main__":
    main()

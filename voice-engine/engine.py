"""Speaks text in a cloned voice. The app starts this and talks to it in JSON lines.

In:   {"id": "1", "text": "Hello.", "language": "en", "sample": "me.wav",
       "sampleText": "What I say in me.wav.", "output": "speech.wav"}
Out:  {"id": "1", "type": "progress", "done": 0, "total": 2}
      {"id": "1", "type": "done"}   or   {"id": "1", "type": "error", "message": "..."}

It stops when its input closes, so it never outlives the app.
Each language has its own Python, because the two models need different libraries.
Run `python engine.py --download en` (or ar) to fetch a model ahead of time.
"""

import json
import os
import re
import sys
import tempfile
import wave

# Where the Egyptian model comes from, at fixed versions.
VOICETUT = {"repo_id": "mohammedaly22/VoiceTut-TTS", "revision": "b36bdf4416864d84f47ca77ce3decf34f6ab16cc"}
OMNIVOICE = {"repo_id": "k2-fsa/OmniVoice", "revision": "3fc979d1cd72492cd679c5ac2611e0d7ac047ba1"}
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


def write_wav(target, samples, rate):
    import numpy as np

    with wave.open(target, "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(rate)
        file.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())


def remove_noise(samples, rate):
    """Lowers steady background noise, such as a fan, hiss or hum, and leaves the words."""
    import numpy as np
    from scipy.ndimage import uniform_filter
    from scipy.signal import butter, istft, sosfiltfilt, stft

    samples = np.asarray(samples, dtype=np.float32)
    if len(samples) < rate // 2:
        return samples
    samples = sosfiltfilt(butter(4, 70, "highpass", fs=rate, output="sos"), samples)
    size = 1024  # samples looked at together
    _, _, waves = stft(samples, rate, nperseg=size, noverlap=size * 3 // 4)
    power = np.abs(waves) ** 2
    loud = power.mean(axis=0)
    # Pauses that are pure silence say nothing about the noise under the words.
    real = np.flatnonzero(loud > loud.max() * 1e-7)
    quiet = real[np.argsort(loud[real])[: max(4, len(real) // 10)]]
    noise = power[:, quiet].mean(axis=1, keepdims=True)
    # How much of each tone to keep: all of it where the voice is, very little where only noise is.
    keep = np.clip(1 - 3 * noise / np.maximum(uniform_filter(power, (3, 5)), 1e-12), 0, 1) ** 0.5
    keep = np.maximum(uniform_filter(keep, (3, 3)), 0.06)
    _, out = istft(waves * keep, rate, nperseg=size, noverlap=size * 3 // 4)
    return out[: len(samples)].astype(np.float32)


class English:
    """Chatterbox. Nano is its small version, made to run without a graphics card."""

    def __init__(self, device):
        from chatterbox.tts_turbo import ChatterboxTurboTTS

        self.model = ChatterboxTurboTTS.from_pretrained(device=device, nano=device == "cpu")
        self.rate = self.model.sr

    def use_sample(self, path, _text):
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

    def say(self, text):
        return self.model.generate(text).squeeze(0).cpu().numpy()


def make_lighter(model):
    """Makes the Egyptian model about 2.5 times faster on a processor."""
    from types import SimpleNamespace

    import torch
    from torch.ao.quantization import per_channel_dynamic_qconfig, quantize_dynamic

    # 8-bit numbers are quicker to multiply. The down_proj layers stay in full precision:
    # with them in 8 bits the words turn into nonsense.
    if "x86" in torch.backends.quantized.supported_engines:
        layers = [
            name
            for name, layer in model.llm.named_modules()
            if isinstance(layer, torch.nn.Linear) and not name.endswith("down_proj")
        ]
        quantize_dynamic(model.llm, {name: per_channel_dynamic_qconfig for name in layers}, inplace=True)

    # Each step runs the text with the voice sample, and a much shorter input without them.
    # The library pads the short one to the same length. Running it alone gives the same answer sooner.
    together = model.forward

    def one_by_one(input_ids, audio_mask, attention_mask=None, **rest):
        if attention_mask is None or len(input_ids) != 2:
            return together(input_ids=input_ids, audio_mask=audio_mask, attention_mask=attention_mask, **rest)
        answers = []
        for row in range(2):
            length = int(attention_mask[row, 0, 0].sum())
            answers.append(
                together(
                    input_ids=input_ids[row : row + 1, :, :length],
                    audio_mask=audio_mask[row : row + 1, :length],
                    attention_mask=attention_mask[row : row + 1, :, :length, :length],
                    **rest,
                ).logits
            )
        logits = answers[0].new_zeros((2, *max(answers, key=lambda answer: answer.shape[2]).shape[1:]))
        for row, answer in enumerate(answers):
            logits[row, :, : answer.shape[2]] = answer[0]
        return SimpleNamespace(logits=logits)

    model.forward = one_by_one


class Egyptian:
    """VoiceTut, an OmniVoice model trained on Egyptian speech."""

    folder = os.path.join(sys.prefix, "model")

    @classmethod
    def download(cls):
        from huggingface_hub import snapshot_download

        # VoiceTut ships without the part that turns codes into sound. The app looks
        # for that part to know the setup finished, so it comes last.
        snapshot_download(**VOICETUT, local_dir=cls.folder, allow_patterns=["*.json", "*.jinja", "model.safetensors"])
        snapshot_download(**OMNIVOICE, local_dir=cls.folder, allow_patterns=["audio_tokenizer/*"])

    def __init__(self, device):
        import torch
        from omnivoice import OmniVoice

        on_card = device == "cuda"
        self.model = OmniVoice.from_pretrained(
            self.folder, device_map=device, dtype=torch.float16 if on_card else torch.float32
        )
        self.rate = self.model.sampling_rate
        # Half the steps were as accurate in our tests, and take half the time.
        self.steps = 32 if on_card else 16
        if not on_card:
            make_lighter(self.model)
        self.sample = None
        self.sample_key = None

    def use_sample(self, path, text):
        # Listening to the sample takes seconds, so do it again only after a new recording.
        file = os.stat(path)
        key = (path, file.st_mtime_ns, file.st_size, text)
        if key == self.sample_key:
            return
        import librosa
        import torch

        # The model copies everything it hears in the sample, the noise of the room too.
        samples, rate = librosa.load(path, sr=None, mono=True)
        samples = torch.from_numpy(remove_noise(samples, rate))
        self.sample = self.model.create_voice_clone_prompt(ref_audio=(samples, rate), ref_text=text)
        self.sample_key = key

    def say(self, text):
        speech = self.model.generate(
            text=text, language="arz", voice_clone_prompt=self.sample, num_step=self.steps
        )[0]
        return remove_noise(speech, self.rate)


VOICES = {"en": English, "ar": Egyptian}


class Engine:
    def __init__(self):
        self.device = pick_device()
        print("The voice runs on the " + ("graphics card." if self.device == "cuda" else "processor."), file=sys.stderr)
        self.language = None
        self.voice = None

    def speak(self, text, language, sample, sample_text, output, on_progress):
        import numpy as np

        parts = split_text(text)
        if not parts:
            raise ValueError("There is nothing to say.")
        on_progress(0, len(parts))
        if self.language != language:
            self.voice = VOICES[language](self.device)
            self.language = language
        self.voice.use_sample(sample, sample_text)
        rate = self.voice.rate
        audio = []
        for index, part in enumerate(parts):
            if index:
                audio.append(np.zeros(int(rate * PAUSE_SECONDS), dtype=np.float32))
            audio.append(self.voice.say(part))
            on_progress(index + 1, len(parts))
        write_wav(output, np.concatenate(audio), rate)


def main():
    # Libraries print to stdout, which would mix with the messages. Send those to stderr.
    channel = os.fdopen(os.dup(sys.stdout.fileno()), "w", encoding="utf-8", buffering=1)
    os.dup2(sys.stderr.fileno(), sys.stdout.fileno())

    if "--download" in sys.argv:
        device = pick_device()
        print("Your voice will run on the " + ("graphics card." if device == "cuda" else "processor."), file=sys.stderr)
        if sys.argv[-1] == "ar":
            Egyptian.download()
        # Loading it once shows that it works. The English model also downloads itself this way.
        VOICES[sys.argv[-1]](device)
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
                request["sampleText"],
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

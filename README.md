# Explainer Studio

Make narrated, animated technical explainer videos for LinkedIn, Facebook and Instagram, on your own computer. Write a script, pick a look for each scene, record your voice, preview, and render an MP4. No accounts, no paid services, no AI required. If you want, a free local model can read scripts in your own cloned voice.

## Run it

You need [Node.js 22 or newer](https://nodejs.org).

```bash
npm install      # first time only
npm run dev      # then open http://localhost:3000
```

`npm run studio` builds an optimized version and starts it. The editor feels faster that way.

The first render downloads a small browser that draws the frames, so it needs internet once. After that everything works offline.

## Make a video

1. **New video.** Start from a template or an empty video.
2. **Write the script.** Split it into scenes. For each one, write what you'll say. The caption follows the script until you change it.
3. **Pick a look.** Choose a look for each scene. Click any text on the video and type, drag anything to move it, and pull a corner to resize it. 3D objects work the same way. Add text, images, shapes, icons and sound effects, and drag their bars on the timeline to decide when they show.
4. **Record your voice.** Record each scene separately, add an audio file, or use your [cloned voice](#your-cloned-voice). The scene lasts exactly as long as your voice.
5. **Set the mood.** Pick a color theme, transitions between scenes, and background music that gets quieter while you talk.
6. **Preview and fix.** Switch between sizes, play from any scene, drag scenes to reorder them, and re-record only the scene that needs it.
7. **Render and upload.** Choose one or more sizes, then download the MP4s.

## Your cloned voice

Optional. [Chatterbox](https://github.com/resemble-ai/chatterbox), a free open-source model, reads each scene's text in your voice, in English or Arabic. It runs on your computer, and your recordings are not uploaded.

1. Install [uv](https://docs.astral.sh/uv/). On Windows: `winget install --id=astral-sh.uv -e`, then open a new terminal.
2. Run `npm run voice:setup` once. The voice models alone are about 6 GB. If it stops, run it again.
3. In a scene, press **My cloned voice** and read the short text to record a sample, once per language. Record only your own voice.
4. From then on, **My cloned voice** speaks the scene. Press it again for another take.

It works without a graphics card, slowly: on a 4-core machine, 10 seconds of speech took about 30 seconds in English and 60 in Arabic. Arabic needed about 8 GB of memory. An NVIDIA card is used when there is one. The model marks its audio with an inaudible watermark that says it was generated.

## Looks

| Look | What it does |
| --- | --- |
| 3D city | The camera follows a request through one 3D city: phone, gateway, server, database, bank |
| Request flow | A message travels between boxes and comes back with an answer |
| Code typing | Code appears as if typed, then one line lights up |
| Right vs wrong | The mistake first, then the better way |
| Big title | One bold sentence |
| Blank canvas | Just a background for your own text and images |

In the 3D city, start each scene where the last one ended and the cuts look like one continuous camera move.

## Sizes

| Size | Pixels | For |
| --- | --- | --- |
| Portrait 4:5 | 1080 × 1350 | LinkedIn, Facebook and Instagram feed |
| Reel 9:16 | 1080 × 1920 | Reels, with space left for the app's own buttons |
| Square 1:1 | 1080 × 1080 | LinkedIn, Facebook and Instagram feed |
| Landscape 16:9 | 1920 × 1080 | LinkedIn feed |

## Add your own look

Create one file in `src/scenes`. It appears in the editor by itself, with a form for its fields.

```tsx
import { defineScene } from "@/scene-kit/define-scene";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { Stage, useEnter, useStage } from "@/scene-kit/stage";

function Quote({ text }: { text: string }) {
  const { unit } = useStage(); // keeps sizes consistent across formats
  const enter = useEnter(); // animates from 0 to 1
  return (
    <Stage>
      {/* `item` is the field name. It makes the text clickable on the video. */}
      <EditableText item="text" style={{ fontSize: 80 * unit, opacity: enter }}>
        {text}
      </EditableText>
    </Stage>
  );
}

export default defineScene({
  id: "quote",
  name: "Quote",
  description: "One sentence that fades in.",
  dimension: "2D",
  fields: { text: field.text({ label: "Quote", default: "Simple is hard." }) },
  Component: Quote,
});
```

## Your files

Projects, recordings, images, sounds and rendered videos live in `data/`. Git ignores that folder, so back it up yourself.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start while developing |
| `npm run studio` | Build and start the optimized version |
| `npm test` | Run the tests |
| `npm run typecheck` | Check the types |
| `npm run lint` | Check the code style |

Set `REMOTION_BROWSER_EXECUTABLE` to use a Chrome Headless Shell you already have instead of the downloaded one.

## More

- [Guide](docs/GUIDE.md): make a full video on your own and add assets, in Egyptian Arabic
- [Architecture](docs/ARCHITECTURE.md): how the parts fit together and where to extend them
- [Learning notes](docs/LEARNING.md): the ideas behind each part, in Egyptian Arabic

Video rendering uses [Remotion](https://www.remotion.dev/docs/license), which is free for individuals and companies of up to three people. Check its license before selling anything built on this.

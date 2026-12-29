# Explainer Studio

Make narrated, animated technical explainer videos for YouTube, LinkedIn, Facebook and Instagram, on your own computer. Write a script, pick a look for each scene, record your voice, preview, and render an MP4.

No online account, no paid services, and no AI needed to make a full video. A password keeps other people out.

**[See the case study](https://explainer-studio-case-study.vercel.app)**, with a demo video.

![The editor: scenes on the left, the video with its timeline in the middle, and the scene's script and voice on the right](site/img/editor.webp)

## What you can do

- **Edit on the video.** Click text and type. Drag, resize and rotate anything, with guides that help you center it.
- **Style it.** Fonts with Arabic support, colors, text boxes, and animations for coming in and going out.
- **Work in 3D.** Move the camera through a small city, and add, move, recolor or delete its objects.
- **Time it.** Every item has a bar on the timeline. Drag it to decide when the item shows.
- **Add sound.** Your voice, built-in effects, and music that gets quieter while you talk. Six free, public domain tracks are included ([credits](assets/music/CREDITS.md)).
- **Be in it.** A cartoon of you, anywhere on the video, whose mouth moves with your voice. Use your own cartoon picture, or build one in the app.
- **Set the mood.** Five color themes, and transitions between scenes.
- **Export for each platform.** Four sizes from the same project.

## Run it

You need [Node.js 22 or newer](https://nodejs.org) and [Git](https://git-scm.com).

```bash
git clone https://github.com/hazemhishamelshorbagy/Explainer-App.git
cd Explainer-App
npm install
npm run dev
```

Then open http://localhost:3000 and choose a password. From then on the app opens only after signing in.

To get a newer version later, stop the app with Ctrl+C and run:

```bash
git pull
npm install
npm run dev
```

If you use the [cloned voice](#your-cloned-voice), also run `npm run voice:setup` when an update changes it.

`npm run studio` builds an optimized version and starts it. The editor feels faster that way.

The first render downloads a small browser that draws the frames, so it needs internet once. After that everything works offline.

## Make a video

```mermaid
flowchart TD
    start["New video"] --> scenes["Split the idea into scenes"]

    subgraph each["For every scene"]
        script["Write what you'll say"] --> look["Pick a look"]
        look --> edit["Edit on the video:<br/>text, images, 3D objects"]
        edit --> voice{"Whose voice?"}
        voice -->|You record| mic["Record voice"]
        voice -->|You have a file| file["Add audio file"]
        voice -->|"Optional, uses AI"| clone["My cloned voice"]
        mic --> timed["The scene lasts as long as the voice"]
        file --> timed
        clone --> timed
    end

    scenes --> script
    timed --> mood["Theme, transitions, music"]
    mood --> preview["Play the whole video"]
    preview --> good{"Happy with it?"}
    good -->|"No, fix that scene"| script
    good -->|Yes| render["Render one or more sizes"]
    render --> mp4["Download the MP4"]
    mp4 --> post["Post it yourself:<br/>YouTube, LinkedIn, Facebook, Instagram"]
```

1. **New video.** Start from a template or an empty video.
2. **Write the script.** Split it into scenes. For each one, write what you'll say. The caption follows the script until you change it.
3. **Pick a look** for each scene, then change it on the video itself. Add your own text, images, shapes, icons, sound effects and 3D objects.
4. **Record your voice.** Record each scene separately, add an audio file, or use your [cloned voice](#your-cloned-voice). The scene lasts exactly as long as your voice. If you change the words later, the scene is marked and **Update my cloned voice** says the new ones. The render window can update all of them at once.
5. **Set the mood.** Pick a color theme, transitions between scenes, and background music that gets quieter while you talk.
6. **Preview and fix.** Switch between sizes, play from any scene, drag scenes to reorder them, and re-record only the scene that needs it.
7. **Render and upload.** Choose one or more sizes, then download the MP4s.

### Start from a template

| Template                        | What you get                                                                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What happens when you tap Pay   | A complete 45-second 3D video in plain words, with captions and sound effects. Add your voice to its six scenes and render                                  |
| What is a payment gateway       | A one-minute video for complete beginners, mostly 3D: a trusted messenger carries your card number. With music and a "Follow us" ending                     |
| إيه هي بوابة الدفع؟             | The same video in Egyptian Arabic, laid out right to left                                                                                                   |
| Who I am, and أنا مين؟          | An introduction for your page, in English and in Egyptian Arabic, told inside one phone. Choose yourself under **Presenter**, and change the words to yours |
| Why you never get charged twice | Four flat scenes: a big title, a request, the code, and right vs wrong                                                                                      |
| Who I am, for YouTube           | A first video for a channel, about 75 seconds in 16:9: a payment, your job, your journey, and why people should stay                                        |
| YouTube lesson, and درس يوتيوب  | A structure for a longer video in 16:9, in English and in Egyptian Arabic, with chapters and an end screen. Replace the words in [brackets]                 |
| Fill in the blanks              | A ready structure for any topic. Replace the words in [brackets]                                                                                            |
| Empty video                     | One title scene                                                                                                                                             |

A template is copied when you start a video, so updating the app never changes videos you already made.

## Your cloned voice

Optional, and the only part that uses AI. Free models read each scene's text in your voice: [Chatterbox](https://github.com/resemble-ai/chatterbox) in English and [VoiceTut](https://huggingface.co/mohammedaly22/VoiceTut-TTS) in Egyptian Arabic. It runs on your computer, and your recordings are not uploaded.

1. Install [uv](https://docs.astral.sh/uv/). On Windows: `winget install --id=astral-sh.uv -e`, then open a new terminal.
2. Run `npm run voice:setup` once. After an update that changes the voice, run it again: it only adds what is missing. The voice models alone are about 6 GB. If it stops, run it again.
3. In a scene, press **My cloned voice** and read the short text to record a sample, once per language. Pick a quiet room: the Arabic voice cleans steady noise from the sample, but a clean recording is still better. Record only your own voice.
4. From then on, **My cloned voice** speaks the scene. Press it again for another take. In Arabic, numbers and common English terms are spelled out for the voice, while the caption stays as you wrote it.
5. To do the whole video at once, press **Clone all** above the scenes. It speaks them one after another while you keep working.

It works without a graphics card, slowly: on a 4-core machine, 10 seconds of speech took about 30 seconds in English and 40 in Arabic. Loading the model the first time adds about half a minute. Arabic needed about 5 GB of memory. An NVIDIA card is used when there is one: when the voice starts, the terminal says whether it runs on the graphics card or the processor. The English model marks its audio with an inaudible watermark that says it was generated.

**Before using the Arabic voice commercially, check its license.** VoiceTut is published as Apache 2.0, but it is built on [OmniVoice](https://huggingface.co/k2-fsa/OmniVoice), whose model is licensed for non-commercial use only (CC-BY-NC). For paid or promotional videos, record Arabic yourself.

## Keyboard shortcuts

| Keys               | What they do                                     |
| ------------------ | ------------------------------------------------ |
| Ctrl+Z, Ctrl+Y     | Undo, redo                                       |
| Ctrl+D             | Duplicate a text, image, shape or icon you added |
| Delete             | Remove the selected item                         |
| Escape             | Stop editing the item                            |
| Alt while dragging | Move freely, without snapping to the center      |

## Looks

| Look               | What it does                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| 3D city            | The camera follows a request through one 3D city: phone, gateway, server, database, bank                                    |
| Request flow       | A message travels between boxes and comes back with an answer                                                               |
| Code typing        | Code appears as if typed, then one line lights up                                                                           |
| Right vs wrong     | The mistake first, then the better way                                                                                      |
| Big title          | One bold sentence                                                                                                           |
| Follow us          | The last scene. A Follow button gets tapped, with room for the presenter above it. You can add your page's name             |
| Phone app          | A story told inside one big phone. Pick its screen: notifications, a profile, an app being built, posts, a chat or switches |
| YouTube end screen | The last scene. It leaves room for the next video and the Subscribe button that YouTube adds                                |
| Blank canvas       | Just a background for your own text and images                                                                              |

In the 3D city, start each scene where the last one ended and the video looks like one continuous camera move. New scenes come in with **Smooth**: in the city only the words change over, and other scenes move together like one long page.

## Sizes

| Size           | Pixels      | For                                                                 |
| -------------- | ----------- | ------------------------------------------------------------------- |
| Portrait 4:5   | 1080 × 1350 | LinkedIn, Facebook and Instagram feed                               |
| Reel 9:16      | 1080 × 1920 | YouTube Shorts and Reels, with space left for the app's own buttons |
| Square 1:1     | 1080 × 1080 | LinkedIn, Facebook and Instagram feed                               |
| Landscape 16:9 | 1920 × 1080 | YouTube and LinkedIn                                                |

A video remembers the size you choose above it.

## For YouTube

1. **Start** from the **YouTube lesson** template, or choose **Landscape 16:9** above any video. A video can have up to 100 scenes.
2. **Make the voice.** Press **Clone all**, or record scene by scene. To keep a scene longer than its voice, use **Stay on screen after the voice**.
3. **End it.** Give the last scene the look **YouTube end screen**, and at least 5 seconds. YouTube adds the real video and button there when you upload.
4. **Press YouTube** at the top. It checks the size, the end screen and the name. Name your chapters there, copy them into the video's description, and download the subtitles.
5. **Save the thumbnail.** Stop the video at a good moment and press **Save thumbnail**. You get a 1920 × 1080 picture without the caption.
6. **Render.** Long videos take a while: the window shows about how much time is left. Keep the app running and the computer awake.

For a Short, render **Reel 9:16** and stay under 3 minutes.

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

Projects, recordings, images, sounds and rendered videos live in `data/`. Git ignores that folder, so back it up yourself. That includes your voice samples, in `data/voice`: they stay on this computer and never reach GitHub.

## Your password

The app has one password, yours. Without it, every page, video, recording and request is closed. Signing in lasts 30 days in that browser, five wrong passwords lock signing in for a minute, and changing the password signs out every other browser.

**Forgot it?** Stop the app, delete `data/account.json`, start again and choose a new one. Your videos stay.

The password closes the app, not the folder: someone who can use your Windows account can still open the files in `data/`. Lock your computer when you leave it.

## Commands

| Command               | What it does                          |
| --------------------- | ------------------------------------- |
| `npm run dev`         | Start while developing                |
| `npm run studio`      | Build and start the optimized version |
| `npm run voice:setup` | Install the optional cloned voice     |
| `npm test`            | Run the tests                         |
| `npm run typecheck`   | Check the types                       |
| `npm run lint`        | Check the code style                  |

Set `REMOTION_BROWSER_EXECUTABLE` to use a Chrome Headless Shell you already have instead of the downloaded one.

## If something goes wrong

| Problem                              | Fix                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------- |
| `npm run dev` fails after an update  | Run `npm install`, then try again                                                   |
| The page doesn't open                | Check that `npm run dev` is still running in the terminal                           |
| The microphone doesn't work          | Allow it from the icon next to the address bar                                      |
| The first render fails               | Check your internet connection. It downloads a browser once                         |
| Rendering is slow                    | 3D scenes take the longest. Render one size, and use **Play** to check your changes |
| My cloned voice asks to be installed | Run `npm run voice:setup` until it says Done                                        |

## Built with

Next.js, React, TypeScript, Remotion, Three.js, Zustand and Tailwind CSS. The optional cloned voice runs in Python.

## More

- [Guide](docs/GUIDE.md): make a full video on your own and add assets, in Egyptian Arabic
- [Architecture](docs/ARCHITECTURE.md): how the parts fit together and where to extend them
- [Case study](https://explainer-studio-case-study.vercel.app): the story of the project, for people who have never seen it. Its files are in `site`
- [Learning notes](docs/LEARNING.md): the ideas behind each part, in Egyptian Arabic

Video rendering uses [Remotion](https://www.remotion.dev/docs/license), which is free for individuals and companies of up to three people. Check its license before selling anything built on this.

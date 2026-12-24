# Architecture

The goal is a system that is easy to extend. Looks, voices and export sizes are plugins behind small typed interfaces, and disk access sits behind one more, so the app can move to a server later.

```mermaid
flowchart TB
  subgraph Browser
    Editor["Editor (React + Zustand)"]
    Voice["Voice providers"]
    Player["Live preview"]
  end
  subgraph Shared["Shared by preview and render"]
    Video["ExplainerVideo"]
    Registry["Scene registry"]
    Scenes["src/scenes/*.tsx"]
    Core["src/core: project, timeline, captions, formats"]
  end
  subgraph Server["Next.js server on this computer"]
    API["Route handlers"]
    Queue["Render queue"]
    Storage["Storage interface"]
  end
  Disk[("data/")]

  Editor --> Player --> Video
  Voice -->|WAV| API
  Editor -->|autosave| API
  API --> Storage --> Disk
  API --> Queue
  Queue -->|headless browser| Video
  Queue -->|MP4| Disk
  Video --> Registry --> Scenes
  Video --> Core
```

## One component draws everything

`src/video/explainer-video.tsx` takes a list of scenes and a format. The preview plays it with `@remotion/player`. The renderer opens the same component in a headless browser, takes a picture of each frame and joins them into an MP4. That's why the preview matches the result.

Every frame has to depend only on its frame number. Inside scenes, use `useCurrentFrame()`, never `Date.now()`, `Math.random()` or CSS animations.

## Folders

| Folder | Job |
| --- | --- |
| `src/core` | Data shapes and pure logic. No React, no disk. |
| `src/scene-kit` | What scenes are built with: `defineScene`, fields, stage, theme, registry |
| `src/scenes` | The looks. One file each. |
| `src/video` | The composition, and the 3D city's map, camera and buildings |
| `src/voice` | Ways to get a voice onto a scene |
| `src/server` | Storage, render queue, HTTP helpers |
| `src/components` | The editor's interface |
| `src/app` | Pages and API routes |

## Extension points

**A look:** add a file to `src/scenes`. `require.context` in `src/scene-kit/registry.ts` finds it, the editor builds its form from `fields`, and TypeScript derives the component's props from the same fields. Never change a look's `id` once projects use it. Stored values that no longer fit a field fall back to its default, so old projects still open.

**Text you can click on the video:** wrap it in `EditableText` with the field's name. Position, size and color changes are stored in the scene's `styles`, apart from the text, and applied with the CSS `translate` and `scale` properties so they add to the look's own animation.

The preview provides `EditingContext`, which turns the selected text into a place to type. Renders don't provide it, so they never contain anything editable. 3D objects get an invisible `Hotspot` on top, also only in the preview, and `screenToGround` turns a drag into a move on the ground. All city scenes share the styles of 3D objects, because they show the same city.

**Undo** keeps earlier versions of the whole project in memory (`src/components/editor/history.ts`). Every edit has to go through `edit` in the store to be undoable.

**A size:** add an entry to `src/core/formats.ts`. Scenes read their space from `useStage()`, so they adapt by themselves.

**A voice:** add a `VoiceProvider` to `src/voice` and list it in `src/voice/index.ts`. It only has to call `onAudio` with a sound the browser can play. Converting, measuring, saving and syncing are shared. A local voice-cloning provider would send `narration` to a local model and pass the result to `onAudio`.

**A stop in the city:** add it to `src/video/city/map.ts` and draw its building in `buildings.tsx`.

**A server:** implement `Storage` from `src/server/storage.ts` and swap the export. The render queue also has to move out of memory, `renderMedia` can be replaced by a hosted Remotion renderer, and the local-only guard has to be replaced by real login.

## Decisions

**Audio is always converted to WAV.** Browser recordings (WebM) don't store their length, and the scene length depends on it. WAV makes the length exact and seeking reliable. The server reads the length from the file instead of trusting the browser.

**The editor loads its own project.** It doesn't get it from the page, because the browser remembers pages for its Back button. An editor opened from an old copy would save old scenes over new ones. Pages also wait for saves still in progress before reading (`src/components/pending-saves.ts`).

**Images are checked by content.** The server looks at the bytes, not the file name, and serves images with a policy that stops scripts inside an SVG.

**Renders run one at a time.** One render already uses most of the CPU. Jobs are kept in memory, so restarting the app forgets the list, but finished videos stay in `data/`.

**A render uses a copy of the scenes.** Editing while a render runs doesn't change that render.

**No login, but not open either.** API routes only answer requests addressed to localhost, and reject those coming from other websites (`src/server/http.ts`). Ids are checked before they become file paths.

**Caption timing is an estimate.** Phrases share the scene's time by their length. Word-accurate captions would need speech recognition such as Whisper.

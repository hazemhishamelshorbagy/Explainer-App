import type { SpeechJob, VoiceLanguage, VoiceStatus } from "./cloned-voice";
import type { FormatId } from "./formats";
import type { Project, VoiceClip } from "./project";
import type { RenderJob } from "./render-job";

/** Calls the app's own API and turns every failure into a readable Error. */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error("Explainer Studio isn't answering. Check that it's still running in your terminal.");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `The request failed (${response.status}).`);
  }
  return (await response.json()) as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  audioBaseUrl: (projectId: string) => `/api/projects/${projectId}/audio`,
  renderUrl: (job: RenderJob) => `/api/projects/${job.projectId}/renders/${job.id}`,
  getProject: (projectId: string) => request<Project>(`/api/projects/${projectId}`),
  saveProject: (project: Project) => {
    const init = json("PUT", project);
    // `keepalive` lets the save finish while the page closes. Browsers only
    // allow it for small requests, 64 KB in total.
    const keepalive = new Blob([String(init.body)]).size < 60_000;
    return request<{ updatedAt: string }>(`/api/projects/${project.id}`, { ...init, keepalive });
  },
  uploadAudio: (projectId: string, wav: Blob) =>
    request<Omit<VoiceClip, "provider">>(`/api/projects/${projectId}/audio`, { method: "POST", body: wav }),
  imageBaseUrl: "/api/images",
  listImages: () => request<{ files: string[] }>("/api/images"),
  uploadImage: (image: File) =>
    request<{ file: string }>(`/api/images?name=${encodeURIComponent(image.name)}`, { method: "POST", body: image }),
  soundBaseUrl: "/api/sounds",
  listSounds: () => request<{ files: string[] }>("/api/sounds"),
  uploadSound: (sound: File) =>
    request<{ file: string }>(`/api/sounds?name=${encodeURIComponent(sound.name)}`, { method: "POST", body: sound }),
  voiceSampleUrl: (language: VoiceLanguage) => `/api/voice/samples/${language}`,
  getVoiceStatus: () => request<VoiceStatus>("/api/voice"),
  saveVoiceSample: (language: VoiceLanguage, wav: Blob) =>
    request<VoiceStatus>(api.voiceSampleUrl(language), { method: "PUT", body: wav }),
  deleteVoiceSample: (language: VoiceLanguage) =>
    request<VoiceStatus>(api.voiceSampleUrl(language), { method: "DELETE" }),
  startSpeech: (text: string, language: VoiceLanguage) =>
    request<SpeechJob>("/api/voice/speech", json("POST", { text, language })),
  getSpeech: (jobId: string) => request<SpeechJob>(`/api/voice/speech/${jobId}`),
  cancelSpeech: (jobId: string) => request<SpeechJob>(`/api/voice/speech/${jobId}`, { method: "DELETE" }),
  speechAudioUrl: (jobId: string) => `/api/voice/speech/${jobId}/audio`,
  listRenders: (projectId: string) => request<{ jobs: RenderJob[] }>(`/api/projects/${projectId}/renders`),
  startRenders: (projectId: string, formatIds: FormatId[]) =>
    request<{ jobs: RenderJob[] }>(`/api/projects/${projectId}/renders`, json("POST", { formatIds })),
  startPicture: (projectId: string, formatId: FormatId, frame: number) =>
    request<{ jobs: RenderJob[] }>(
      `/api/projects/${projectId}/renders`,
      json("POST", { picture: { formatId, frame } }),
    ),
  cancelRender: (job: RenderJob) => request<{ jobs: RenderJob[] }>(api.renderUrl(job), { method: "DELETE" }),
};

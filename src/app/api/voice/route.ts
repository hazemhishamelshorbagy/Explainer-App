import { route } from "@/server/http";
import { getVoiceStatus } from "@/server/voice-status";

export const GET = route(async () => Response.json(await getVoiceStatus()));

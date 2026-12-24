import { createScene, type Scene } from "./project";

export interface Template {
  id: string;
  name: string;
  description: string;
  createScenes: () => Scene[];
}

/** Uses the narration as the caption, which is what most scenes want. */
const spoken = (narration: string) => ({ narration, caption: narration });

export const TEMPLATES: readonly Template[] = [
  {
    id: "tap-to-pay-3d",
    name: "What happens when you tap Pay",
    description: "A 30-second tour of one 3D city. The camera follows a payment from phone to bank and back.",
    createScenes: () => [
      createScene("city", {
        ...spoken("You tap Pay, and two seconds later it's done. What happened in between?"),
        seconds: 5.5,
        values: { headline: "What happens when you tap Pay?", from: "phone", to: "phone", ending: "glow", label: "Pay $25" },
      }),
      createScene("city", {
        ...spoken("First, your request drives to the API gateway. It checks who you are before letting you in."),
        seconds: 6,
        values: { headline: "1. The gateway", from: "phone", to: "gateway", ending: "success", label: "It's really you" },
      }),
      createScene("city", {
        ...spoken("Next stop, the payment server. It checks the amount and makes sure you never pay twice."),
        seconds: 6,
        values: { headline: "2. The payment server", from: "gateway", to: "server", ending: "success", label: "Not a duplicate" },
      }),
      createScene("city", {
        ...spoken("Then it asks your bank one question: is there enough money? The bank says yes."),
        seconds: 6,
        values: { headline: "3. The bank", from: "server", to: "bank", ending: "success", label: "Approved" },
      }),
      createScene("city", {
        ...spoken("The answer drives all the way back to your phone. Four stops, two seconds, one tap."),
        seconds: 6.5,
        values: { headline: "And back to you", from: "bank", to: "phone", shot: "overview", ending: "success", label: "Paid" },
      }),
    ],
  },
  {
    id: "idempotency-2d",
    name: "Why you never get charged twice",
    description: "A flat 2D explainer that uses every 2D look: title, request flow, code and right vs wrong.",
    createScenes: () => [
      createScene("title", {
        ...spoken("You tap Pay, the app freezes, so you tap again. Why aren't you charged twice?"),
        values: { kicker: "Backend basics", title: "Why you never get charged twice", subtitle: "Idempotency keys in under a minute" },
      }),
      createScene("request-flow", {
        ...spoken("Every payment travels from your phone, to a server, to the bank, and back again."),
        seconds: 7,
      }),
      createScene("code-typing", {
        ...spoken("The trick is a unique key. If the server has seen the key before, it returns the first answer."),
        seconds: 8,
      }),
      createScene("comparison", {
        ...spoken("So don't trust the user to tap once. Make tapping twice safe."),
        seconds: 6,
      }),
    ],
  },
  {
    id: "empty",
    name: "Empty video",
    description: "One title scene. Build the rest yourself.",
    createScenes: () => [createScene("title")],
  },
];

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
        values: {
          headline: "What happens when you tap Pay?",
          from: "phone",
          to: "phone",
          ending: "glow",
          label: "Pay $25",
        },
      }),
      createScene("city", {
        ...spoken("First, your request drives to the API gateway. It checks who you are before letting you in."),
        seconds: 6,
        values: {
          headline: "1. The gateway",
          from: "phone",
          to: "gateway",
          ending: "success",
          label: "It's really you",
        },
      }),
      createScene("city", {
        ...spoken("Next stop, the payment server. It checks the amount and makes sure you never pay twice."),
        seconds: 6,
        values: {
          headline: "2. The payment server",
          from: "gateway",
          to: "server",
          ending: "success",
          label: "Not a duplicate",
        },
      }),
      createScene("city", {
        ...spoken("Then it asks your bank one question: is there enough money? The bank says yes."),
        seconds: 6,
        values: { headline: "3. The bank", from: "server", to: "bank", ending: "success", label: "Approved" },
      }),
      createScene("city", {
        ...spoken("The answer drives all the way back to your phone. Four stops, two seconds, one tap."),
        seconds: 6.5,
        values: {
          headline: "And back to you",
          from: "bank",
          to: "phone",
          shot: "overview",
          ending: "success",
          label: "Paid",
        },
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
        values: {
          kicker: "Backend basics",
          title: "Why you never get charged twice",
          subtitle: "Idempotency keys in under a minute",
        },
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
    id: "fill-in",
    name: "Fill in the blanks",
    description: "A ready structure for any topic. Replace the words in [brackets] and you have a script.",
    createScenes: () => [
      createScene("title", {
        ...spoken("Ever wondered what really happens when you [do something everyday]?"),
        values: {
          kicker: "[Your topic]",
          title: "What happens when you [do this]?",
          subtitle: "Explained in under a minute",
        },
      }),
      createScene("request-flow", {
        ...spoken("It starts at [the first step], goes through [the middle step], and ends at [the last step]."),
        seconds: 7,
        values: {
          stops: ["phone: [First step]", "server: [Middle step]", "database: [Last step]"],
          request: "[What is sent]",
          response: "[What comes back]",
        },
      }),
      createScene("comparison", {
        ...spoken("Most people [make this mistake]. Instead, [do this], because [the reason]."),
        seconds: 7,
        values: {
          wrongTitle: "[The mistake]",
          wrongPoints: ["[Why people do it]", "[What goes wrong]"],
          rightTitle: "[The better way]",
          rightPoints: ["[What to do]", "[What you gain]"],
        },
      }),
      createScene("title", {
        ...spoken("So remember: [your one-sentence takeaway]. Follow me for more."),
        values: { kicker: "Remember", title: "[Your takeaway]", subtitle: "[Your name]" },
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

import { createScene, DEFAULT_STYLE, type Scene } from "./project";
import { drive, sound, spoken } from "./template-parts";

const BESIDE = { "@presenter": DEFAULT_STYLE };

/** The author's first YouTube video: who they are, told as a look under the hood of a payment. */
export const youtubeIntro = (): Scene[] => [
  createScene("city", {
    ...spoken("You tap Pay, and two seconds later, it's done. But have you ever wondered what happens in between?"),
    seconds: 7,
    chapter: "After you tap Pay",
    values: {
      headline: "What happens after you tap Pay?",
      from: "phone",
      to: "gateway",
      shot: "follow",
      label: "Two seconds",
    },
    styles: BESIDE,
    sounds: drive(),
  }),
  createScene("title", {
    ...spoken(
      "Hi, I'm Hazem Hisham. I'm a senior frontend engineer, and I build the part of fintech apps that you see and touch.",
    ),
    seconds: 8,
    values: { kicker: "Hi, I'm", title: "Hazem Hisham", subtitle: "Senior Frontend Engineer, Fintech" },
    styles: BESIDE,
    sounds: [sound("Pop", 0.02, 0.3)],
  }),
  createScene("title", {
    ...spoken(
      "Think of an app as a car. You only see the wheel and the pedals. The engine is hidden. My job is to make the driving feel easy.",
    ),
    seconds: 9,
    chapter: "What I do",
    values: { kicker: "What is an app?", title: "Think of a car", subtitle: "I build the wheel and the pedals" },
    styles: BESIDE,
    sounds: [sound("Whoosh", 0, 0.25)],
  }),
  createScene("code-typing", {
    ...spoken("From my side, it looks like this. A few lines of code, and a Pay button appears on your phone."),
    seconds: 7,
    values: {
      heading: "What you tap, from my side",
      fileName: "pay-button.tsx",
      code: `function PayButton() {
  return (
    <button onClick={pay}>
      Pay $25
    </button>
  );
}`,
      highlight: 4,
    },
    styles: BESIDE,
  }),
  createScene("request-flow", {
    ...spoken(
      "I studied computer science, and started with small websites. Then I spent four years in Riyadh, leading the frontend of national apps. Today I'm in Cairo, working in fintech at Boubyan Digital Factory.",
    ),
    seconds: 13,
    chapter: "My journey",
    values: {
      stops: ["laptop: First websites", "phone: Riyadh", "bank: Cairo: fintech"],
      request: "8+ years",
      response: "Lessons learned",
    },
    styles: BESIDE,
    sounds: [sound("Whoosh", 0.18, 0.25), sound("Ding", 0.52, 0.3)],
  }),
  createScene("phone", {
    ...spoken(
      "That's more than eight years, over fifty products, and more than a million people using them. I also mentor and review code for more than twelve engineers.",
    ),
    seconds: 10,
    values: {
      screen: "feed",
      title: "So far",
      lines: ["trophy: 8+ years", "laptop: 50+ products", "globe: 1M+ people", "users: 12+ engineers mentored"],
      button: "",
    },
    styles: BESIDE,
    sounds: [0.06, 0.275, 0.49, 0.705].map((at) => sound("Pop", at, 0.3)),
  }),
  createScene("comparison", {
    ...spoken(
      "So why this channel? Because tech is full of words that push people away. Here, there are no big words. Just everyday examples, one idea at a time.",
    ),
    seconds: 11,
    // YouTube refuses chapters under 10 seconds, and a fast voice could end sooner.
    pause: 1.5,
    chapter: "Why this channel",
    values: {
      wrongTitle: "The usual way",
      wrongPoints: ["API, webhook, tokenization", "You nod, and forget"],
      rightTitle: "Our way",
      rightPoints: ["A payment is a little car", "One idea at a time"],
    },
    showPresenter: false,
    sounds: [sound("Pop", 0.04, 0.3), sound("Success", 0.6, 0.25)],
  }),
  createScene("city", {
    ...spoken(
      "Together, we'll open the hood of fintech, and follow your money step by step. From your phone, to the bank, and back.",
    ),
    seconds: 9,
    chapter: "What we'll do together",
    values: {
      headline: "Fintech under the hood",
      from: "gateway",
      to: "bank",
      shot: "overview",
      label: "The bank",
    },
    styles: BESIDE,
    sounds: drive(),
  }),
  createScene("end-screen", {
    ...spoken("Subscribe, and tell me in the comments: what should we open first?"),
    seconds: 12,
    pause: 7,
    values: { title: "What should we open first?", subtitle: "Tell me in the comments", subscribe: "Subscribe" },
    styles: BESIDE,
    sounds: [sound("Pop", 0.05, 0.3)],
  }),
];

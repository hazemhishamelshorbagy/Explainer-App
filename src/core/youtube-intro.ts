import { createScene, DEFAULT_STYLE, type Scene } from "./project";
import { drive, sound, spoken } from "./template-parts";

const BESIDE = { "@presenter": DEFAULT_STYLE };
const pops = (...at: number[]) => at.map((share) => sound("Pop", share, 0.3));

/** The author's first YouTube video: who they are, where they worked, what they did, and who the channel is for. */
export const youtubeIntro = (): Scene[] => [
  createScene("title", {
    ...spoken(
      "Hi, I'm Hazem Hisham. I'm a senior frontend engineer from Cairo, and I've been building websites and apps for more than eight years.",
    ),
    seconds: 9,
    chapter: "Who I am",
    values: { kicker: "Hi, I'm", title: "Hazem Hisham", subtitle: "Senior Frontend Engineer, Fintech" },
    styles: BESIDE,
    sounds: pops(0.02),
  }),
  createScene("phone", {
    ...spoken(
      "Frontend is the part of an app that you see and touch. When you tap Pay, someone like me built that button.",
    ),
    seconds: 7,
    values: {
      screen: "shop",
      title: "What you see and touch",
      subtitle: "That's the frontend",
      lines: ["search: Search", "heart: Favorites", "cart: Cart", "card: Pay"],
      button: "I build this",
    },
    styles: BESIDE,
    sounds: [sound("Pop", 0.03, 0.25), sound("Click", 0.82, 0.6)],
  }),
  createScene("request-flow", {
    ...spoken(
      "I studied computer science, then started at Shift E-Business and Designs Agency, building for the web. At Wakty, I built tools for Arabic apps, and the screens where people pay their bills.",
    ),
    seconds: 12,
    chapter: "Where I've worked",
    values: {
      stops: ["laptop: Shift", "laptop: Designs Agency", "phone: Wakty"],
      request: "Computer science",
      response: "Lessons learned",
    },
    styles: BESIDE,
    sounds: [sound("Whoosh", 0.18, 0.25), sound("Ding", 0.52, 0.3)],
  }),
  createScene("title", {
    ...spoken(
      "Then I moved to Riyadh for four years. At Perfect Presentation, I built national platforms for Saudi Vision 2030.",
    ),
    seconds: 8,
    values: {
      kicker: "Riyadh, 2020 to 2024",
      title: "2P Perfect Presentation",
      subtitle: "National platforms for Saudi Vision 2030",
    },
    styles: BESIDE,
    sounds: [sound("Whoosh", 0, 0.25)],
  }),
  createScene("city", {
    ...spoken(
      "Today I'm back in Cairo, working in fintech at Boubyan Digital Factory. Fintech simply means money and technology, working together.",
    ),
    seconds: 9,
    values: { headline: "Boubyan Digital Factory", from: "server", to: "bank", shot: "overview", label: "Since 2024" },
    styles: BESIDE,
    sounds: drive(),
  }),
  createScene("phone", {
    ...spoken(
      "So far, that's more than fifty products, used by more than a million people. I also mentor and review code for more than twelve engineers.",
    ),
    seconds: 9,
    chapter: "What I've achieved",
    values: {
      screen: "feed",
      title: "So far",
      lines: ["laptop: 50+ products", "globe: 1M+ people", "users: 12+ engineers mentored"],
      button: "",
    },
    styles: BESIDE,
    sounds: pops(0.06, 0.35, 0.63),
  }),
  createScene("code-typing", {
    ...spoken(
      "And I built the tool that made this video. It's called Explainer Studio. I write the words, and it draws every picture.",
    ),
    seconds: 8,
    values: {
      heading: "I built the tool behind this video",
      fileName: "explainer-studio.ts",
      code: `const video = explain({
  idea: "How money moves",
  words: "simple",
  examples: "everyday",
});

share(video);`,
      highlight: 3,
    },
    styles: BESIDE,
  }),
  createScene("comparison", {
    ...spoken(
      "So why this channel? Because tech is full of words that push people away. My goal is simple: I want everyone to understand how their money moves.",
    ),
    seconds: 10,
    chapter: "Why this channel",
    values: {
      wrongTitle: "What people hear",
      wrongPoints: ["API, webhook, tokenization", "“This isn't for me”"],
      rightTitle: "What you'll get here",
      rightPoints: ["One idea at a time", "Words everyone knows"],
    },
    // YouTube refuses chapters under 10 seconds, and a fast voice could end sooner.
    pause: 1.5,
    showPresenter: false,
    sounds: [sound("Pop", 0.04, 0.3), sound("Success", 0.6, 0.25)],
  }),
  createScene("phone", {
    ...spoken(
      "I take one hard idea, and explain it with something you already know. A payment gateway? It's just a trusted messenger, between you and the bank.",
    ),
    seconds: 9,
    chapter: "How I can help you",
    values: {
      screen: "chat",
      title: "Ask me",
      lines: [
        "them: What is a payment gateway?",
        "me: A trusted messenger between you and the bank",
        "them: Now I get it!",
      ],
      button: "",
    },
    styles: BESIDE,
    sounds: pops(0.06, 0.35, 0.63),
  }),
  createScene("city", {
    ...spoken(
      "You don't need to know any code. Just bring your questions, and we'll follow the money together, step by step.",
    ),
    seconds: 8,
    values: {
      headline: "Fintech under the hood",
      from: "phone",
      to: "gateway",
      shot: "overview",
      label: "Step by step",
    },
    styles: BESIDE,
    sounds: drive(),
  }),
  createScene("end-screen", {
    ...spoken("Subscribe, and tell me in the comments: what do you want to understand first?"),
    seconds: 12,
    pause: 7,
    values: { title: "What should I explain first?", subtitle: "Tell me in the comments", subscribe: "Subscribe" },
    styles: BESIDE,
    sounds: pops(0.05),
  }),
];

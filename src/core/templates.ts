import { createScene, type Scene, type SceneSound } from "./project";
import { BUILTIN_SOUNDS } from "./sounds";

export interface Template {
  id: string;
  name: string;
  description: string;
  createScenes: () => Scene[];
}

/** Uses the narration as the caption, which is what most scenes want. */
const spoken = (narration: string) => ({ narration, caption: narration });

/** One of the app's own sounds. `at` is a share of the scene, so it survives a new recording. */
function sound(name: (typeof BUILTIN_SOUNDS)[number]["name"], at: number, volume: number): SceneSound {
  return { ...BUILTIN_SOUNDS.find((sound) => sound.name === name)!, id: crypto.randomUUID(), at, volume };
}

/** In a city scene the car leaves at 0.1 and arrives at 0.58. */
const drive = () => [sound("Whoosh", 0.1, 0.25), sound("Ding", 0.58, 0.3)];

export const TEMPLATES: readonly Template[] = [
  {
    id: "tap-to-pay-3d",
    name: "What happens when you tap Pay",
    description:
      "A 45-second tour of one 3D city, in plain words. A payment meets a guard, a cashier, a bank and a notebook.",
    createScenes: () => [
      createScene("city", {
        ...spoken("You tap Pay. About two seconds later, it's done. So what just happened?"),
        seconds: 5.5,
        sounds: [sound("Click", 0.3, 0.6)],
        values: {
          headline: "What happens when you tap Pay?",
          from: "phone",
          to: "phone",
          ending: "glow",
          label: "Pay $25",
        },
      }),
      createScene("city", {
        ...spoken(
          "Picture your payment as a little car. First, it stops at a gate, where a guard checks that it's really you. Engineers call this the API gateway.",
        ),
        seconds: 9,
        sounds: drive(),
        values: {
          headline: "1. The guard",
          from: "phone",
          to: "gateway",
          ending: "success",
          label: "It's really you",
        },
      }),
      createScene("city", {
        ...spoken(
          "Next, it meets the cashier: a computer called the payment server. It reads the price, and makes sure you never pay twice.",
        ),
        seconds: 8,
        sounds: drive(),
        values: {
          headline: "2. The cashier",
          from: "gateway",
          to: "server",
          ending: "success",
          label: "Only one payment",
        },
      }),
      createScene("city", {
        ...spoken(
          "But the cashier can't see your money. So it asks your bank one question: is there enough? The bank says yes.",
        ),
        seconds: 7.5,
        sounds: drive(),
        values: { headline: "3. The bank", from: "server", to: "bank", ending: "success", label: "Approved" },
      }),
      createScene("city", {
        ...spoken("Now the payment is written down in a notebook that never forgets. That's the database."),
        seconds: 6.5,
        sounds: drive(),
        values: { headline: "4. The notebook", from: "bank", to: "database", ending: "success", label: "Saved" },
      }),
      createScene("city", {
        ...spoken(
          "Then the good news drives back to your phone: paid! A guard, a cashier, a bank and a notebook, all from one tap.",
        ),
        seconds: 8.5,
        sounds: [sound("Whoosh", 0.1, 0.25), sound("Success", 0.58, 0.4)],
        values: {
          headline: "And back to you",
          from: "database",
          to: "phone",
          shot: "overview",
          ending: "success",
          label: "Paid",
        },
      }),
    ],
  },
  {
    id: "payment-gateway-3d",
    name: "What is a payment gateway",
    description:
      "A 50-second explainer in plain words: who sees your card number, what the shop gets instead, and who asks the bank.",
    createScenes: () => [
      createScene("city", {
        ...spoken("You're buying shoes online. You type your card number, and tap Pay. Can the shop see that number?"),
        seconds: 7,
        sounds: [sound("Click", 0.3, 0.6)],
        values: {
          headline: "Who sees your card number?",
          from: "phone",
          to: "phone",
          ending: "glow",
          label: "Pay $40",
        },
      }),
      createScene("city", {
        ...spoken(
          "Usually, it can't. Your card goes straight to a payment gateway. Think of the card machine on a shop counter, but for the internet.",
        ),
        seconds: 9,
        sounds: drive(),
        values: {
          headline: "Meet the payment gateway",
          from: "phone",
          to: "gateway",
          ending: "success",
          label: "Card locked away",
        },
      }),
      createScene("comparison", {
        ...spoken(
          "The gateway locks your card away, and gives the shop a ticket instead. Like a coat check: the ticket only works there, so it's no use to a thief.",
        ),
        seconds: 10,
        sounds: [sound("Pop", 0.04, 0.3), sound("Ding", 0.42, 0.3)],
        showPresenter: false,
        values: {
          wrongTitle: "The shop doesn't get your card",
          wrongPoints: ["The number works in other shops", "A thief could spend with it"],
          rightTitle: "It gets a ticket",
          rightPoints: ["It only works for this shop", "Engineers call it a token"],
        },
      }),
      createScene("city", {
        ...spoken("Next, the gateway asks your bank two questions. Is this card real? And is there enough money?"),
        seconds: 7.5,
        sounds: drive(),
        values: {
          headline: "Two questions for the bank",
          from: "gateway",
          to: "bank",
          ending: "success",
          label: "Yes and yes",
        },
      }),
      createScene("city", {
        ...spoken(
          "The bank says yes, and the good news drives back: paid! If the bank says no, the payment simply stops.",
        ),
        seconds: 8,
        sounds: [sound("Whoosh", 0.1, 0.25), sound("Success", 0.58, 0.4)],
        values: {
          headline: "The answer comes back",
          from: "bank",
          to: "phone",
          shot: "overview",
          ending: "success",
          label: "Paid",
        },
      }),
      createScene("title", {
        ...spoken(
          "So a payment gateway is a trusted messenger between you, the shop and the bank. The shop gets paid, without holding your card.",
        ),
        seconds: 8,
        values: {
          kicker: "Payment gateway",
          title: "The trusted messenger for your money",
          subtitle: "Between you, the shop and the bank",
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

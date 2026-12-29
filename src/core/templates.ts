import { createScene, DEFAULT_STYLE, type Music, type Scene } from "./project";
import { drive, FOLLOW_PRESENTER, music, sound, spoken } from "./template-parts";
import type { FormatId } from "./formats";
import { whoIAm } from "./who-i-am";
import { youtubeIntro } from "./youtube-intro";
import { youtubeLesson } from "./youtube-lesson";

export interface Template {
  id: string;
  name: string;
  description: string;
  /** Quiet background music. */
  music?: Music;
  /** The size it is made for. The editor opens with it. */
  formatId?: FormatId;
  createScenes: () => Scene[];
}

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
      "A one-minute explainer for complete beginners: a trusted messenger carries your card number. Ends with Follow us.",
    music: music("Happy Lofi Day"),
    createScenes: () => [
      createScene("city", {
        ...spoken(
          "Imagine you're buying shoes online. You type your card number, and tap Pay. But wait. Who just got your card number?",
        ),
        seconds: 8.5,
        sounds: [sound("Click", 0.3, 0.6)],
        values: {
          headline: "Who gets your card number?",
          from: "phone",
          to: "phone",
          ending: "glow",
          label: "Pay $40",
        },
      }),
      createScene("comparison", {
        ...spoken(
          "Giving it to every shop would be risky. It's like giving every shop a key to your house. One shop gets robbed, and the thief has your key. So the shop uses a trusted messenger instead.",
        ),
        seconds: 13,
        sounds: [sound("Pop", 0.04, 0.3), sound("Ding", 0.6, 0.3)],
        showPresenter: false,
        values: {
          wrongTitle: "Give it to every shop",
          wrongPoints: ["Like handing out your house key", "One robbed shop, and a thief has it"],
          rightTitle: "Use a trusted messenger",
          rightPoints: ["Your number stays with him", "The shop only hears yes or no"],
        },
      }),
      createScene("city", {
        ...spoken(
          "That messenger is called a payment gateway. It takes your card number, puts it in a locked envelope, and drives off with it.",
        ),
        seconds: 9.5,
        sounds: drive(),
        values: {
          headline: "Meet the messenger: the payment gateway",
          from: "phone",
          to: "gateway",
          ending: "success",
          label: "Locked envelope",
        },
      }),
      createScene("city", {
        ...spoken("It goes to your bank, and asks two simple questions. Is this card real? And is there enough money?"),
        seconds: 8.5,
        sounds: drive(),
        values: {
          headline: "Two questions for your bank",
          from: "gateway",
          to: "bank",
          ending: "success",
          label: "Yes and yes",
        },
      }),
      createScene("city", {
        ...spoken(
          "The bank says yes, and the messenger brings back the answer. Paid! The shop sends your shoes, without ever needing your card number. If the bank says no, you simply don't pay.",
        ),
        seconds: 10.5,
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
        ...spoken("So remember: a payment gateway is a trusted messenger between you, the shop, and your bank."),
        seconds: 6.5,
        values: {
          kicker: "Payment gateway",
          title: "A trusted messenger for your money",
          subtitle: "You, the shop, your bank",
        },
      }),
      createScene("follow", {
        ...spoken("Was that easy? Follow us, and we'll explain the next idea the same way."),
        seconds: 5.5,
        sounds: [sound("Click", 0.5, 0.6), sound("Success", 0.53, 0.3)],
        styles: FOLLOW_PRESENTER,
        values: {
          title: "Follow us",
          subtitle: "One tech idea at a time, in plain words",
          button: "Follow",
          done: "Following",
        },
      }),
    ],
  },
  {
    id: "payment-gateway-3d-ar",
    name: "إيه هي بوابة الدفع؟",
    description: "The payment gateway video in Egyptian Arabic, right to left. Ends with Follow us.",
    music: music("Happy Lofi Day"),
    createScenes: () => [
      createScene("city", {
        ...spoken(
          "تخيل كده إنك بتشتري كوتشي جديد أونلاين. كتبت رقم الكارت، ودوست ادفع. بس استنى، رقم الكارت راح لمين؟",
        ),
        seconds: 8.5,
        sounds: [sound("Click", 0.3, 0.6)],
        values: { headline: "رقم الكارت راح لمين؟", from: "phone", to: "phone", ending: "glow", label: "ادفع" },
      }),
      createScene("comparison", {
        ...spoken(
          "لو كل محل خد رقم الكارت، كأنك بتدي مفتاح بيتك لكل محل بتشتري منه. محل واحد يتسرق، والحرامي بقى معاه المفتاح. عشان كده المحل بيستعين بمندوب أمين.",
        ),
        seconds: 13,
        sounds: [sound("Pop", 0.04, 0.3), sound("Ding", 0.6, 0.3)],
        showPresenter: false,
        values: {
          wrongTitle: "تدي الرقم لكل محل",
          wrongPoints: ["زي ما تدي مفتاح بيتك لأي حد", "محل واحد يتسرق، والمفتاح مع الحرامي"],
          rightTitle: "مندوب أمين",
          rightPoints: ["رقم الكارت معاه هو بس", "المحل بيسمع آه أو لأ"],
        },
      }),
      createScene("city", {
        ...spoken("المندوب ده اسمه بوابة الدفع. بياخد رقم الكارت، ويحطه في ظرف مقفول، ويطلع بيه على الطريق."),
        seconds: 9.5,
        sounds: drive(),
        values: {
          headline: "المندوب اسمه بوابة الدفع",
          from: "phone",
          to: "gateway",
          ending: "success",
          label: "ظرف مقفول",
        },
      }),
      createScene("city", {
        ...spoken("بيروح للبنك بتاعك، ويسأله سؤالين بس. الكارت ده سليم؟ وفيه فلوس كفاية؟"),
        seconds: 8.5,
        sounds: drive(),
        values: { headline: "سؤالين للبنك", from: "gateway", to: "bank", ending: "success", label: "آه وآه" },
      }),
      createScene("city", {
        ...spoken(
          "البنك وافق، والمندوب رجع بالرد. تم الدفع! والمحل هيبعتلك الكوتشي، من غير ما يحتاج رقم الكارت. ولو البنك رفض، مش هتدفع حاجة.",
        ),
        seconds: 10.5,
        sounds: [sound("Whoosh", 0.1, 0.25), sound("Success", 0.58, 0.4)],
        values: {
          headline: "الرد وصل",
          from: "bank",
          to: "phone",
          shot: "overview",
          ending: "success",
          label: "تم الدفع",
        },
      }),
      createScene("title", {
        ...spoken("يبقى افتكر: بوابة الدفع هي المندوب الأمين بينك وبين المحل والبنك."),
        seconds: 6.5,
        // Arabic starts from the right, so the presenter stands on the left.
        styles: { "@presenter": { ...DEFAULT_STYLE, x: -1 } },
        values: { kicker: "بوابة الدفع", title: "المندوب الأمين لفلوسك", subtitle: "إنت، والمحل، والبنك" },
      }),
      createScene("follow", {
        ...spoken("الفكرة وصلت؟ تابعنا، وهنشرحلك الفكرة الجاية بنفس البساطة."),
        seconds: 5.5,
        sounds: [sound("Click", 0.5, 0.6), sound("Success", 0.53, 0.3)],
        styles: FOLLOW_PRESENTER,
        values: {
          title: "تابعنا",
          subtitle: "فكرة تقنية في كل مرة، بكلام بسيط",
          button: "متابعة",
          done: "تمت المتابعة",
        },
      }),
    ],
  },
  {
    id: "who-i-am",
    name: "Who I am",
    description:
      "An introduction for a page, told inside one phone: notifications, your profile, your experience and a chat.",
    music: music("Mocha Frapp"),
    createScenes: () => whoIAm("en"),
  },
  {
    id: "who-i-am-ar",
    name: "أنا مين؟",
    description: "The same introduction in Egyptian Arabic, right to left.",
    music: music("Mocha Frapp"),
    createScenes: () => whoIAm("ar"),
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
    id: "youtube-intro",
    name: "Who I am, for YouTube",
    description:
      "A first video for a channel: who you are, where you worked, what you achieved, and how you help people.",
    formatId: "landscape-16x9",
    music: music("Mocha Frapp"),
    createScenes: youtubeIntro,
  },
  {
    id: "youtube-lesson",
    name: "YouTube lesson",
    description:
      "A ready structure for a longer video, with chapters and an end screen. Replace the words in [brackets].",
    formatId: "landscape-16x9",
    createScenes: () => youtubeLesson("en"),
  },
  {
    id: "youtube-lesson-ar",
    name: "درس يوتيوب",
    description: "The YouTube lesson in Egyptian Arabic, laid out right to left. Replace the words in [brackets].",
    formatId: "landscape-16x9",
    createScenes: () => youtubeLesson("ar"),
  },
  {
    id: "empty",
    name: "Empty video",
    description: "One title scene. Build the rest yourself.",
    createScenes: () => [createScene("title")],
  },
];

import { createScene, DEFAULT_STYLE, type Scene, type SceneSound } from "./project";
import { PROFILE_PRESENTER, sound, spoken } from "./template-parts";

const WORDS = {
  en: {
    say: [
      "Have you ever heard someone talk about tech, and not understood a word? Don't worry. I'll make it simple.",
      "Hi, I'm Hazem Hisham. I'm a senior frontend engineer in fintech, at Boubyan Digital Factory.",
      "Think of an app as a shop. I build the front: everything you see, and everything you touch.",
      "I have more than eight years of experience. Four of them were in Riyadh, on national apps. Today I'm in Cairo, working on a platform used by more than a million people.",
      "I have a degree in computer science, a certificate in software engineering, and English at C2, the highest level.",
      "I made this page to help people. I take fintech and software, and I explain them simply.",
      "Short videos, everyday examples, and no complicated words.",
      "Follow me, and let's see fintech from the inside.",
    ],
    seconds: [7.0, 6.0, 6.0, 11.0, 7.5, 6.0, 4, 4],
    lock: {
      title: "9:41",
      subtitle: "Monday, 4 January",
      lines: [
        "message: API? Webhook? Tokenization?",
        "warning: I don't understand a word!",
        "user: Hazem: I'll make it simple",
      ],
    },
    profile: {
      title: "Hazem Hisham",
      subtitle: "Senior Frontend Engineer",
      lines: ["bank: Boubyan Digital Factory", "money: Fintech"],
    },
    shop: {
      title: "The front of the shop",
      subtitle: "What you see and touch",
      lines: ["search: Search", "heart: Favorites", "cart: Cart", "card: Pay"],
      button: "I build this",
    },
    feed: {
      title: "My experience",
      lines: [
        "trophy: 8+ years",
        "globe: Riyadh: 4 years, national apps",
        "bank: Cairo: fintech, today",
        "users: 1M+ users",
      ],
    },
    proof: {
      title: "Degree and certificates",
      lines: ["laptop: BSc Computer Science", "code: Introduction to Software Engineering", "message: English: C2"],
    },
    chat: {
      title: "Ask me",
      lines: [
        "them: What is a payment gateway?",
        "me: A trusted messenger between you and the bank",
        "them: Now I get it!",
      ],
    },
    switches: {
      title: "What you get",
      lines: ["on: Short videos", "on: Everyday examples", "off: Complicated words"],
    },
    page: { subtitle: "Fintech from the inside", button: "Follow", done: "Following" },
  },
  ar: {
    say: [
      "عمرك سمعت حد بيتكلم في التكنولوجيا، ومفهمتش ولا كلمة؟ ولا يهمك، هنا هتفهمها ببساطة.",
      "أنا حازم هشام، مهندس برمجيات أول في مجال الفينتك، وبشتغل في بوبيان.",
      "تخيل التطبيق محل. أنا ببني الواجهة: كل حاجة بتشوفها، وكل حاجة بتدوس عليها.",
      "عندي أكتر من تمن سنين خبرة. أربعة منهم في الرياض، على تطبيقات حكومية. والنهارده في القاهرة، على منصة بيستخدمها أكتر من مليون شخص.",
      "معايا بكالوريوس في علوم الحاسب، وشهادة في هندسة البرمجيات، وإنجليزي في أعلى مستوى.",
      "عملت الصفحة دي عشان أفيد الناس، وأشرح الفينتك والسوفت وير ببساطة.",
      "فيديوهات قصيرة، وأمثلة من حياتنا، ومن غير كلام معقد.",
      "تابعني، وتعالى نشوف الفينتك من جوه.",
    ],
    seconds: [8.0, 5.5, 6.0, 10.5, 6.5, 5.5, 4.5, 4],
    lock: {
      title: "9:41",
      subtitle: "الاتنين، 4 يناير",
      lines: ["message: API? Webhook? Tokenization?", "warning: مش فاهم ولا كلمة!", "user: حازم: هتفهمها ببساطة"],
    },
    profile: {
      title: "حازم هشام",
      subtitle: "Senior Frontend Engineer",
      lines: ["bank: Boubyan Digital Factory", "money: فينتك"],
    },
    shop: {
      title: "واجهة المحل",
      subtitle: "اللي بتشوفه وتدوس عليه",
      lines: ["search: بحث", "heart: المفضلة", "cart: السلة", "card: ادفع"],
      button: "أنا ببني دي",
    },
    feed: {
      title: "خبرتي",
      lines: [
        "trophy: أكتر من 8 سنين",
        "globe: الرياض: 4 سنين، تطبيقات حكومية",
        "bank: القاهرة: فينتك، النهارده",
        "users: أكتر من مليون مستخدم",
      ],
    },
    proof: {
      title: "شهاداتي",
      lines: ["laptop: بكالوريوس علوم الحاسب", "code: مقدمة في هندسة البرمجيات", "message: إنجليزي: مستوى C2"],
    },
    chat: {
      title: "اسألني",
      lines: ["them: يعني إيه بوابة دفع؟", "me: مندوب أمين بينك وبين البنك", "them: كده فهمت!"],
    },
    switches: {
      title: "هتلاقي إيه هنا؟",
      lines: ["on: فيديوهات قصيرة", "on: أمثلة من حياتنا", "off: كلام معقد"],
    },
    page: { subtitle: "بنشرح الفلوس والتكنولوجيا ببساطة", button: "متابعة", done: "تمت المتابعة" },
  },
};

/** The author's own introduction, told inside one phone. Change the words in the editor to make it yours. */
export function whoIAm(language: keyof typeof WORDS): Scene[] {
  const words = WORDS[language];
  // Arabic starts from the right, so the presenter stands on the left.
  const beside = { "@presenter": { ...DEFAULT_STYLE, x: language === "ar" ? -1 : 0 } };
  const screens: [screen: string, values: Scene["values"], sounds: SceneSound[]][] = [
    ["notifications", words.lock, [sound("Pop", 0.06, 0.4), sound("Pop", 0.35, 0.4), sound("Ding", 0.63, 0.3)]],
    ["profile", words.profile, [sound("Whoosh", 0, 0.2), sound("Pop", 0.3, 0.25), sound("Pop", 0.55, 0.25)]],
    ["shop", words.shop, [sound("Pop", 0.03, 0.25), sound("Success", 0.36, 0.25), sound("Click", 0.82, 0.6)]],
    ["feed", words.feed, [0.06, 0.275, 0.49, 0.705].map((at) => sound("Pop", at, 0.3))],
    ["feed", words.proof, [0.06, 0.35, 0.63].map((at) => sound("Ding", at, 0.25))],
    ["chat", words.chat, [0.06, 0.35, 0.63].map((at) => sound("Pop", at, 0.3))],
    ["settings", words.switches, [0.14, 0.43, 0.71].map((at) => sound("Click", at, 0.6))],
    [
      "profile",
      { ...words.page, title: "الفينتك من جوه", lines: ["user: Hazem Hisham"] },
      [sound("Click", 0.55, 0.6), sound("Success", 0.58, 0.3)],
    ],
  ];
  return screens.map(([screen, values, sounds], index) =>
    createScene("phone", {
      ...spoken(words.say[index]),
      seconds: words.seconds[index],
      values: { screen, button: "", ...values },
      styles: screen === "profile" ? PROFILE_PRESENTER : beside,
      sounds,
    }),
  );
}

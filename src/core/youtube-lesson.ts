import { createScene, DEFAULT_STYLE, type Scene } from "./project";
import { sound, spoken } from "./template-parts";

const WORDS = {
  en: {
    chapters: ["The question", "The simple picture", "How it works, step by step", "The common mistake", "In short"],
    question: {
      say: "Have you ever wondered [your question]? In the next few minutes, you'll understand it, even if you've never written code.",
      values: { kicker: "[Your topic]", title: "[Your question]?", subtitle: "Explained from zero" },
    },
    plan: {
      say: "First, a simple picture from everyday life. Then, how it really works, step by step. And last, a mistake almost everyone makes.",
      values: {
        title: "What you'll learn",
        lines: ["on: A simple picture", "on: How it works", "on: The common mistake"],
      },
    },
    picture: {
      say: "Imagine [something from everyday life]. [Say what happens in it, in two short sentences.]",
      values: { kicker: "Imagine", title: "[Something from everyday life]", subtitle: "[What it is in tech]" },
    },
    chat: {
      say: "So when someone says [the hard word], just think of [your picture]. That's all it is.",
      values: {
        title: "In plain words",
        lines: ["them: What is [the hard word]?", "me: Think of [your picture]", "them: Now I get it!"],
      },
    },
    steps: {
      say: "It starts at [the first step]. Then it goes through [the middle step], and it ends at [the last step].",
      values: {
        stops: ["phone: [First step]", "server: [Middle step]", "database: [Last step]"],
        request: "[What is sent]",
        response: "[What comes back]",
      },
    },
    detail: {
      say: "The part in the middle matters most. [Explain it with one more example, slowly.]",
      values: { kicker: "Step by step", title: "[The step that matters most]", subtitle: "[Why it matters]" },
    },
    mistake: {
      say: "Most people [make this mistake], and then [this goes wrong]. Instead, [do this], because [the reason].",
      values: {
        wrongTitle: "[The mistake]",
        wrongPoints: ["[Why people do it]", "[What goes wrong]"],
        rightTitle: "[The better way]",
        rightPoints: ["[What to do]", "[What you gain]"],
      },
    },
    short: {
      say: "So remember: [your one-sentence takeaway]. If you keep only one thing from this video, keep that.",
      values: { kicker: "Remember", title: "[Your takeaway]", subtitle: "" },
    },
    end: {
      say: "Was that easy? Subscribe, and watch the next video.",
      values: { title: "Watch this next", subtitle: "One idea at a time, in plain words", subscribe: "Subscribe" },
    },
  },
  ar: {
    chapters: ["السؤال", "تخيل كده", "خطوة بخطوة", "الغلطة المشهورة", "الخلاصة"],
    question: {
      say: "عمرك سألت نفسك [سؤالك]؟ في الدقايق الجاية هتفهمها، حتى لو عمرك ما كتبت كود.",
      values: { kicker: "[موضوعك]", title: "[سؤالك]؟", subtitle: "من الصفر وبكلام بسيط" },
    },
    plan: {
      say: "الأول هنشوف مثال من حياتنا. بعدها هنعرف الموضوع بيحصل إزاي، خطوة بخطوة. وفي الآخر، غلطة ناس كتير بتقع فيها.",
      values: { title: "هتعرف إيه؟", lines: ["on: مثال من حياتنا", "on: بيحصل إزاي", "on: الغلطة المشهورة"] },
    },
    picture: {
      say: "تخيل كده [حاجة من حياتنا]. [احكي بيحصل فيها إيه، في جملتين قصيرين.]",
      values: { kicker: "تخيل كده", title: "[حاجة من حياتنا]", subtitle: "[هي إيه في التكنولوجيا]" },
    },
    chat: {
      say: "فلما حد يقولك [الكلمة الصعبة]، افتكر [المثال بتاعك]. هي دي كل الحكاية.",
      values: {
        title: "بكلام بسيط",
        lines: ["them: يعني إيه [الكلمة الصعبة]؟", "me: زي [المثال بتاعك]", "them: كده فهمت!"],
      },
    },
    steps: {
      say: "بتبدأ من [أول خطوة]. بعدها بتعدي على [الخطوة اللي في النص]، وبتخلص عند [آخر خطوة].",
      values: {
        stops: ["phone: [أول خطوة]", "server: [في النص]", "database: [آخر خطوة]"],
        request: "[إيه اللي بيتبعت]",
        response: "[إيه اللي بيرجع]",
      },
    },
    detail: {
      say: "أهم حتة هي اللي في النص. [اشرحها بمثال كمان، وواحدة واحدة.]",
      values: { kicker: "خطوة بخطوة", title: "[أهم خطوة]", subtitle: "[ليه مهمة]" },
    },
    mistake: {
      say: "ناس كتير [بتعمل الغلطة دي]، وساعتها [بيحصل كذا]. الأحسن إنك [تعمل كذا]، عشان [السبب].",
      values: {
        wrongTitle: "[الغلطة]",
        wrongPoints: ["[ليه الناس بتعملها]", "[إيه اللي بيبوظ]"],
        rightTitle: "[الصح]",
        rightPoints: ["[تعمل إيه]", "[هتكسب إيه]"],
      },
    },
    short: {
      say: "يبقى افتكر: [الخلاصة في جملة واحدة]. لو هتطلع من الفيديو بحاجة واحدة، خليها دي.",
      values: { kicker: "افتكر", title: "[الخلاصة]", subtitle: "" },
    },
    end: {
      say: "الفكرة وصلت؟ اشترك في القناة، وشوف الفيديو الجاي.",
      values: { title: "شوف الفيديو ده كمان", subtitle: "فكرة في كل مرة، بكلام بسيط", subscribe: "اشترك" },
    },
  },
};

/** A structure for a longer video. The same nine scenes in both languages. */
export function youtubeLesson(language: keyof typeof WORDS): Scene[] {
  const words = WORDS[language];
  const [question, picture, steps, mistake, short] = words.chapters;
  // Arabic reads from the right, so the presenter stands on the left there, after the words.
  const place = { "@presenter": { ...DEFAULT_STYLE, x: language === "ar" ? -1 : 0 } };
  const scene = (type: string, { say, values }: { say: string; values: Scene["values"] }, extra: Partial<Scene>) =>
    createScene(type, { ...spoken(say), seconds: 9, styles: place, ...extra, values: { ...values, ...extra.values } });
  return [
    scene("title", words.question, { chapter: question, sounds: [sound("Pop", 0.02, 0.3)] }),
    scene("phone", words.plan, { values: { screen: "settings" } }),
    scene("title", words.picture, { chapter: picture, sounds: [sound("Whoosh", 0, 0.25)] }),
    scene("phone", words.chat, { values: { screen: "chat" } }),
    scene("request-flow", words.steps, { chapter: steps, seconds: 10, sounds: [sound("Whoosh", 0, 0.25)] }),
    scene("title", words.detail, {}),
    scene("comparison", words.mistake, {
      chapter: mistake,
      seconds: 12,
      showPresenter: false,
      sounds: [sound("Pop", 0.04, 0.3), sound("Ding", 0.6, 0.3)],
    }),
    scene("title", words.short, { chapter: short, sounds: [sound("Success", 0.05, 0.3)] }),
    // Long enough for a viewer to pick the next video after the voice ends.
    scene("end-screen", words.end, { seconds: 12, pause: 7 }),
  ];
}

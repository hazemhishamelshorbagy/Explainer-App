import { createScene, DEFAULT_STYLE, type ItemStyle, type Layer, type Scene, type SceneSound } from "./project";
import { FOLLOW_PRESENTER, sound, spoken } from "./template-parts";

const INK = "#1f2a44";
const WHITE = "#ffffff";
const BLUE = "#2b3f8f";
const PURPLE = "#7c6bd6";
const CORAL = "#ef6f53";
const YELLOW = "#ffc94d";
const GREY = "#8a93a8";
const PALE = "#cfd6e6";
const SLATE = "#56607a";

const WORDS = {
  en: {
    say: [
      "Imagine you press Pay on your phone. Two seconds later, it's done. But what happened in those two seconds?",
      "Hi, I'm Hazem Hisham. I'm a senior frontend engineer, and I work in fintech. That's the technology behind your money.",
      "Think of an app as a shop. I build the front: everything you see, and everything you touch.",
      "I've done this for more than eight years, in Cairo and Riyadh, on apps used by more than a million people.",
      "I made this page to help people. I take fintech and software, and I explain them simply.",
      "Short videos, everyday examples, and no complicated words.",
      "Follow me, and let's see fintech from the inside.",
    ],
    seconds: [6.5, 8.5, 6, 6.5, 6.5, 4.5, 4],
    headline: "What happens in 2 seconds?",
    pay: "Pay",
    hello: "Hi, I'm",
    name: "Hazem Hisham",
    role: "Senior Frontend Engineer",
    field: "Fintech",
    front: ["The front", "What you see and touch"],
    back: ["The back room", "What you never see"],
    mine: "I build this",
    years: ["8+", "years in frontend"],
    places: ["Cairo", "Riyadh"],
    users: "1M+ users",
    comparison: {
      wrongTitle: "The usual way",
      wrongPoints: ["Hard words", "You feel lost"],
      rightTitle: "My way",
      rightPoints: ["A simple picture", "You get it"],
    },
    promises: ["Short videos", "Everyday examples", "No complicated words"],
    follow: { title: "Follow me", subtitle: "See fintech from the inside", button: "Follow", done: "Following" },
  },
  ar: {
    say: [
      "تخيل كده إنك دوست ادفع على موبايلك، وفي ثانيتين الفلوس اتدفعت. طب إيه اللي حصل في الثانيتين دول؟",
      "أنا حازم هشام، مهندس برمجيات، وشغلي في الفينتك، يعني التكنولوجيا اللي ورا الفلوس.",
      "تخيل التطبيق محل. أنا ببني الواجهة: كل حاجة بتشوفها، وكل حاجة بتدوس عليها.",
      "بعمل كده بقالي أكتر من تمن سنين، في القاهرة والرياض، على تطبيقات بيستخدمها أكتر من مليون شخص.",
      "عملت الصفحة دي عشان أفيد الناس، وأشرح الفينتك والسوفت وير ببساطة.",
      "فيديوهات قصيرة، وأمثلة من حياتنا، ومن غير كلام معقد.",
      "تابعني، وتعالى نشوف الفينتك من جوه.",
    ],
    seconds: [8.5, 7.5, 7.5, 8, 6, 5, 4],
    headline: "إيه اللي بيحصل في ثانيتين؟",
    pay: "ادفع",
    hello: "أهلاً، أنا",
    name: "حازم هشام",
    role: "مهندس برمجيات",
    field: "فينتك",
    front: ["الواجهة", "اللي بتشوفه وتدوس عليه"],
    back: ["المخزن", "اللي مش بتشوفه"],
    mine: "أنا ببني دي",
    years: ["+8", "سنين خبرة"],
    places: ["القاهرة", "الرياض"],
    users: "+1 مليون مستخدم",
    comparison: {
      wrongTitle: "الشرح المعتاد",
      wrongPoints: ["كلام صعب", "تحس إنك تايه"],
      rightTitle: "طريقتي",
      rightPoints: ["صورة بسيطة", "الفكرة توصل"],
    },
    promises: ["فيديوهات قصيرة", "أمثلة من حياتنا", "من غير كلام معقد"],
    follow: { title: "تابعني", subtitle: "نشوف الفينتك من جوه", button: "متابعة", done: "تمت المتابعة" },
  },
};

type Item = [layer: Layer, style: ItemStyle];

const place = (x: number, y: number, scale: number, color: string, more: Partial<ItemStyle> = {}): ItemStyle => ({
  ...DEFAULT_STYLE,
  x,
  y,
  scale,
  color,
  ...more,
});

const text = (words: string, style: ItemStyle): Item => [{ id: crypto.randomUUID(), kind: "text", text: words }, style];
const icon = (name: string, style: ItemStyle): Item => [{ id: crypto.randomUUID(), kind: "icon", icon: name }, style];
const card = (width: number, height: number, style: ItemStyle): Item => [
  { id: crypto.randomUUID(), kind: "shape", shape: "rectangle", width, height, filled: true },
  style,
];

/** A blank scene built from cards, icons and words. All of them can be moved in the editor. */
const built = (items: Item[], presenter: ItemStyle, sounds: SceneSound[]): Partial<Scene> => ({
  layers: items.map(([layer]) => layer),
  styles: {
    "@presenter": presenter,
    ...Object.fromEntries(items.map(([layer, style]) => [`layer.${layer.id}`, style])),
  },
  sounds,
});

/** The author's own introduction. Change the words in the editor to make it yours. */
export function whoIAm(language: keyof typeof WORDS): Scene[] {
  const words = WORDS[language];
  /** Arabic starts from the right, so what stands on the left in English stands on the right. */
  const side = language === "ar" ? -1 : 1;
  const corner: ItemStyle = { ...DEFAULT_STYLE, x: language === "ar" ? -1 : 0 };
  const scene = (index: number, type: string, more: Partial<Scene>) =>
    createScene(type, { ...spoken(words.say[index]), seconds: words.seconds[index], ...more });

  return [
    scene(0, "city", {
      sounds: [sound("Click", 0.25, 0.6), sound("Ding", 0.5, 0.3)],
      values: { headline: words.headline, from: "phone", to: "phone", ending: "glow", label: words.pay },
    }),
    scene(
      1,
      "blank",
      built(
        [
          text(words.hello, place(0, 60, 0.75, GREY)),
          text(words.name, place(0, 150, 1.55, INK)),
          text(words.role, place(0, 270, 0.8, WHITE, { background: BLUE, from: 0.35 })),
          text(words.field, place(0, 370, 0.8, INK, { background: YELLOW, from: 0.6 })),
        ],
        { ...FOLLOW_PRESENTER["@presenter"], scale: 1.35 },
        [sound("Pop", 0.02, 0.3), sound("Pop", 0.35, 0.25), sound("Pop", 0.6, 0.25)],
      ),
    ),
    scene(
      2,
      "blank",
      built(
        [
          card(900, 290, place(0, -300, 1, BLUE)),
          icon("phone", place(-320 * side, -300, 0.8, WHITE)),
          text(words.front[0], place(90 * side, -345, 1.05, WHITE)),
          text(words.front[1], place(90 * side, -255, 0.62, WHITE)),
          card(900, 190, place(0, -30, 1, PALE)),
          icon("server", place(-320 * side, -30, 0.55, GREY)),
          text(words.back[0], place(90 * side, -65, 0.75, SLATE)),
          text(words.back[1], place(90 * side, 5, 0.52, SLATE)),
          text(words.mine, place(270 * side, -165, 0.75, INK, { background: YELLOW, from: 0.4 })),
        ],
        corner,
        [sound("Pop", 0.02, 0.3), sound("Success", 0.4, 0.3)],
      ),
    ),
    scene(
      3,
      "blank",
      built(
        [
          text(words.years[0], place(0, -290, 4, BLUE)),
          text(words.years[1], place(0, -90, 1.05, INK)),
          text(words.places[0], place(-190 * side, 60, 0.85, INK, { background: YELLOW, from: 0.33 })),
          text(words.places[1], place(150 * side, 60, 0.85, WHITE, { background: PURPLE, from: 0.45 })),
          text(words.users, place(-130 * side, 185, 0.95, WHITE, { background: BLUE, from: 0.68 })),
        ],
        corner,
        [sound("Success", 0.03, 0.3), sound("Pop", 0.33, 0.25), sound("Pop", 0.45, 0.25), sound("Ding", 0.68, 0.3)],
      ),
    ),
    scene(4, "comparison", {
      showPresenter: false,
      sounds: [sound("Pop", 0.04, 0.3), sound("Ding", 0.6, 0.3)],
      values: words.comparison,
    }),
    scene(
      5,
      "blank",
      built(
        words.promises.flatMap((promise, index) => {
          const y = -330 + index * 170;
          const from = 0.04 + index * 0.28;
          return [
            card(860, 140, place(0, y, 1, WHITE, { from })),
            icon(
              ["clock", "heart", "idea"][index],
              place(-330 * side, y, 0.42, [PURPLE, CORAL, BLUE][index], { from }),
            ),
            text(promise, place(50 * side, y, 0.85, INK, { from })),
          ];
        }),
        corner,
        [sound("Pop", 0.04, 0.3), sound("Pop", 0.32, 0.3), sound("Pop", 0.6, 0.3)],
      ),
    ),
    scene(6, "follow", {
      sounds: [sound("Click", 0.5, 0.6), sound("Success", 0.53, 0.3)],
      styles: FOLLOW_PRESENTER,
      values: { ...words.follow, name: "Hazem Hisham - الفينتك من جوه" },
    }),
  ];
}

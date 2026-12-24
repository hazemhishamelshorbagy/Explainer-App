/**
 * Rewrites what a speech model misreads in Egyptian Arabic text: digits,
 * symbols, and English words. The caption keeps the text as you wrote it.
 */

const SMALL =
  "صفر واحد اتنين تلاتة أربعة خمسة ستة سبعة تمانية تسعة عشرة حداشر اتناشر تلتاشر أربعتاشر خمستاشر ستاشر سبعتاشر تمنتاشر تسعتاشر".split(
    " ",
  );
const TENS = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"];
const HUNDREDS = ["", "مية", "ميتين", "تلتمية", "ربعمية", "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية"];
/** Three to ten take a short form before thousands: تلات تلاف. */
const SHORT = ["", "", "", "تلات", "أربع", "خمس", "ست", "سبع", "تمن", "تسع", "عشر"];

/** Up to 99, as one group: ستة وعشرين. */
function underHundred(value: number): string {
  if (value < 20) return SMALL[value];
  const ones = value % 10;
  const tens = TENS[Math.floor(value / 10)];
  return ones ? `${SMALL[ones]} و${tens}` : tens;
}

/** Only the last group gets "and": ألفين ستة وعشرين, but ألفين وخمسة. */
function joinGroups(groups: string[]): string {
  const last = groups.at(-1) ?? "";
  if (groups.length < 2 || last.includes(" و")) return groups.join(" ");
  return `${groups.slice(0, -1).join(" ")} و${last}`;
}

export function numberToWords(value: number): string {
  if (value === 0) return SMALL[0];
  const groups: string[] = [];
  const millions = Math.floor(value / 1_000_000);
  const thousands = Math.floor(value / 1000) % 1000;
  const hundreds = Math.floor(value / 100) % 10;
  if (millions) groups.push(millions === 1 ? "مليون" : `${numberToWords(millions)} مليون`);
  if (thousands === 1) groups.push("ألف");
  else if (thousands === 2) groups.push("ألفين");
  else if (thousands >= 3 && thousands <= 10) groups.push(`${SHORT[thousands]} تلاف`);
  else if (thousands) groups.push(`${numberToWords(thousands)} ألف`);
  if (hundreds) groups.push(HUNDREDS[hundreds]);
  if (value % 100) groups.push(underHundred(value % 100));
  return joinGroups(groups);
}

const digitByDigit = (digits: string) => [...digits].map((digit) => SMALL[Number(digit)]).join(" ");

/** Phone numbers and codes are read digit by digit. */
const integerToWords = (digits: string) =>
  digits.length > 9 || (digits.length > 1 && digits.startsWith("0"))
    ? digitByDigit(digits)
    : numberToWords(Number(digits));

const LETTERS: Record<string, string> = Object.fromEntries(
  "إيه بي سي دي إي إف جي إتش آي جيه كيه إل إم إن أو بي كيو آر إس تي يو في دبليو إكس واي زد"
    .split(" ")
    .map((name, index) => [String.fromCharCode(65 + index), name]),
);

/** Words common in technical scripts. Add yours here, in lowercase. */
const ENGLISH: Record<string, string> = {
  api: "إيه بي آي",
  app: "آب",
  backend: "باك إند",
  bug: "باج",
  cache: "كاش",
  client: "كلاينت",
  cloud: "كلاود",
  code: "كود",
  data: "داتا",
  database: "داتابيز",
  deploy: "ديبلوي",
  frontend: "فرونت إند",
  gateway: "جيتواي",
  git: "جيت",
  github: "جيت هاب",
  javascript: "جافاسكريبت",
  json: "جيسون",
  login: "لوجين",
  online: "أونلاين",
  react: "رياكت",
  request: "ريكويست",
  requests: "ريكويستس",
  response: "ريسبونس",
  server: "سيرفر",
  servers: "سيرفرز",
  sql: "إس كيو إل",
  token: "توكن",
  typescript: "تايب سكريبت",
  user: "يوزر",
  video: "فيديو",
  web: "ويب",
};

function englishToArabic(word: string): string {
  const known = ENGLISH[word.toLowerCase()];
  if (known) return known;
  const isAcronym = /^[A-Z]{2,5}$/.test(word);
  return isAcronym ? [...word].map((letter) => LETTERS[letter]).join(" ") : word;
}

const NUMBER = String.raw`\d+(?:,\d{3})*(?:\.\d+)?`;
const CURRENCIES: Record<string, string> = { $: "دولار", "€": "يورو", "£": "جنيه" };

export function toSpokenArabic(text: string): string {
  return (
    text
      .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
      .replace(/٫/g, ".")
      .replace(/٬/g, ",")
      .replace(/٪/g, "%")
      .replace(
        new RegExp(`([$€£])\\s?(${NUMBER})`, "g"),
        (_, sign: string, amount: string) => `${amount} ${CURRENCIES[sign]}`,
      )
      .replace(
        new RegExp(`(${NUMBER})\\s?([$€£])`, "g"),
        (_, amount: string, sign: string) => `${amount} ${CURRENCIES[sign]}`,
      )
      .replace(new RegExp(`(${NUMBER})\\s?%`, "g"), "$1 في المية")
      .replace(new RegExp(`(?<![A-Za-z\\d])${NUMBER}(?![A-Za-z\\d])`, "g"), (found) => {
        const [whole, fraction] = found.replaceAll(",", "").split(".");
        return fraction ? `${integerToWords(whole)} فاصلة ${integerToWords(fraction)}` : integerToWords(whole);
      })
      .replace(/[A-Za-z]+/g, englishToArabic)
      // "الـ server" is one word when spoken.
      .replace(/(?<=^|[^\p{L}])([وفبك]?ال|لل)ـ+\s*(?=\p{L})/gu, "$1")
  );
}

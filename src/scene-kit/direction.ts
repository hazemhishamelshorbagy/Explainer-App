/** Right to left when the first letter is Arabic, like `dir="auto"` decides it. */
export const textDirection = (text: string): "rtl" | "ltr" =>
  /^[^\p{L}]*\p{Script=Arabic}/u.test(text) ? "rtl" : "ltr";

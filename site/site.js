// Moves only for people who haven't asked their device for less motion.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (const video of document.querySelectorAll("[data-loop]")) video.play().catch(() => {});
}

const size = document.getElementById("size");
for (const input of document.querySelectorAll('[name="size"]')) {
  input.addEventListener("change", () => {
    size.src = `img/size-${input.value}.webp`;
  });
}

const FPS = 30;
const flip = document.getElementById("flip");
const scrub = document.getElementById("scrub");
const page = document.getElementById("page");
scrub.addEventListener("input", () => {
  const picture = Number(scrub.value);
  page.textContent = `Picture ${picture + 1} of ${Number(scrub.max) + 1}`;
  flip.currentTime = (picture + 0.5) / FPS;
});

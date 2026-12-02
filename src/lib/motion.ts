import { gsap } from "gsap";

/**
 * Motion helpers. Every animation goes through here so that prefers-reduced-motion is honoured
 * in one place. No matchMedia (tests, old webviews) is treated as "reduced": nothing animates.
 */
export function reducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Done = () => void;

/** Fade + lift + scale in. */
export function enter(el: Element | null, opts: { y?: number; scale?: number; duration?: number } = {}): void {
  if (!el || reducedMotion()) return;
  gsap.fromTo(
    el,
    { autoAlpha: 0, y: opts.y ?? 8, scale: opts.scale ?? 0.98 },
    { autoAlpha: 1, y: 0, scale: 1, duration: opts.duration ?? 0.18, ease: "power2.out", clearProps: "transform,opacity,visibility" },
  );
}

/** Fade out, then call `done` (immediately when motion is reduced). */
export function leave(el: Element | null, done: Done, opts: { duration?: number } = {}): void {
  if (!el || reducedMotion()) return done();
  gsap.to(el, { autoAlpha: 0, y: 6, scale: 0.98, duration: opts.duration ?? 0.12, ease: "power1.in", onComplete: done });
}

/** Backdrop fade. */
export function fade(el: Element | null, to: 0 | 1): void {
  if (!el || reducedMotion()) return;
  gsap.to(el, { autoAlpha: to, duration: 0.15, ease: "none" });
}

/** Small tick pop for checkboxes. */
export function pop(el: Element | null): void {
  if (!el || reducedMotion()) return;
  gsap.fromTo(el, { scale: 0.7 }, { scale: 1, duration: 0.28, ease: "back.out(2.4)", clearProps: "transform" });
}

/** Slide a freshly added row in. */
export function slideIn(el: Element | null): void {
  if (!el || reducedMotion()) return;
  gsap.from(el, { autoAlpha: 0, y: -6, duration: 0.2, ease: "power2.out", clearProps: "transform,opacity,visibility" });
}

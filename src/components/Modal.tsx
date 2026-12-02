import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { enter, fade, leave } from "../lib/motion";
import "../styles/modal.css";

const GuardCtx = createContext<(g: boolean) => void>(() => {});
/** While `dirty`, a click on the backdrop no longer closes the modal (Escape and the buttons still do). */
export function useModalGuard(dirty: boolean): void {
  const set = useContext(GuardCtx);
  useEffect(() => {
    set(dirty);
    return () => set(false);
  }, [dirty, set]);
}

const CloseCtx = createContext<() => void>(() => {});
/** Closes the surrounding modal with its exit animation. */
export const useModalClose = () => useContext(CloseCtx);

const FOCUSABLE = 'input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex="-1"])';

export default function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const card = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const guard = useRef(false);
  const setGuard = useRef((g: boolean) => {
    guard.current = g;
  }).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const close = useRef(() => {
    if (closing.current) return;
    closing.current = true;
    fade(backdrop.current, 0);
    leave(card.current, () => onCloseRef.current());
  }).current;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    enter(card.current);
    fade(backdrop.current, 1);
    const first = card.current?.querySelector<HTMLElement>("[data-autofocus]") ?? card.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();
    return () => before?.focus?.();
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      card.current?.querySelector("form")?.requestSubmit();
    } else if (e.key === "Tab") {
      const els = [...(card.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      if (els.length === 0) return;
      const at = els.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && at <= 0) {
        e.preventDefault();
        els[els.length - 1].focus();
      } else if (!e.shiftKey && at === els.length - 1) {
        e.preventDefault();
        els[0].focus();
      }
    }
  };

  return createPortal(
    <CloseCtx.Provider value={close}>
      <GuardCtx.Provider value={setGuard}>
      <div className="modal-backdrop" ref={backdrop} onMouseDown={(e) => e.target === e.currentTarget && !guard.current && close()} onKeyDown={onKeyDown}>
        <div className={`modal${wide ? " wide" : ""}`} ref={card} role="dialog" aria-modal="true" aria-label={title}>
          {children}
        </div>
      </div>
      </GuardCtx.Provider>
    </CloseCtx.Provider>,
    document.body,
  );
}

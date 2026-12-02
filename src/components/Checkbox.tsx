import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { pop, reducedMotion } from "../lib/motion";

/** Round checkbox: an account-coloured ring when empty, a filled disc with a drawn tick when done. */
export default function Checkbox({
  checked,
  onChange,
  disabled,
  label,
  color,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
  color?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const tick = useRef<SVGPathElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!checked || reducedMotion()) return;
    pop(box.current);
    if (tick.current) gsap.fromTo(tick.current, { strokeDashoffset: 14 }, { strokeDashoffset: 0, duration: 0.25, ease: "power2.out", clearProps: "strokeDashoffset" });
  }, [checked]);
  return (
    <span className="check" ref={box} style={color ? ({ "--check-color": color } as React.CSSProperties) : undefined}>
      <input type="checkbox" checked={checked} disabled={disabled} aria-label={label} onChange={onChange} />
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path ref={tick} d="M4.2 8.4l2.5 2.5 5-5.6" />
      </svg>
    </span>
  );
}

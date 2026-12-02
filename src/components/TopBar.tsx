import { useEffect } from "react";
import { useUi } from "../store/ui";
import "../styles/topbar.css";

export default function TopBar() {
  const open = useUi((s) => s.open);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        if (!useUi.getState().modal) open({ kind: "newTask" });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true"><i /></span>
        TaskRows
      </div>
      <span className="spacer" />
      <button type="button" className="btn" onClick={() => open({ kind: "newList" })}>
        + New list
      </button>
      <button type="button" className="btn primary" onClick={() => open({ kind: "newTask" })}>
        + New task <span className="kbd">Ctrl N</span>
      </button>
    </header>
  );
}

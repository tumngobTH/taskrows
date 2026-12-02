import { useEffect } from "react";
import { useUi } from "../store/ui";
import { useTaskStore } from "../store/store";
import { NO_PROJECT, usedValues } from "../fields/fields";
import "../styles/topbar.css";

export default function TopBar() {
  const open = useUi((s) => s.open);
  const fields = useTaskStore((s) => s.fields);
  const filter = useUi((s) => s.projectFilter);
  const setFilter = useUi((s) => s.setProjectFilter);
  const grouped = useUi((s) => s.groupByProject);
  const setGrouped = useUi((s) => s.setGroupByProject);
  const projects = usedValues(fields, "project");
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
      {(projects.length > 0 || filter !== null) && (
        <>
          <label className="filter">
            <span className="hint">Project</span>
            <select className="field-input" aria-label="Filter by project" value={filter ?? ""} onChange={(e) => setFilter(e.target.value === "" ? null : e.target.value)}>
              <option value="">All</option>
              {projects.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
              <option value={NO_PROJECT}>No project</option>
              {filter !== null && filter !== NO_PROJECT && !projects.some((p) => p.toLocaleLowerCase() === filter.toLocaleLowerCase()) && (
                <option value={filter}>{filter}</option>
              )}
            </select>
          </label>
          <button type="button" className="btn" aria-pressed={grouped} onClick={() => setGrouped(!grouped)}>
            Group by project
          </button>
        </>
      )}
      <button type="button" className="btn" onClick={() => open({ kind: "newList" })}>
        + New list
      </button>
      <button type="button" className="btn primary" onClick={() => open({ kind: "newTask" })}>
        + New task <span className="kbd">Ctrl N</span>
      </button>
    </header>
  );
}

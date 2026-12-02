import { useEffect, useMemo, useRef } from "react";
import { useUi } from "../store/ui";
import { useTaskStore } from "../store/store";
import { NO_ASSIGNEE, NO_PROJECT, usedValues } from "../fields/fields";
import { applyFilters, isFiltering } from "../lib/filter";
import { splitCompleted } from "../sync/merge";
import "../styles/topbar.css";

const sameName = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

export default function TopBar() {
  const open = useUi((s) => s.open);
  const fields = useTaskStore((s) => s.fields);
  const tasks = useTaskStore((s) => s.tasks);
  const filter = useUi((s) => s.projectFilter);
  const setFilter = useUi((s) => s.setProjectFilter);
  const aFilter = useUi((s) => s.assigneeFilter);
  const setAFilter = useUi((s) => s.setAssigneeFilter);
  const query = useUi((s) => s.query);
  const setQuery = useUi((s) => s.setQuery);
  const grouped = useUi((s) => s.groupByProject);
  const setGrouped = useUi((s) => s.setGroupByProject);
  const projects = usedValues(fields, "project");
  const assignees = usedValues(fields, "assignee");
  const searchRef = useRef<HTMLInputElement>(null);
  const active = isFiltering({ project: filter, assignee: aFilter, query });

  // Number of tasks (open and completed) that pass all filters, over every list.
  const found = useMemo(() => {
    if (!active) return 0;
    const byList = new Map<string, typeof tasks[string][]>();
    for (const t of Object.values(tasks)) {
      if (t.deleted) continue;
      const k = `${t.accountId}:${t.listId}`;
      byList.set(k, [...(byList.get(k) ?? []), t]);
    }
    let n = 0;
    for (const list of byList.values()) {
      const s = splitCompleted(list);
      const r = applyFilters(s.open, s.done, fields, { project: filter, assignee: aFilter, query });
      n += r.open.length + r.done.length;
    }
    return n;
  }, [active, tasks, fields, filter, aFilter, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "n") {
        e.preventDefault();
        if (!useUi.getState().modal) open({ kind: "newTask" });
      } else if (k === "f") {
        e.preventDefault();
        if (!useUi.getState().modal) searchRef.current?.focus();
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
      <div className="search">
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>
        <input
          ref={searchRef}
          type="search"
          aria-label="Search tasks"
          placeholder="Search tasks  (Ctrl F)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setQuery("");
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        {query && (
          <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => { setQuery(""); searchRef.current?.focus(); }}>✕</button>
        )}
      </div>
      <span className="spacer" />
      {active && (
        <span className="found" role="status">
          {found} found
          <button type="button" className="link-btn" onClick={() => { setQuery(""); setFilter(null); setAFilter(null); }}>Clear all</button>
        </span>
      )}
      <label className="filter">
        <select className="field-input" aria-label="Filter by assignee" value={aFilter ?? ""} onChange={(e) => setAFilter(e.target.value === "" ? null : e.target.value)}>
          <option value="">Any assignee</option>
          {assignees.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
          <option value={NO_ASSIGNEE}>Unassigned</option>
          {aFilter !== null && aFilter !== NO_ASSIGNEE && !assignees.some((a) => sameName(a, aFilter)) && <option value={aFilter}>{aFilter}</option>}
        </select>
      </label>
      <label className="filter">
        <select className="field-input" aria-label="Filter by project" value={filter ?? ""} onChange={(e) => setFilter(e.target.value === "" ? null : e.target.value)}>
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
          <option value={NO_PROJECT}>No project</option>
          {filter !== null && filter !== NO_PROJECT && !projects.some((p) => sameName(p, filter)) && <option value={filter}>{filter}</option>}
        </select>
      </label>
      <button type="button" className="btn" aria-pressed={grouped} title="Group tasks by project" onClick={() => setGrouped(!grouped)}>
        Group
      </button>
      <button type="button" className="btn" onClick={() => open({ kind: "newList" })}>
        + New list
      </button>
      <button type="button" className="btn primary" onClick={() => open({ kind: "newTask" })}>
        + New task <span className="kbd">Ctrl N</span>
      </button>
    </header>
  );
}

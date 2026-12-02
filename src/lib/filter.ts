import { matchesAssignee, matchesProject, type FieldsFile } from "../fields/fields";
import { taskKey } from "./ids";
import type { Task } from "../types";

export interface Filters {
  project: string | null;
  assignee: string | null;
  query: string;
}

export const isFiltering = (f: Filters) => f.project !== null || f.assignee !== null || f.query.trim() !== "";

/** Case-insensitive substring match on title, notes, project and assignee. */
function textMatch(t: Task, fields: FieldsFile, q: string): boolean {
  if (q === "") return true;
  const v = fields.tasks[taskKey(t.accountId, t.id)];
  return [t.title, t.notes, v?.project, v?.assignee].some((s) => (s ?? "").toLocaleLowerCase().includes(q));
}

/**
 * Filters the tasks of ONE list. A top-level task stays when it passes the project and assignee filters
 * and it or one of its subtasks matches the search; its subtasks then follow it (all of them when the
 * parent itself matches the search, else only the matching ones).
 */
export function applyFilters(open: Task[], done: Task[], fields: FieldsFile, f: Filters): { open: Task[]; done: Task[] } {
  if (!isFiltering(f)) return { open, done };
  const q = f.query.trim().toLocaleLowerCase();
  const own = (t: Task) => {
    const k = taskKey(t.accountId, t.id);
    return matchesProject(fields, k, f.project) && matchesAssignee(fields, k, f.assignee);
  };
  const ids = new Set(open.map((t) => t.id));
  const isTop = (t: Task) => !t.parent || !ids.has(t.parent);
  const kids = (id: string) => open.filter((t) => t.parent === id);
  const tops = new Set<string>();
  for (const t of open) {
    if (isTop(t) && own(t) && (textMatch(t, fields, q) || kids(t.id).some((c) => textMatch(c, fields, q)))) tops.add(t.id);
  }
  const keep = open.filter((t) => {
    if (tops.has(t.id)) return true;
    if (t.parent === undefined || !tops.has(t.parent)) return false;
    const parent = open.find((p) => p.id === t.parent)!;
    return textMatch(parent, fields, q) || textMatch(t, fields, q);
  });
  return { open: keep, done: done.filter((t) => own(t) && textMatch(t, fields, q)) };
}

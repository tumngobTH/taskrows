import type { TaskKey } from "../types";

/**
 * Local-only custom fields. Google Tasks has no custom fields, so Assignee and Project live in
 * fields.json beside settings.json, keyed by `${accountId}:${taskId}` (the same key as the task map).
 */
export interface FieldValues {
  assignee?: string;
  project?: string;
}
export interface FieldsFile {
  version: 1;
  tasks: Record<TaskKey, FieldValues>;
}

export const emptyFields = (): FieldsFile => ({ version: 1, tasks: {} });

const clean = (v: string | undefined): string | undefined => {
  const t = (v ?? "").trim().replace(/\s+/g, " ");
  return t === "" ? undefined : t;
};

/** Normalises whatever was read from disk; anything unusable becomes an empty file. */
export function parseFields(raw: unknown): FieldsFile {
  const out = emptyFields();
  if (!raw || typeof raw !== "object") return out;
  const tasks = (raw as { tasks?: unknown }).tasks;
  if (!tasks || typeof tasks !== "object") return out;
  for (const [k, v] of Object.entries(tasks as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const e = normalise(v as FieldValues);
    if (e) out.tasks[k] = e;
  }
  return out;
}

function normalise(v: FieldValues): FieldValues | undefined {
  const assignee = clean(typeof v.assignee === "string" ? v.assignee : undefined);
  const project = clean(typeof v.project === "string" ? v.project : undefined);
  if (!assignee && !project) return undefined;
  const e: FieldValues = {};
  if (assignee) e.assignee = assignee;
  if (project) e.project = project;
  return e;
}

/** Replaces both fields of a task; empty values remove the entry. Returns the same object when nothing changed. */
export function setTaskFields(f: FieldsFile, key: TaskKey, values: FieldValues): FieldsFile {
  const next = normalise(values);
  const cur = f.tasks[key];
  if (cur?.assignee === next?.assignee && cur?.project === next?.project) return f;
  const tasks = { ...f.tasks };
  if (next) tasks[key] = next;
  else delete tasks[key];
  return { ...f, tasks };
}

/** Moves an entry to a new key (a task that got a new id, e.g. after a transfer between accounts). */
export function rekey(f: FieldsFile, from: TaskKey, to: TaskKey): FieldsFile {
  const e = f.tasks[from];
  if (!e || from === to) return f;
  const tasks = { ...f.tasks, [to]: e };
  delete tasks[from];
  return { ...f, tasks };
}

export function dropFields(f: FieldsFile, keys: TaskKey[]): FieldsFile {
  if (!keys.some((k) => k in f.tasks)) return f;
  const tasks = { ...f.tasks };
  for (const k of keys) delete tasks[k];
  return { ...f, tasks };
}

const same = (a: string | undefined, b: string | undefined) => (a ?? "").toLocaleLowerCase() === (b ?? "").toLocaleLowerCase();

/** Distinct values in use (case-insensitive, first spelling wins), sorted: the autocomplete lists. */
export function usedValues(f: FieldsFile, field: keyof FieldValues): string[] {
  const out: string[] = [];
  for (const e of Object.values(f.tasks)) {
    const v = e[field];
    if (v && !out.some((o) => same(o, v))) out.push(v);
  }
  return out.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

export const NO_PROJECT = "\u0000none";

/** `filter`: null = everything, NO_PROJECT = tasks without a project, else that project (case-insensitive). */
export function matchesProject(f: FieldsFile, key: TaskKey, filter: string | null): boolean {
  if (filter === null) return true;
  const p = f.tasks[key]?.project;
  if (filter === NO_PROJECT) return !p;
  return !!p && same(p, filter);
}

/** Stable hue 0-359 from a name, so a project keeps its colour everywhere. */
export function hueOf(name: string): number {
  let h = 0;
  for (const ch of name.toLocaleLowerCase()) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return h;
}

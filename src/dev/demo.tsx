/**
 * Dev-only page (`npm run dev`, then open /demo.html): the real UI over an in-memory fake of the
 * Google Tasks API with sample data, so the app can be viewed and screenshotted without signing in.
 * Not part of the production build (vite build only bundles index.html).
 */
import React from "react";
import ReactDOM from "react-dom/client";
import App from "../App";
import { createTaskStore, setAppStore } from "../store/store";
import { applySettings } from "../app/applySettings";
import type { TasksApi } from "../api/tasksApi";
import type { SyncEngine } from "../sync/syncEngine";
import type { Account, Task, TaskList } from "../types";
import "../styles/global.css";
import "../styles/controls.css";

const day = (n: number) => new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + n)).toISOString();
const accounts: Account[] = [
  { id: "acc1", email: "kim@example.com", color: "#5b6cff", needsReauth: false },
  { id: "acc2", email: "work@example.com", color: "#e8590c", needsReauth: false },
];
const lists: TaskList[] = [
  ["acc1", "l1", "Today"], ["acc1", "l2", "Home"], ["acc1", "l3", "Shopping"],
  ["acc2", "l4", "Work"], ["acc2", "l5", "Home"], ["acc2", "l6", "Ideas"],
].map(([accountId, id, title]) => ({ accountId, id, title, updated: day(0) }));
let n = 0;
const T = (accountId: string, listId: string, title: string, extra: Partial<Task> = {}): Task => ({
  accountId, listId, id: `t${++n}`, title, status: "needsAction", updated: day(0), position: String(n).padStart(20, "0"), ...extra,
});
const t1 = T("acc1", "l1", "Prepare the weekly review");
const seed: Task[] = [
  T("acc1", "l1", "Reply to Anna about the venue", { due: day(-1), notes: "Ask about parking too." }),
  t1,
  T("acc1", "l1", "Book dentist", { due: day(0) }),
  T("acc1", "l1", "Pay electricity bill", { due: day(3) }),
  T("acc1", "l1", "Send invoice to Studio North", { status: "completed", completed: day(-1) }),
  T("acc1", "l2", "Fix the bathroom tap", { due: day(5) }),
  T("acc1", "l2", "Water the plants"),
  T("acc1", "l3", "Oat milk"), T("acc1", "l3", "Coffee beans"), T("acc1", "l3", "Dishwasher tablets"),
  T("acc2", "l4", "Draft Q1 roadmap", { due: day(2) }),
  T("acc2", "l4", "Review pull requests"),
  T("acc2", "l4", "Prepare onboarding doc"),
  T("acc2", "l5", "Renew passport", { due: day(20) }),
  T("acc2", "l6", "Try a kanban view for notes"),
  T("acc2", "l6", "Weekly digest email"),
];
seed.push(T("acc1", "l1", "Collect last week's notes", { parent: t1.id }), T("acc1", "l1", "List open questions", { parent: t1.id }));
const db = new Map(seed.map((t) => [t.id, t]));

const fake = {
  async listTaskLists(a: string) { return lists.filter((l) => l.accountId === a); },
  async listTasks(a: string, l: string) { return [...db.values()].filter((t) => t.accountId === a && t.listId === l); },
  async insertTask(a: string, l: string, body: Partial<Task>, opts: { parent?: string } = {}) {
    const t = T(a, l, body.title ?? "", { ...body, parent: opts.parent });
    db.set(t.id, t); return t;
  },
  async patchTask(_a: string, _l: string, id: string, patch: Partial<Task>) {
    const t = { ...db.get(id)!, ...patch }; for (const k of Object.keys(t) as (keyof Task)[]) if (t[k] === null) delete t[k];
    db.set(id, t); return t;
  },
  async deleteTask(_a: string, _l: string, id: string) { db.delete(id); },
  async moveTask(_a: string, l: string, id: string, o: { destinationTasklist?: string }) {
    const t = { ...db.get(id)!, listId: o.destinationTasklist ?? l }; db.set(id, t); return t;
  },
  async createTaskList(a: string, title: string) {
    const list: TaskList = { accountId: a, id: `l${++n}`, title, updated: day(0) }; lists.push(list); return list;
  },
} as unknown as TasksApi;

const store = createTaskStore({
  api: fake,
  persist: { saveLayout: async () => {}, saveCache: async () => {}, saveAccounts: async () => {}, saveSettings: async () => {}, saveFields: async () => {}, loadFields: async () => ({ version: 1, tasks: {} }) } as never,
});
setAppStore(store);
const theme = new URLSearchParams(location.search).get("theme");
store.getState().hydrate(null, null, theme ? ({ theme } as never) : null, accounts);
store.getState().setLists("acc1", lists.filter((l) => l.accountId === "acc1"));
store.getState().setLists("acc2", lists.filter((l) => l.accountId === "acc2"));
for (const l of lists) store.getState().applyListTasks(`${l.accountId}:${l.id}`, seed.filter((t) => t.accountId === l.accountId && t.listId === l.id), true);
const setF = (title: string, v: { project?: string; assignee?: string }) => {
  const t = seed.find((x) => x.title === title);
  if (t) store.getState().setTaskFields(`${t.accountId}:${t.id}`, v);
};
setF("Reply to Anna about the venue", { project: "Offsite", assignee: "Kim" });
setF("Book dentist", { project: "Health" });
setF("Draft Q1 roadmap", { project: "Planning", assignee: "Ann Lee" });
setF("Review pull requests", { project: "Planning", assignee: "Bob" });
setF("Prepare the weekly review", { project: "Planning" });
store.setState({ writesEnabled: true, sync: { phase: "idle", backoffMs: 0, lastSyncAt: Date.now() } });
applySettings(store.getState().settings);
const engine = { syncNow: async () => {}, pause() {}, resume() {}, start: async () => {}, stop() {} } as unknown as SyncEngine;
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App store={store} engine={engine} />
  </React.StrictMode>,
);

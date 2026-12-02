import { create } from "zustand";
import type { ListKey, TaskKey } from "../types";

export type ModalState =
  | { kind: "newTask"; listKey?: ListKey }
  | { kind: "task"; taskKey: TaskKey }
  | { kind: "newList" }
  | null;

interface Ui {
  modal: ModalState;
  open(m: Exclude<ModalState, null>): void;
  close(): void;
  /** null = all tasks, NO_PROJECT = tasks without a project, else a project name. */
  projectFilter: string | null;
  setProjectFilter(p: string | null): void;
  /** null = anyone, NO_ASSIGNEE = unassigned tasks, else a name. Combines with the project filter. */
  assigneeFilter: string | null;
  setAssigneeFilter(a: string | null): void;
  /** Search text (not remembered across restarts). */
  query: string;
  setQuery(q: string): void;
  groupByProject: boolean;
  setGroupByProject(g: boolean): void;
}

const store = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* storage unavailable */
    }
  },
};

/** View state (open modal, project filter, grouping). Never synced; the filter and grouping survive restarts via localStorage. */
export const useUi = create<Ui>()((set) => ({
  modal: null,
  open: (modal) => set({ modal }),
  close: () => set({ modal: null }),
  projectFilter: store.get("taskrows.projectFilter"),
  setProjectFilter: (p) => {
    store.set("taskrows.projectFilter", p);
    set({ projectFilter: p });
  },
  assigneeFilter: store.get("taskrows.assigneeFilter"),
  setAssigneeFilter: (a) => {
    store.set("taskrows.assigneeFilter", a);
    set({ assigneeFilter: a });
  },
  query: "",
  setQuery: (query) => set({ query }),
  groupByProject: store.get("taskrows.groupByProject") === "1",
  setGroupByProject: (g) => {
    store.set("taskrows.groupByProject", g ? "1" : null);
    set({ groupByProject: g });
  },
}));

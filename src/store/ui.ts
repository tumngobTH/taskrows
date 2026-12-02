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
}

/** Which modal is showing. Kept apart from the task store: it is view state, never persisted. */
export const useUi = create<Ui>()((set) => ({
  modal: null,
  open: (modal) => set({ modal }),
  close: () => set({ modal: null }),
}));

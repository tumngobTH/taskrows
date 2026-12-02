import { listKey, normaliseName } from "./ids";
import type { AccountId, ListKey, TaskList } from "../types";

const LAST = "taskrows.lastTarget";

export function listsOfAccount(lists: Record<ListKey, TaskList>, accountId: AccountId): TaskList[] {
  return Object.values(lists)
    .filter((l) => l.accountId === accountId)
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }));
}

/** Same-named list in another account, else the first list of that account. */
export function sameNameOrFirst(lists: Record<ListKey, TaskList>, from: TaskList | undefined, accountId: AccountId): TaskList | undefined {
  const own = listsOfAccount(lists, accountId);
  return (from && own.find((l) => normaliseName(l.title) === normaliseName(from.title))) || own[0];
}

export function rememberTarget(k: ListKey): void {
  try {
    localStorage.setItem(LAST, k);
  } catch {
    /* storage unavailable */
  }
}

/** The list used last time if it still exists, else the first list of the first account. */
export function defaultTarget(lists: Record<ListKey, TaskList>, accountIds: AccountId[]): ListKey | undefined {
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST);
  } catch {
    /* storage unavailable */
  }
  if (last && lists[last]) return last;
  for (const a of accountIds) {
    const first = listsOfAccount(lists, a)[0];
    if (first) return listKey(first.accountId, first.id);
  }
  return undefined;
}

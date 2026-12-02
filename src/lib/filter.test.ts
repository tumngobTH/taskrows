import { describe, it, expect } from "vitest";
import { applyFilters, isFiltering } from "./filter";
import { setTaskFields, emptyFields } from "../fields/fields";
import type { Task } from "../types";

const t = (id: string, title: string, extra: Partial<Task> = {}): Task => ({
  accountId: "a", listId: "l", id, title, status: "needsAction", updated: "", position: id, ...extra,
});
const none = { project: null, assignee: null, query: "" };
const ids = (ts: Task[]) => ts.map((x) => x.id);

describe("applyFilters", () => {
  const open = [t("1", "Buy milk", { notes: "oat drink" }), t("2", "Call plumber"), t("3", "Oat", { parent: "1" }), t("4", "Soy", { parent: "1" })];
  const done = [t("5", "Milk done", { status: "completed" })];
  let fields = setTaskFields(emptyFields(), "a:2", { project: "Home", assignee: "Ann" });

  it("does nothing without filters", () => {
    expect(isFiltering(none)).toBe(false);
    const r = applyFilters(open, done, fields, none);
    expect(r.open).toBe(open);
    expect(r.done).toBe(done);
  });

  it("searches title, notes, project and assignee, case-insensitively", () => {
    expect(ids(applyFilters(open, done, fields, { ...none, query: "PLUMB" }).open)).toEqual(["2"]);
    expect(ids(applyFilters(open, done, fields, { ...none, query: "oat drink" }).open)).toEqual(["1", "3", "4"]);
    expect(ids(applyFilters(open, done, fields, { ...none, query: "home" }).open)).toEqual(["2"]);
    expect(ids(applyFilters(open, done, fields, { ...none, query: "ann" }).open)).toEqual(["2"]);
    expect(ids(applyFilters(open, done, fields, { ...none, query: "milk" }).done)).toEqual(["5"]);
  });

  it("keeps a parent whose subtask matches, showing only the matching subtasks", () => {
    expect(ids(applyFilters(open, done, fields, { ...none, query: "soy" }).open)).toEqual(["1", "4"]);
  });

  it("combines search with project and assignee", () => {
    expect(ids(applyFilters(open, done, fields, { project: "home", assignee: null, query: "call" }).open)).toEqual(["2"]);
    expect(ids(applyFilters(open, done, fields, { project: "Work", assignee: null, query: "call" }).open)).toEqual([]);
    fields = setTaskFields(fields, "a:1", { assignee: "Ann" });
    expect(ids(applyFilters(open, done, fields, { project: null, assignee: "ann", query: "" }).open)).toEqual(["1", "2", "3", "4"]);
  });

  it("matches Thai text", () => {
    const th = [t("9", "ส่งใบวางบิล")];
    expect(ids(applyFilters(th, [], emptyFields(), { ...none, query: "วางบิล" }).open)).toEqual(["9"]);
    expect(ids(applyFilters(th, [], emptyFields(), { ...none, query: "ไม่มี" }).open)).toEqual([]);
  });
});

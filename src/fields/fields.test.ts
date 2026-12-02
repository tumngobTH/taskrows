import { describe, it, expect } from "vitest";
import { dropFields, emptyFields, hueOf, matchesProject, NO_PROJECT, parseFields, rekey, setTaskFields, usedValues } from "./fields";

describe("fields", () => {
  it("setTaskFields trims, drops empties, and returns the same object when unchanged", () => {
    const f0 = emptyFields();
    const f1 = setTaskFields(f0, "a:1", { assignee: "  Ann ", project: " Web   site " });
    expect(f1.tasks["a:1"]).toEqual({ assignee: "Ann", project: "Web site" });
    expect(setTaskFields(f1, "a:1", { assignee: "Ann", project: "Web site" })).toBe(f1);
    expect(setTaskFields(f1, "a:1", { assignee: "", project: "  " }).tasks).toEqual({});
    expect(setTaskFields(f0, "a:2", {})).toBe(f0);
  });

  it("rekey moves the entry; dropFields removes", () => {
    const f = setTaskFields(emptyFields(), "a:1", { project: "P" });
    const g = rekey(f, "a:1", "b:9");
    expect(g.tasks).toEqual({ "b:9": { project: "P" } });
    expect(rekey(g, "a:1", "b:2")).toBe(g);
    expect(dropFields(g, ["b:9"]).tasks).toEqual({});
    expect(dropFields(g, ["zzz"])).toBe(g);
  });

  it("usedValues is distinct, case-insensitive and sorted", () => {
    let f = setTaskFields(emptyFields(), "a:1", { project: "web" });
    f = setTaskFields(f, "a:2", { project: "Web", assignee: "Bob" });
    f = setTaskFields(f, "a:3", { project: "Home", assignee: "ann" });
    expect(usedValues(f, "project")).toEqual(["Home", "web"]);
    expect(usedValues(f, "assignee")).toEqual(["ann", "Bob"]);
  });

  it("matchesProject handles all, none and a named project", () => {
    const f = setTaskFields(emptyFields(), "a:1", { project: "Web" });
    expect(matchesProject(f, "a:1", null)).toBe(true);
    expect(matchesProject(f, "a:1", "web")).toBe(true);
    expect(matchesProject(f, "a:1", "Home")).toBe(false);
    expect(matchesProject(f, "a:1", NO_PROJECT)).toBe(false);
    expect(matchesProject(f, "a:2", NO_PROJECT)).toBe(true);
    expect(matchesProject(f, "a:2", "Web")).toBe(false);
  });

  it("parseFields survives junk and keeps good entries", () => {
    expect(parseFields(null)).toEqual(emptyFields());
    expect(parseFields({ tasks: "x" })).toEqual(emptyFields());
    expect(parseFields({ tasks: { "a:1": { project: " P ", assignee: 5 }, "a:2": 1, "a:3": {} } }).tasks).toEqual({ "a:1": { project: "P" } });
  });

  it("hueOf is stable and case-insensitive", () => {
    expect(hueOf("Web")).toBe(hueOf("web"));
    expect(hueOf("Web")).toBeGreaterThanOrEqual(0);
    expect(hueOf("Web")).toBeLessThan(360);
  });
});

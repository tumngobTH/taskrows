import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TopBar from "./TopBar";
import { createTaskStore, setAppStore } from "../store/store";
import { createMemoryPersistence } from "../layout/persistence";
import { useUi } from "../store/ui";
import type { TasksApi } from "../api/tasksApi";

function setup() {
  const store = createTaskStore({ api: {} as TasksApi, persist: createMemoryPersistence() });
  setAppStore(store);
  store.getState().hydrate(
    { lists: { "a:l": { accountId: "a", id: "l", title: "L", updated: "" } }, tasks: {
      "a:1": { accountId: "a", listId: "l", id: "1", title: "Buy milk", status: "needsAction", updated: "", position: "1" },
      "a:2": { accountId: "a", listId: "l", id: "2", title: "Call plumber", status: "needsAction", updated: "", position: "2" },
    } },
    null, null, [{ id: "a", email: "a@x.com", color: "#2563eb", needsReauth: false }],
  );
  return store;
}

describe("TopBar", () => {
  beforeEach(() => useUi.setState({ query: "", projectFilter: null, assigneeFilter: null }));

  it("always shows both filters, even with no projects or assignees yet", () => {
    setup();
    render(<TopBar />);
    expect(screen.getByLabelText("Filter by project")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by assignee")).toBeInTheDocument();
  });

  it("search updates the UI state, counts matches, and Clear all resets", () => {
    setup();
    render(<TopBar />);
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.change(screen.getByLabelText("Search tasks"), { target: { value: "milk" } });
    expect(useUi.getState().query).toBe("milk");
    expect(screen.getByRole("status")).toHaveTextContent("1 found");
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(useUi.getState().query).toBe("");
  });

  it("Escape in the search box clears it; Ctrl+F focuses it", () => {
    setup();
    render(<TopBar />);
    const box = screen.getByLabelText("Search tasks");
    fireEvent.keyDown(document, { key: "f", ctrlKey: true });
    expect(box).toHaveFocus();
    fireEvent.change(box, { target: { value: "x" } });
    fireEvent.keyDown(box, { key: "Escape" });
    expect(useUi.getState().query).toBe("");
  });
});

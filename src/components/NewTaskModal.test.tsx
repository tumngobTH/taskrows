import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NewTaskModal from "./NewTaskModal";
import { createTaskStore, setAppStore } from "../store/store";
import { createMemoryPersistence } from "../layout/persistence";
import type { TasksApi } from "../api/tasksApi";
import type { Task } from "../types";

function setup(accounts = 2) {
  const calls: unknown[][] = [];
  const api = {
    createTaskList: async (a: string, title: string) => ({ accountId: a, id: "new1", title, updated: "" }),
    insertTask: async (...a: unknown[]) => {
      calls.push(a);
      return { accountId: a[0], listId: a[1], id: "srv", title: (a[2] as { title: string }).title, status: "needsAction", updated: "", position: "1" } as Task;
    },
  } as unknown as TasksApi;
  const store = createTaskStore({ api, persist: createMemoryPersistence() });
  setAppStore(store);
  const accts = [
    { id: "a1", email: "one@x.com", color: "#2563eb", needsReauth: false },
    { id: "a2", email: "two@x.com", color: "#16a34a", needsReauth: false },
  ].slice(0, accounts);
  store.getState().hydrate(
    {
      lists: {
        "a1:l1": { accountId: "a1", id: "l1", title: "Home", updated: "" },
        "a1:l2": { accountId: "a1", id: "l2", title: "Work", updated: "" },
        "a2:m1": { accountId: "a2", id: "m1", title: "Work", updated: "" },
      },
      tasks: {},
    },
    null,
    null,
    accts,
  );
  store.setState({ writesEnabled: true });
  return { store, calls };
}

describe("NewTaskModal", () => {
  beforeEach(() => localStorage.clear());

  it("creates a task in the picked list and closes", async () => {
    const { calls } = setup();
    let closed = false;
    render(<NewTaskModal onClose={() => (closed = true)} />);
    fireEvent.change(screen.getByLabelText("Task"), { target: { value: "  Buy milk  " } });
    fireEvent.change(screen.getByLabelText("List"), { target: { value: "a1:l2" } });
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "2 litres" } });
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].slice(0, 3)).toEqual(["a1", "l2", { title: "Buy milk", notes: "2 litres" }]);
    await waitFor(() => expect(closed).toBe(true));
  });

  it("switching account keeps the same-named list", async () => {
    const { calls } = setup();
    render(<NewTaskModal onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("List"), { target: { value: "a1:l2" } });
    fireEvent.click(screen.getByRole("radio", { name: /two@x.com/ }));
    expect(screen.getByLabelText("List")).toHaveValue("a2:m1");
    fireEvent.change(screen.getByLabelText("Task"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    await waitFor(() => expect(calls[0][0]).toBe("a2"));
  });

  it("shows no account picker with one account, and disables Add with an empty title", () => {
    setup(1);
    render(<NewTaskModal onClose={() => {}} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByRole("button", { name: "Add task" })).toBeDisabled();
  });

  it("Escape closes", async () => {
    setup();
    let closed = false;
    render(<NewTaskModal onClose={() => (closed = true)} />);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(closed).toBe(true));
  });

  it("creates a new list inline and selects it", async () => {
    const { calls } = setup();
    render(<NewTaskModal onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "+ New list" }));
    fireEvent.change(screen.getByLabelText("New list name"), { target: { value: "Garden" } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(screen.getByLabelText("List")).toHaveValue("a1:new1"));
    fireEvent.change(screen.getByLabelText("Task"), { target: { value: "Plant" } });
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    await waitFor(() => expect(calls[0].slice(0, 2)).toEqual(["a1", "new1"]));
  });

  it("passes Project and Assignee to the new task", async () => {
    const { store } = setup();
    render(<NewTaskModal onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Task"), { target: { value: "Plan" } });
    fireEvent.change(screen.getByLabelText("Project"), { target: { value: "Web" } });
    fireEvent.change(screen.getByLabelText("Assignee"), { target: { value: "Bob" } });
    fireEvent.click(screen.getByRole("button", { name: "Add task" }));
    await waitFor(() => expect(store.getState().fields.tasks["a1:srv"]).toEqual({ project: "Web", assignee: "Bob" }));
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import TaskDetailModal from "./TaskDetailModal";
import { createTaskStore, setAppStore } from "../store/store";
import { createMemoryPersistence } from "../layout/persistence";
import type { TasksApi } from "../api/tasksApi";
import type { Task } from "../types";

vi.mock("../lib/tauri", () => ({ removeAccount: vi.fn(async () => {}) }));

const mk = (id: string, extra: Partial<Task> = {}): Task => ({
  accountId: "a1", listId: "l1", id, title: id, status: "needsAction", updated: "", position: id, ...extra,
});

function setup(accounts = 2) {
  const api = {
    patchTask: vi.fn(async (_a: string, _l: string, id: string, patch: Partial<Task>) => ({ ...mk(id), ...patch })),
    deleteTask: vi.fn(async () => {}),
    listTasks: vi.fn(async () => [] as Task[]),
    moveTask: vi.fn(async (_a: string, l: string, id: string, o: { destinationTasklist?: string }) => mk(id, { listId: o.destinationTasklist ?? l })),
    insertTask: vi.fn(async (a: string, l: string, b: { title: string }, o?: { parent?: string }) => mk("new", { accountId: a, listId: l, title: b.title, parent: o?.parent })),
  };
  const store = createTaskStore({ api: api as unknown as TasksApi, persist: createMemoryPersistence() });
  setAppStore(store);
  store.getState().hydrate(
    {
      lists: {
        "a1:l1": { accountId: "a1", id: "l1", title: "Home", updated: "" },
        "a1:l2": { accountId: "a1", id: "l2", title: "Work", updated: "" },
        "a2:m1": { accountId: "a2", id: "m1", title: "Work", updated: "" },
      },
      tasks: {
        "a1:t1": mk("t1", { title: "Buy milk", notes: "2l", due: "2026-12-05T00:00:00.000Z" }),
        "a1:s1": mk("s1", { title: "Oat", parent: "t1" }),
      },
    },
    null,
    null,
    [
      { id: "a1", email: "one@x.com", color: "#2563eb", needsReauth: false },
      { id: "a2", email: "two@x.com", color: "#16a34a", needsReauth: false },
    ].slice(0, accounts),
  );
  store.setState({ writesEnabled: true });
  return { api, store };
}

describe("TaskDetailModal", () => {
  beforeEach(() => localStorage.clear());

  it("shows the task and its subtasks, and Save stays off until something changes", () => {
    setup();
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => {}} />);
    expect(screen.getByLabelText("Title")).toHaveValue("Buy milk");
    expect(screen.getByLabelText("Notes")).toHaveValue("2l");
    expect(screen.getByLabelText("Due date")).toHaveValue("2026-12-05");
    expect(screen.getByText("Oat")).toBeInTheDocument();
    expect(screen.getByLabelText("List")).toHaveValue("a1:l1");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("Save patches only what changed and closes", async () => {
    const { api } = setup();
    let closed = false;
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => (closed = true)} />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Buy oat milk" } });
    fireEvent.change(screen.getByLabelText("Due date"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.patchTask).toHaveBeenCalledTimes(1));
    expect(api.patchTask).toHaveBeenCalledWith("a1", "l1", "t1", { title: "Buy oat milk", due: null });
    await waitFor(() => expect(closed).toBe(true));
  });

  it("clearing the notes sends null", async () => {
    const { api } = setup();
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.patchTask).toHaveBeenCalledWith("a1", "l1", "t1", { notes: null }));
  });

  it("moves to another list of the same account", async () => {
    const { api } = setup();
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("List"), { target: { value: "a1:l2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.moveTask).toHaveBeenCalled());
    expect(api.moveTask.mock.calls[0].slice(0, 3)).toEqual(["a1", "l1", "t1"]);
    expect(api.moveTask.mock.calls[0][3]).toMatchObject({ destinationTasklist: "l2" });
  });

  it("choosing another account transfers (copy, then delete the source)", async () => {
    const { api } = setup();
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("radio", { name: /two@x.com/ }));
    expect(screen.getByLabelText("List")).toHaveValue("a2:m1");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.insertTask).toHaveBeenCalled());
    expect(api.insertTask.mock.calls[0].slice(0, 2)).toEqual(["a2", "m1"]);
    await waitFor(() => expect(api.deleteTask).toHaveBeenCalledWith("a1", "l1", "t1"));
  });

  it("adds a subtask on Enter without submitting the form", async () => {
    const { api } = setup();
    let closed = false;
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => (closed = true)} />);
    const input = screen.getByLabelText("Add subtask");
    fireEvent.change(input, { target: { value: "Soy milk" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue("");
    await waitFor(() => expect(api.insertTask).toHaveBeenCalled());
    expect(api.insertTask.mock.calls[0][2]).toEqual({ title: "Soy milk" });
    expect(api.insertTask.mock.calls[0][3]).toEqual({ parent: "t1" });
    expect(closed).toBe(false);
  });

  it("Delete asks first, then deletes", async () => {
    const { api } = setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(api.deleteTask).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(api.deleteTask).toHaveBeenCalledWith("a1", "l1", "t1"));
    confirm.mockRestore();
  });

  it("a subtask has no list picker", () => {
    setup();
    render(<TaskDetailModal taskKey="a1:s1" onClose={() => {}} />);
    expect(screen.queryByLabelText("List")).toBeNull();
    expect(screen.getByText(/Subtask of/)).toBeInTheDocument();
  });

  it("closes when the task disappears", async () => {
    const { store } = setup();
    let closed = false;
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => (closed = true)} />);
    store.setState((s) => {
      const { ["a1:t1"]: _gone, ...rest } = s.tasks;
      return { tasks: rest };
    });
    await waitFor(() => expect(closed).toBe(true));
  });

  it("Project and Assignee save locally without any Google call", async () => {
    const { api, store } = setup();
    let closed = false;
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => (closed = true)} />);
    fireEvent.change(screen.getByLabelText("Project"), { target: { value: " Website " } });
    fireEvent.change(screen.getByLabelText("Assignee"), { target: { value: "Ann" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(closed).toBe(true));
    expect(store.getState().fields.tasks["a1:t1"]).toEqual({ project: "Website", assignee: "Ann" });
    expect(api.patchTask).not.toHaveBeenCalled();
  });

  it("Project and Assignee can be saved while Google writes are still off", async () => {
    const { store } = setup();
    store.setState({ writesEnabled: false });
    render(<TaskDetailModal taskKey="a1:t1" onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Project"), { target: { value: "Web" } });
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Notes"), { target: { value: "changed" } });
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});

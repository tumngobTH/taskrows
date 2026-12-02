import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import ListColumn from "./ListColumn";
import { useUi } from "../store/ui";
import { NO_ASSIGNEE, NO_PROJECT } from "../fields/fields";
import { createTaskStore, setAppStore } from "../store/store";
import { createMemoryPersistence } from "../layout/persistence";
import type { TasksApi } from "../api/tasksApi";
import type { Task, Group } from "../types";

const mk = (id: string, status: Task["status"], title = id): Task => ({
  accountId: "a1", listId: "l1", id, title, status, updated: "", position: id,
});

function setup(showCompleted: boolean) {
  const api = { insertTask: async (_a: string, _l: string, b: { title: string }) => mk("new", "needsAction", b.title) } as unknown as TasksApi;
  const store = createTaskStore({ api, persist: createMemoryPersistence() });
  setAppStore(store);
  store.getState().hydrate(
    {
      lists: { "a1:l1": { accountId: "a1", id: "l1", title: "Work", updated: "" } },
      tasks: { "a1:t1": mk("t1", "needsAction"), "a1:d1": mk("d1", "completed"), "a1:d2": mk("d2", "completed") },
    },
    null,
    { ...store.getState().settings, showCompleted },
    [{ id: "a1", email: "a@b.c", color: "#2563eb", needsReauth: false }],
  );
  store.setState({ writesEnabled: true });
  const group: Group = store.getState().groups[0];
  return { store, group };
}

describe("ListColumn", () => {
  it("hides the completed section when showCompleted is false", () => {
    const { group } = setup(false);
    render(<ListColumn group={group} />);
    expect(screen.getByText("t1")).toBeInTheDocument();
    expect(screen.queryByText(/Completed/)).toBeNull();
  });

  it("shows 'Completed (2)' collapsed, and expands to done tasks", () => {
    const { group } = setup(true);
    render(<ListColumn group={group} />);
    const btn = screen.getByRole("button", { name: "Completed (2)" });
    expect(screen.queryByText("d1")).toBeNull();
    fireEvent.click(btn);
    expect(screen.getByRole("checkbox", { name: "d1" })).toBeChecked();
  });

  it("filters by project (subtasks follow their parent) and groups under project headings", () => {
    const { store, group } = setup(false);
    store.setState({
      tasks: {
        "a1:t1": mk("t1", "needsAction", "Alpha"),
        "a1:t2": mk("t2", "needsAction", "Beta"),
        "a1:t3": mk("t3", "needsAction", "Gamma"),
        "a1:s1": { ...mk("s1", "needsAction", "Sub of Alpha"), parent: "t1" },
      },
    });
    store.getState().setTaskFields("a1:t1", { project: "Web" });
    store.getState().setTaskFields("a1:t2", { project: "Home" });
    const { unmount } = render(<ListColumn group={group} />);
    useUi.setState({ projectFilter: "web", groupByProject: false });
    unmount();
    render(<ListColumn group={group} />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Sub of Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Beta")).toBeNull();
    expect(screen.queryByText("Gamma")).toBeNull();
    cleanup();
    useUi.setState({ projectFilter: NO_PROJECT });
    render(<ListColumn group={group} />);
    expect(screen.getByText("Gamma")).toBeInTheDocument();
    expect(screen.queryByText("Alpha")).toBeNull();
    cleanup();
    useUi.setState({ projectFilter: null, groupByProject: true });
    const { container } = render(<ListColumn group={group} />);
    expect([...container.querySelectorAll(".group-head")].map((e) => e.textContent)).toEqual(["Home", "Web", "No project"]);
    expect(container.querySelector("li.task")).not.toHaveClass("draggable");
    useUi.setState({ projectFilter: null, groupByProject: false });
  });

  it("filters by assignee, alone and together with a project", () => {
    const { store, group } = setup(false);
    store.setState({
      tasks: {
        "a1:t1": mk("t1", "needsAction", "Alpha"),
        "a1:t2": mk("t2", "needsAction", "Beta"),
        "a1:t3": mk("t3", "needsAction", "Gamma"),
      },
    });
    store.getState().setTaskFields("a1:t1", { project: "Web", assignee: "Ann" });
    store.getState().setTaskFields("a1:t2", { project: "Home", assignee: "ann" });
    useUi.setState({ projectFilter: null, assigneeFilter: "Ann", groupByProject: false });
    render(<ListColumn group={group} />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.queryByText("Gamma")).toBeNull();
    cleanup();
    useUi.setState({ projectFilter: "Web" });
    render(<ListColumn group={group} />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Beta")).toBeNull();
    cleanup();
    useUi.setState({ projectFilter: null, assigneeFilter: NO_ASSIGNEE });
    render(<ListColumn group={group} />);
    expect(screen.getByText("Gamma")).toBeInTheDocument();
    expect(screen.queryByText("Alpha")).toBeNull();
    useUi.setState({ assigneeFilter: null });
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NewListModal from "./NewListModal";
import { createTaskStore, setAppStore } from "../store/store";
import { createMemoryPersistence } from "../layout/persistence";
import type { TasksApi } from "../api/tasksApi";

describe("NewListModal", () => {
  it("creates the list in the chosen account", async () => {
    const createTaskList = vi.fn(async (a: string, title: string) => ({ accountId: a, id: "n1", title, updated: "" }));
    const store = createTaskStore({ api: { createTaskList } as unknown as TasksApi, persist: createMemoryPersistence() });
    setAppStore(store);
    store.getState().hydrate(null, null, null, [
      { id: "a1", email: "one@x.com", color: "#2563eb", needsReauth: false },
      { id: "a2", email: "two@x.com", color: "#16a34a", needsReauth: false },
    ]);
    store.setState({ writesEnabled: true });
    let closed = false;
    render(<NewListModal onClose={() => (closed = true)} />);
    expect(screen.getByRole("button", { name: "Create list" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("List name"), { target: { value: "Garden" } });
    fireEvent.click(screen.getByRole("radio", { name: /two@x.com/ }));
    fireEvent.click(screen.getByRole("button", { name: "Create list" }));
    await waitFor(() => expect(createTaskList).toHaveBeenCalledWith("a2", "Garden"));
    await waitFor(() => expect(closed).toBe(true));
    await waitFor(() => expect(store.getState().lists["a2:n1"]).toBeDefined());
  });
});

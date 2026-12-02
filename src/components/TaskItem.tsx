import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTaskStore } from "../store/store";
import { dueState, formatDue, todayYmd } from "../lib/dates";
import { listKey, taskKey } from "../lib/ids";
import { taskDndId, type DndData } from "../dnd/BoardDnd";
import Checkbox from "./Checkbox";
import { useUi } from "../store/ui";
import FieldPills from "./FieldPills";
import type { Task } from "../types";

export default function TaskItem({ task, depth, dotColor }: { task: Task; depth: number; dotColor?: string }) {
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const openModal = useUi((s) => s.open);
  const grouped = useUi((s) => s.groupByProject);
  const key = taskKey(task.accountId, task.id);
  const fields = useTaskStore((s) => s.fields.tasks[key]);
  const pending = task.id.startsWith("tmp:");
  const done = task.status === "completed";
  const today = todayYmd();
  // Completed and not-yet-synced tasks are neither draggable nor drop targets.
  const dragOff = done || pending || grouped; // grouped view shows tasks out of position order: no reordering
  const data: DndData = {
    type: "task",
    taskKey: key,
    listKey: listKey(task.accountId, task.listId),
    parentId: depth > 0 ? (task.parent ?? null) : null,
  };
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: taskDndId(key),
    data,
    disabled: dragOff,
  });
  // Pointer drag starts from anywhere on the row except interactive controls; keyboard drag stays on the grip.
  const onRowPointerDown = (e: React.PointerEvent<HTMLLIElement>) => {
    if ((e.target as HTMLElement).closest("input, textarea, button, select, [contenteditable], .check")) return;
    listeners?.onPointerDown?.(e);
  };
  return (
    <li
      ref={setNodeRef}
      className={`task${dragOff ? "" : " draggable"}${done ? " done" : ""}${isDragging ? " dragging" : ""}`}
      onPointerDown={dragOff ? undefined : onRowPointerDown}
      onClick={(e) => {
        if (pending || (e.target as HTMLElement).closest("input, button, .check, .grip")) return;
        openModal({ kind: "task", taskKey: key });
      }}
      data-task-key={key}
      data-depth={depth}
      data-pending={pending ? "true" : undefined}
      style={{ "--depth": depth, transform: CSS.Translate.toString(transform), transition } as React.CSSProperties}
    >
      {/* Keyboard drag handle (only onKeyDown here): keeps Space/Enter on the checkbox a native toggle, not a keyboard drag. */}
      {dragOff ? (
        <span className="grip off" aria-hidden="true" />
      ) : (
        <span className="grip" ref={setActivatorNodeRef} {...attributes} onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler<HTMLSpanElement> | undefined} aria-label="Drag task">
          ⋮⋮
        </span>
      )}
      <Checkbox checked={done} disabled={pending} label={task.title} color={dotColor} onChange={() => void toggleComplete(key)} />
      <div className="task-main">
        <span
          className="title"
          role={pending ? undefined : "button"}
          tabIndex={pending ? undefined : 0}
          onKeyDown={(e) => {
            if (!pending && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              e.stopPropagation();
              openModal({ kind: "task", taskKey: key });
            }
          }}
        >
          {task.title}
        </span>
        <FieldPills fields={fields} hideProject={grouped} />
      </div>
      {task.due && !done && (
        <span className="due" data-due={dueState(task.due, today)}>
          {formatDue(task.due, today)}
        </span>
      )}
    </li>
  );
}

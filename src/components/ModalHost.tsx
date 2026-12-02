import { useUi } from "../store/ui";
import TaskDetailModal from "./TaskDetailModal";
import NewListModal from "./NewListModal";
import NewTaskModal from "./NewTaskModal";

/** Renders whichever modal the UI store asks for. */
export default function ModalHost() {
  const modal = useUi((s) => s.modal);
  const close = useUi((s) => s.close);
  if (!modal) return null;
  if (modal.kind === "newTask") return <NewTaskModal key="new" listKey={modal.listKey} onClose={close} />;
  if (modal.kind === "task") return <TaskDetailModal key={modal.taskKey} taskKey={modal.taskKey} onClose={close} />;
  if (modal.kind === "newList") return <NewListModal onClose={close} />;
  return null;
}

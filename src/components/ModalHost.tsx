import { useUi } from "../store/ui";
import NewTaskModal from "./NewTaskModal";

/** Renders whichever modal the UI store asks for. */
export default function ModalHost() {
  const modal = useUi((s) => s.modal);
  const close = useUi((s) => s.close);
  if (!modal) return null;
  if (modal.kind === "newTask") return <NewTaskModal key="new" listKey={modal.listKey} onClose={close} />;
  return null;
}

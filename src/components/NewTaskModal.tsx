import { useState } from "react";
import { useTaskStore } from "../store/store";
import { parseListKey } from "../lib/ids";
import { ymdToDue } from "../lib/dates";
import { defaultTarget, rememberTarget } from "../lib/targets";
import Modal, { useModalClose } from "./Modal";
import ListPicker from "./ListPicker";
import FieldsEditor from "./FieldsEditor";
import type { FieldValues } from "../fields/fields";
import type { ListKey } from "../types";

function Form({ listKey: initial }: { listKey?: ListKey }) {
  const close = useModalClose();
  const accounts = useTaskStore((s) => s.accounts);
  const lists = useTaskStore((s) => s.lists);
  const writes = useTaskStore((s) => s.writesEnabled);
  const createTask = useTaskStore((s) => s.createTask);
  const createList = useTaskStore((s) => s.createList);
  const [adding, setAdding] = useState(false);
  const [listName, setListName] = useState("");
  const [target, setTarget] = useState<ListKey | undefined>(() =>
    initial && lists[initial] ? initial : defaultTarget(lists, accounts.map((a) => a.id)),
  );
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [due, setDue] = useState("");
  const [extra, setExtra] = useState<FieldValues>({});
  const createNow = async () => {
    if (!target || !listName.trim()) return;
    const k = await createList(parseListKey(target).accountId, listName);
    if (k) {
      setTarget(k);
      setAdding(false);
      setListName("");
    }
  };
  const ok = !!title.trim() && !!target && writes;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || !target) return;
        rememberTarget(target);
        void createTask(target, {
          title: title.trim(),
          notes: notes.trim() || undefined,
          due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? ymdToDue(due) : undefined,
          fields: extra.project?.trim() || extra.assignee?.trim() ? extra : undefined,
        });
        close();
      }}
    >
      <div className="modal-head">
        <h2>New task</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={close}>✕</button>
      </div>
      <div className="modal-body">
        <input
          className="modal-title-input"
          data-autofocus
          aria-label="Task"
          placeholder="What needs doing?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <ListPicker value={target} onChange={setTarget} onNewList={() => setAdding(true)} />
        {adding && (
          <div className="field">
            <span className="label">New list{accounts.length > 1 ? " in the account above" : ""}</span>
            <span className="inline">
              <input
                className="field-input"
                aria-label="New list name"
                placeholder="List name"
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    createNow();
                  }
                }}
              />
              <button type="button" className="btn sm" disabled={!listName.trim() || !target} onClick={createNow}>Create</button>
            </span>
          </div>
        )}
        <div className="field-row">
          <label className="field">
            <span className="label">Due date</span>
            <input className="field-input" type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
        </div>
        <FieldsEditor value={extra} onChange={setExtra} />
        <label className="field">
          <span className="label">Notes</span>
          <textarea className="field-input" aria-label="Notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>
      <div className="modal-foot">
        <span className="hint">Ctrl+Enter to add</span>
        <span className="spacer" />
        <button type="button" className="btn" onClick={close}>Cancel</button>
        <button type="submit" className="btn primary" disabled={!ok}>Add task</button>
      </div>
    </form>
  );
}

export default function NewTaskModal({ listKey, onClose }: { listKey?: ListKey; onClose: () => void }) {
  return (
    <Modal title="New task" onClose={onClose}>
      <Form listKey={listKey} />
    </Modal>
  );
}

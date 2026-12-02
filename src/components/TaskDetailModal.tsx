import { useEffect, useState } from "react";
import { useTaskStore } from "../store/store";
import { childrenOf } from "../sync/merge";
import { dueToYmd, ymdToDue } from "../lib/dates";
import { listKey, taskKey } from "../lib/ids";
import Checkbox from "./Checkbox";
import ListPicker from "./ListPicker";
import FieldsEditor from "./FieldsEditor";
import type { FieldValues } from "../fields/fields";
import Modal, { useModalClose, useModalGuard } from "./Modal";
import type { Task, TaskKey } from "../types";

const validYmd = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0, 4)) >= 2000 && Number(v.slice(0, 4)) <= 2100;

function Subtasks({ task }: { task: Task }) {
  const tasks = useTaskStore((s) => s.tasks);
  const writes = useTaskStore((s) => s.writesEnabled);
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const createTask = useTaskStore((s) => s.createTask);
  const [draft, setDraft] = useState("");
  const subs = childrenOf(tasks, task).filter((t) => !t.deleted);
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    setDraft("");
    void createTask(listKey(task.accountId, task.listId), { title: t, parentId: task.id });
  };
  return (
    <div className="field">
      <span className="label">Subtasks</span>
      <ul className="subtasks">
        {subs.map((s) => {
          const key = taskKey(s.accountId, s.id);
          const pending = s.id.startsWith("tmp:");
          return (
            <li key={s.id} className={s.status === "completed" ? "done" : undefined}>
              <Checkbox checked={s.status === "completed"} disabled={pending || !writes} label={s.title} onChange={() => void toggleComplete(key)} />
              <span className="sub-title">{s.title}</span>
              <button type="button" className="icon-btn" aria-label={`Delete subtask ${s.title}`} disabled={pending || !writes} onClick={() => void deleteTask(key)}>✕</button>
            </li>
          );
        })}
      </ul>
      <input
        className="field-input"
        aria-label="Add subtask"
        placeholder="Add a subtask"
        value={draft}
        disabled={!writes}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            add();
          }
        }}
      />
      <span className="hint">Subtasks are saved to Google straight away.</span>
    </div>
  );
}

function Form({ taskKey: key }: { taskKey: TaskKey }) {
  const close = useModalClose();
  const task = useTaskStore((s) => s.tasks[key]);
  const writes = useTaskStore((s) => s.writesEnabled);
  const accounts = useTaskStore((s) => s.accounts);
  const parent = useTaskStore((s) => (task?.parent ? s.tasks[taskKey(task.accountId, task.parent)] : undefined));
  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [due, setDue] = useState(task?.due ? dueToYmd(task.due) : "");
  const saved = useTaskStore((s) => s.fields.tasks[key]);
  const setTaskFields = useTaskStore((s) => s.setTaskFields);
  const [extra, setExtra] = useState<FieldValues>({ project: saved?.project ?? "", assignee: saved?.assignee ?? "" });
  const [target, setTarget] = useState(task ? listKey(task.accountId, task.listId) : undefined);
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const updateTask = useTaskStore((s) => s.updateTask);
  const moveTask = useTaskStore((s) => s.moveTask);
  const transferTask = useTaskStore((s) => s.transferTask);

  useModalGuard(!!task && (title.trim() !== task.title || notes.trim() !== (task.notes ?? "").trim() || due !== (task.due ? dueToYmd(task.due) : "") || (!!target && target !== listKey(task.accountId, task.listId)) || (extra.project ?? "").trim() !== (saved?.project ?? "") || (extra.assignee ?? "").trim() !== (saved?.assignee ?? "")));

  // The task can vanish under the modal (deleted elsewhere, synced away): close quietly.
  useEffect(() => {
    if (!task) close();
  }, [task, close]);
  if (!task) return null;

  const original = listKey(task.accountId, task.listId);
  const dueOk = due === "" || validYmd(due);
  const norm = (v?: string) => (v ?? "").trim().replace(/\s+/g, " ");
  const fieldsDirty = norm(extra.project) !== norm(saved?.project) || norm(extra.assignee) !== norm(saved?.assignee);
  const remoteDirty =
    title.trim() !== task.title || notes.trim() !== (task.notes ?? "").trim() || due !== (task.due ? dueToYmd(task.due) : "") || (!!target && target !== original);
  const dirty = remoteDirty || fieldsDirty;
  // Project and Assignee are local, so they can be saved even while Google writes are still disabled.
  const canSave = (writes || !remoteDirty) && !!title.trim() && dueOk;
  const email = accounts.find((a) => a.id === task.accountId)?.email;

  const save = async () => {
    const patch: { title?: string; notes?: string | null; due?: string | null } = {};
    if (title.trim() && title.trim() !== task.title) patch.title = title.trim();
    if (notes.trim() !== (task.notes ?? "").trim()) patch.notes = notes.trim() === "" ? null : notes.trim();
    const oldDue = task.due ? dueToYmd(task.due) : "";
    if (due !== oldDue) patch.due = due === "" ? null : ymdToDue(due);
    const moveTo = target && target !== original ? target : undefined;
    if (fieldsDirty) setTaskFields(key, extra);
    close();
    // Patch first and wait for it: a cross-account move copies the task and deletes the source.
    if (Object.keys(patch).length > 0) await updateTask(key, patch);
    if (moveTo) {
      const to = { listKey: moveTo, previousTaskId: null };
      if (moveTo.split(":")[0] === task.accountId) await moveTask(key, to);
      else await transferTask(key, { ...to, parentId: null });
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) void save();
      }}
    >
      <div className="modal-head">
        <div className="head-check">
          <Checkbox checked={task.status === "completed"} disabled={!writes} label="Completed" color={accounts.length > 1 ? accounts.find((a) => a.id === task.accountId)?.color : undefined} onChange={() => void toggleComplete(key)} />
          <span className="hint">{task.status === "completed" ? "Completed" : "Open"}</span>
        </div>
        <button type="button" className="icon-btn" aria-label="Close" onClick={close}>✕</button>
      </div>
      <div className="modal-body">
        <input
          className="modal-title-input"
          data-autofocus
          aria-label="Title"
          value={title}
          disabled={!writes}
          onChange={(e) => setTitle(e.target.value)}
        />
        {parent && <span className="hint">Subtask of “{parent.title}”</span>}
        <div className="field-row">
          <label className="field">
            <span className="label">Due date</span>
            <span className="inline">
              <input className="field-input" type="date" aria-label="Due date" value={due} disabled={!writes} onChange={(e) => setDue(e.target.value)} />
              {due && (
                <button type="button" className="btn ghost sm" disabled={!writes} onClick={() => setDue("")}>
                  Clear
                </button>
              )}
            </span>
          </label>
        </div>
        <FieldsEditor value={extra} onChange={setExtra} />
        <label className="field">
          <span className="label">Notes</span>
          <textarea className="field-input" aria-label="Notes" rows={4} value={notes} disabled={!writes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        {!task.parent && <Subtasks task={task} />}
        {task.parent ? (
          <span className="hint">{email ? `${email} · ` : ""}A subtask stays in its parent's list.</span>
        ) : (
          <ListPicker value={target} onChange={setTarget} disabled={!writes} />
        )}
      </div>
      <div className="modal-foot">
        <button
          type="button"
          className="btn danger"
          disabled={!writes}
          onClick={() => {
            if (!window.confirm(`Delete "${task.title}"?`)) return;
            close();
            void deleteTask(key);
          }}
        >
          Delete
        </button>
        <span className="spacer" />
        <button type="button" className="btn" onClick={close}>Cancel</button>
        <button type="submit" className="btn primary" disabled={!canSave || !dirty}>Save</button>
      </div>
    </form>
  );
}

export default function TaskDetailModal({ taskKey: key, onClose }: { taskKey: TaskKey; onClose: () => void }) {
  return (
    <Modal title="Task details" onClose={onClose} wide>
      <Form taskKey={key} />
    </Modal>
  );
}

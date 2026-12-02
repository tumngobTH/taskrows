import { useState } from "react";
import { useTaskStore } from "../store/store";
import Modal, { useModalClose } from "./Modal";

function Form() {
  const close = useModalClose();
  const accounts = useTaskStore((s) => s.accounts);
  const writes = useTaskStore((s) => s.writesEnabled);
  const createList = useTaskStore((s) => s.createList);
  const [accountId, setAccountId] = useState(accounts[0]?.id);
  const [name, setName] = useState("");
  const ok = writes && !!name.trim() && !!accountId;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || !accountId) return;
        void createList(accountId, name);
        close();
      }}
    >
      <div className="modal-head">
        <h2>New list</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={close}>✕</button>
      </div>
      <div className="modal-body">
        <input className="modal-title-input" data-autofocus aria-label="List name" placeholder="List name" value={name} onChange={(e) => setName(e.target.value)} />
        {accounts.length > 1 && (
          <div className="field">
            <span className="label" id="newlist-account">Account</span>
            <div className="seg" role="radiogroup" aria-labelledby="newlist-account">
              {accounts.map((a) => (
                <button key={a.id} type="button" role="radio" aria-checked={a.id === accountId} onClick={() => setAccountId(a.id)}>
                  <span className="dot" style={{ background: a.color }} />
                  {a.email}
                </button>
              ))}
            </div>
          </div>
        )}
        <span className="hint">The list is created in Google Tasks and appears as a new column.</span>
      </div>
      <div className="modal-foot">
        <span className="spacer" />
        <button type="button" className="btn" onClick={close}>Cancel</button>
        <button type="submit" className="btn primary" disabled={!ok}>Create list</button>
      </div>
    </form>
  );
}

export default function NewListModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="New list" onClose={onClose}>
      <Form />
    </Modal>
  );
}

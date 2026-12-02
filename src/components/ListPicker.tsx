import { useTaskStore } from "../store/store";
import { listKey, parseListKey } from "../lib/ids";
import { listsOfAccount, sameNameOrFirst } from "../lib/targets";
import type { ListKey } from "../types";

/** Account (segmented, only with 2+ accounts) and list (select) of a task. */
export default function ListPicker({
  value,
  onChange,
  disabled,
  onNewList,
}: {
  value: ListKey | undefined;
  onChange: (k: ListKey) => void;
  disabled?: boolean;
  onNewList?: () => void;
}) {
  const accounts = useTaskStore((s) => s.accounts);
  const lists = useTaskStore((s) => s.lists);
  const cur = value ? parseListKey(value) : undefined;
  const accountId = cur?.accountId ?? accounts[0]?.id;
  const own = accountId ? listsOfAccount(lists, accountId) : [];
  const pickAccount = (id: string) => {
    const l = sameNameOrFirst(lists, value ? lists[value] : undefined, id);
    if (l) onChange(listKey(l.accountId, l.id));
  };
  return (
    <>
      {accounts.length > 1 && (
        <div className="field">
          <span className="label" id="pick-account">Account</span>
          <div className="seg" role="radiogroup" aria-labelledby="pick-account">
            {accounts.map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={a.id === accountId}
                disabled={disabled}
                onClick={() => pickAccount(a.id)}
              >
                <span className="dot" style={{ background: a.color }} />
                {a.email}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="field">
        <span className="label">List</span>
        <select
          className="field-input"
          aria-label="List"
          disabled={disabled}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          {own.length === 0 && <option value="">No lists</option>}
          {own.map((l) => (
            <option key={l.id} value={listKey(l.accountId, l.id)}>
              {l.title}
            </option>
          ))}
        </select>
        {onNewList && (
          <button type="button" className="link-btn" style={{ alignSelf: "flex-start" }} onClick={onNewList}>
            + New list
          </button>
        )}
      </div>
    </>
  );
}

import { useId } from "react";
import { useTaskStore } from "../store/store";
import { usedValues, type FieldValues } from "../fields/fields";

/** Project and Assignee inputs. Free text; the suggestions are the values already used on other tasks. */
export default function FieldsEditor({ value, onChange }: { value: FieldValues; onChange: (v: FieldValues) => void }) {
  const fields = useTaskStore((s) => s.fields);
  const id = useId();
  return (
    <div className="field-row">
      <label className="field">
        <span className="label">Project</span>
        <input
          className="field-input"
          aria-label="Project"
          list={`${id}-projects`}
          placeholder="None"
          maxLength={60}
          value={value.project ?? ""}
          onChange={(e) => onChange({ ...value, project: e.target.value })}
        />
        <datalist id={`${id}-projects`}>
          {usedValues(fields, "project").map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </label>
      <label className="field">
        <span className="label">Assignee</span>
        <input
          className="field-input"
          aria-label="Assignee"
          list={`${id}-assignees`}
          placeholder="Nobody"
          maxLength={60}
          value={value.assignee ?? ""}
          onChange={(e) => onChange({ ...value, assignee: e.target.value })}
        />
        <datalist id={`${id}-assignees`}>
          {usedValues(fields, "assignee").map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </label>
    </div>
  );
}

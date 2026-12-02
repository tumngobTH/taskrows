import { hueOf, type FieldValues } from "../fields/fields";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0]!.toLocaleUpperCase())
    .join("");

/** Small project and assignee pills for a task row. */
export default function FieldPills({ fields }: { fields?: FieldValues }) {
  if (!fields || (!fields.project && !fields.assignee)) return null;
  return (
    <div className="meta">
      {fields.project && (
        <span className="pill project" style={{ "--hue": hueOf(fields.project) } as React.CSSProperties} title={`Project: ${fields.project}`}>
          {fields.project}
        </span>
      )}
      {fields.assignee && (
        <span className="pill assignee" title={`Assignee: ${fields.assignee}`}>
          <i style={{ "--hue": hueOf(fields.assignee) } as React.CSSProperties}>{initials(fields.assignee)}</i>
          {fields.assignee}
        </span>
      )}
    </div>
  );
}

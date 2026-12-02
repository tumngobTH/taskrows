import { Fragment, useContext, useMemo, type ReactNode } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTaskStore } from "../store/store";
import { buildTree, splitCompleted, tasksOfList, type TreeNode } from "../sync/merge";
import { useUi } from "../store/ui";
import { matchesAssignee, matchesProject, NO_PROJECT } from "../fields/fields";
import { isMergedKey, parseListKey, taskKey } from "../lib/ids";
import { RowIdContext, columnDndId, memberDndId, slotDndId, taskDndId, type DndData } from "../dnd/BoardDnd";
import CompletedSection from "./CompletedSection";
import ListMenu from "./ListMenu";
import TaskItem from "./TaskItem";
import type { Group, ListKey, Task } from "../types";

/** Sortable ids of the draggable (synced) tasks, in render order. */
const dndIds = (ts: Task[]) => ts.filter((t) => !t.id.startsWith("tmp:")).map((t) => taskDndId(taskKey(t.accountId, t.id)));

function MemberDrop({ listKey, className, children }: { listKey: ListKey; className: string; children: ReactNode }) {
  const data: DndData = { type: "member", listKey };
  const { setNodeRef } = useDroppable({ id: memberDndId(listKey), data });
  return (
    <div ref={setNodeRef} className={className}>
      {children}
    </div>
  );
}

/** Top-level tasks grouped by project (alphabetical, "No project" last), keeping position order inside each group. */
function byProject(tree: TreeNode[], fields: Record<string, { project?: string }>): { name: string; nodes: TreeNode[] }[] {
  const groups = new Map<string, { name: string; nodes: TreeNode[] }>();
  for (const n of tree) {
    const p = fields[taskKey(n.task.accountId, n.task.id)]?.project;
    const id = p ? p.toLocaleLowerCase() : NO_PROJECT;
    const g = groups.get(id) ?? { name: p ?? NO_PROJECT, nodes: [] };
    g.nodes.push(n);
    groups.set(id, g);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === NO_PROJECT ? 1 : b === NO_PROJECT ? -1 : a.localeCompare(b)))
    .map(([, g]) => g);
}

export default function ListColumn({ group }: { group: Group }) {
  const tasks = useTaskStore((s) => s.tasks);
  const accounts = useTaskStore((s) => s.accounts);
  const showCompleted = useTaskStore((s) => s.settings.showCompleted);
  const fields = useTaskStore((s) => s.fields);
  const projectFilter = useUi((s) => s.projectFilter);
  const assigneeFilter = useUi((s) => s.assigneeFilter);
  const grouped = useUi((s) => s.groupByProject);
  const merged = isMergedKey(group.key);
  const colorOf = (accountId: string) => accounts.find((a) => a.id === accountId)?.color ?? "#888";
  const headerAccounts = [...new Set(group.accountIds)];

  const members = useMemo(
    () =>
      group.members.map((m) => {
        const split = splitCompleted(tasksOfList(tasks, m).filter((t) => !t.deleted));
        const own = (t: Task) => {
          const k = taskKey(t.accountId, t.id);
          return matchesProject(fields, k, projectFilter) && matchesAssignee(fields, k, assigneeFilter);
        };
        let open = split.open;
        const filtering = projectFilter !== null || assigneeFilter !== null;
        if (filtering) {
          // A subtask follows its parent: the parent's project and assignee decide.
          const ids = new Set(open.map((t) => t.id));
          const tops = new Set(open.filter((t) => (!t.parent || !ids.has(t.parent)) && own(t)).map((t) => t.id));
          open = open.filter((t) => tops.has(t.id) || (t.parent !== undefined && tops.has(t.parent)));
        }
        const done = filtering ? split.done.filter(own) : split.done;
        return { key: m, accountId: parseListKey(m).accountId, tree: buildTree(open), done };
      }),
    [group.members, tasks, fields, projectFilter, assigneeFilter],
  );

  const done = members.flatMap((m) => m.done);

  const rowId = useContext(RowIdContext);
  const slotData: DndData = { type: "slot", slotKey: group.key, rowId: rowId ?? "" };
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: slotDndId(group.key),
    data: slotData,
  });
  const columnData: DndData = { type: "column", slotKey: group.key };
  const { setNodeRef: setBodyRef } = useDroppable({ id: columnDndId(group.key), data: columnData });

  return (
    <div
      ref={setNodeRef}
      className={`list-column${isDragging ? " dragging" : ""}`}
      data-slot={group.key}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <header className="list-header" ref={setActivatorNodeRef} {...attributes} {...listeners}>
        <span className="list-title">{group.title}</span>
        <span className="list-count">{members.reduce((n, m) => n + m.tree.reduce((k, x) => k + 1 + x.children.length, 0), 0)}</span>
        {headerAccounts.map((id) => (
          <span key={id} className="dot" style={{ background: colorOf(id) }} />
        ))}
        {merged && <ListMenu group={group} />}
      </header>
      <div className="list-body" ref={setBodyRef}>
        {members.map((m, i) => {
          const dot = merged ? colorOf(m.accountId) : undefined;
          return (
            <MemberDrop key={m.key} listKey={m.key} className={`member${i > 0 ? " divided" : ""}`}>
              <ul>
                <SortableContext items={dndIds(m.tree.map((n) => n.task))} strategy={verticalListSortingStrategy}>
                  {(grouped ? byProject(m.tree, fields.tasks) : [{ name: null, nodes: m.tree }]).map((g) => (
                    <Fragment key={g.name ?? "all"}>
                      {g.name !== null && <li className="group-head">{g.name === NO_PROJECT ? "No project" : g.name}</li>}
                      {g.nodes.map(({ task, children }) => (
                        <Fragment key={task.id}>
                          <TaskItem task={task} depth={0} dotColor={dot} />
                          <SortableContext items={dndIds(children)} strategy={verticalListSortingStrategy}>
                            {children.map((c) => (
                              <TaskItem key={c.id} task={c} depth={1} dotColor={dot} />
                            ))}
                          </SortableContext>
                        </Fragment>
                      ))}
                    </Fragment>
                  ))}
                </SortableContext>
              </ul>
            </MemberDrop>
          );
        })}
        {showCompleted && done.length > 0 && <CompletedSection done={done} colorOf={merged ? colorOf : undefined} />}
      </div>
    </div>
  );
}

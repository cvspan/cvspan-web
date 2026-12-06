"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RiAddLine, RiDeleteBin6Line } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Dialog, Field, fieldClass } from "@/components/ui/dialog";
import { createTask, deleteTask, setTaskDone } from "@/app/actions/tasks";
import { Select } from "@/components/ui/select";
import { confirmAction } from "@/components/ui/feedback";

export type Assignable = { id: string; name: string };

export function NewTaskButton({
  people,
  projects = [],
  defaultAssigneeId,
  label = "New task",
}: {
  people: Assignable[];
  projects?: { id: string; name: string; code: string }[];
  defaultAssigneeId: string;
  label?: string;
}) {
  return (
    <Dialog
      trigger={
        <Button>
          <RiAddLine size={18} aria-hidden />
          {label}
        </Button>
      }
      title="New task"
      description="Tasks appear on the assignee's dashboard and in their deadline list."
      submitLabel="Create task"
      action={createTask}
    >
      <Field label="Title">
        <input name="title" required placeholder="What needs doing?" className={fieldClass} />
      </Field>

      <Field label="Assignee">
        <Select name="assigneeId" defaultValue={defaultAssigneeId} className={fieldClass}>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project" hint={projects.length === 0 ? "You're not on any projects yet." : undefined}>
          <Select name="projectId" defaultValue="" className={fieldClass}>
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name} ({project.code})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Due date">
          <input name="dueAt" type="date" className={fieldClass} />
        </Field>
      </div>

      <Field label="Priority">
        <Select name="priority" defaultValue="normal" className={fieldClass}>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </Select>
      </Field>
    </Dialog>
  );
}

export function TaskCheckbox({
  taskId,
  done,
  label,
}: {
  taskId: string;
  done: boolean;
  label: string;
}) {
  const router = useRouter();

  return (
    <input
      type="checkbox"
      defaultChecked={done}
      aria-label={`Mark “${label}” as ${done ? "not done" : "done"}`}
      onChange={async (event) => {
        await setTaskDone(taskId, event.target.checked);
        router.refresh();
      }}
      className="accent-brand size-4 cursor-pointer"
    />
  );
}

export function DeleteTaskButton({ taskId, label }: { taskId: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Delete “${label}”`}
      onClick={async () => {
        const ok = await confirmAction({
          title: `Delete “${label}”?`,
          body: "This cannot be undone.",
          confirmLabel: "Delete task",
          destructive: true,
        });
        if (!ok) return;
        startTransition(async () => {
          await deleteTask(taskId);
          router.refresh();
        });
      }}
      className="text-muted hover:text-error-text hover:bg-error-surface flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors disabled:opacity-50"
    >
      <RiDeleteBin6Line size={18} aria-hidden />
    </button>
  );
}

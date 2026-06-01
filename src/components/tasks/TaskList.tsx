"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { TaskCard } from "@/components/tasks/TaskCard";
import type { ScheduleTask } from "@/types";

interface TaskListProps {
  tasks: ScheduleTask[];
  onEdit: (task: ScheduleTask) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  highlightedTaskId?: string;
}

export function TaskList({
  tasks,
  onEdit,
  emptyTitle = "Nada por aqui",
  emptyDescription = "Adicione uma atividade para organizar este período.",
  highlightedTaskId,
}: TaskListProps) {
  if (tasks.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="space-y-3">
      {tasks.map((task) => <TaskCard key={task.id} task={task} onEdit={onEdit} highlighted={task.id === highlightedTaskId} />)}
    </div>
  );
}

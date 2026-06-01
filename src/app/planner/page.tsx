import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WeeklyPlanner } from "@/components/planner/WeeklyPlanner";

export default function PlannerPage() {
  return <div className="mx-auto max-w-4xl"><header className="mb-5"><Link href="/calendar" className="task-action mb-3 w-fit"><ArrowLeft size={15} /> Voltar</Link><p className="text-sm font-semibold text-teal-700 dark:text-teal-300">Organize com calma</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Planejar semana</h1></header><WeeklyPlanner /></div>;
}

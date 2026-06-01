import type { Category } from "@/types";

export const CATEGORY_COLORS = [
  "#7C9A92",
  "#8294B8",
  "#AA8EBC",
  "#C18B7A",
  "#B19A67",
  "#788C9A",
  "#8E9E73",
];

const DEFAULT_CATEGORY_NAMES = [
  "Canais dark",
  "Criação de aplicativos",
  "Estudo",
  "Pessoal",
  "Compromissos",
  "Descanso",
  "Trabalho",
  "Cuidados pessoais",
  "Serviços de casa",
  "Tempo livre",
];

export function createDefaultCategories(): Category[] {
  const createdAt = new Date().toISOString();

  return DEFAULT_CATEGORY_NAMES.map((name, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    name,
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    order: index,
    createdAt,
    updatedAt: createdAt,
  }));
}

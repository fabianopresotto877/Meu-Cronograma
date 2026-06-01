import type { Category } from "@/types";

export function CategoryBadge({ category }: { category?: Category }) {
  return (
    <span
      className="inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{
        color: category?.color ?? "#64748b",
        backgroundColor: `${category?.color ?? "#94a3b8"}1a`,
      }}
    >
      {category?.name ?? "Sem categoria"}
    </span>
  );
}

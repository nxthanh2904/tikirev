import { Subtitle } from "~/app/_components/typography";
import { ServiceCard } from "./service-card";
import { Skeleton } from "~/app/_components/ui/skeleton";
import type { RouterOutputs } from "~/app/_lib/trpc";

type ItemDescription =
  RouterOutputs["item"]["getItemsAndCategories"]["uncategorised"][number];

interface ServiceGroupProps {
  title: string;
  items: ItemDescription[];
  onServiceClick: (id: string) => void;
}

const ServiceGroupComponent = ({
  title,
  items,
  onServiceClick,
}: ServiceGroupProps) => {
  if (items.length === 0) return null;

  const sortedItems = [...items].sort((a, b) => {
    // 'not-supported' items should come last
    if (a.status === "not-supported" && b.status !== "not-supported") return 1;
    if (b.status === "not-supported" && a.status !== "not-supported") return -1;

    // For all other items, maintain alphabetical order by name
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-3">
      <Subtitle>{title}</Subtitle>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {sortedItems.map((item) => (
          <ServiceCard key={item.id} item={item} onClick={onServiceClick} />
        ))}
      </div>
    </div>
  );
};

const ServiceGroupSkeleton = ({ className }: { className?: string }) => (
  <div className={`space-y-3 ${className || ""}`}>
    <Skeleton className="h-6 w-32" />
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <ServiceCard.Skeleton key={i} />
      ))}
    </div>
  </div>
);

export const ServiceGroup = Object.assign(ServiceGroupComponent, {
  Skeleton: ServiceGroupSkeleton,
});

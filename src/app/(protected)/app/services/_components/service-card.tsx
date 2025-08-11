import { cn } from "~/app/_utils/cn";
import { Card } from "~/app/_components/ui/card";
import { Skeleton } from "~/app/_components/ui/skeleton";
import type { RouterOutputs } from "~/app/_lib/trpc";

type ItemDescription =
  RouterOutputs["item"]["getItemsAndCategories"]["uncategorised"][number];

interface ServiceCardProps {
  item: ItemDescription;
  onClick: (id: string) => void;
}

const statusConfig = {
  "to-configure": {
    dot: "bg-red-500",
    label: "Not configured",
  },
  paused: {
    dot: "bg-yellow-500",
    label: "Paused",
  },
  active: {
    dot: "bg-green-500",
    label: "Active",
  },
  "not-supported": {
    dot: "bg-muted-foreground",
    label: "Not supported",
  },
};

const ServiceCardComponent = ({ item, onClick }: ServiceCardProps) => {
  const config = statusConfig[item.status];
  const isClickable = item.status !== "not-supported";

  return (
    <Card
      className={cn(
        "group gap-0 p-4 py-4 transition-all",
        "border-border/50 rounded-lg shadow-none",
        isClickable && "hover:border-border hover:bg-muted/20 cursor-pointer",
        !isClickable && "cursor-not-allowed opacity-60",
      )}
      onClick={isClickable ? () => onClick(item.id) : undefined}
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="text-card-foreground mb-2 truncate text-sm font-medium">
            {item.name}
          </h3>
          <div className="flex items-center gap-2">
            <div className={cn("h-2 w-2 rounded-full", config.dot)} />
            <span className="text-muted-foreground text-xs">
              {config.label}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};

const ServiceCardSkeleton = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "border-border/50 bg-card gap-0 rounded-lg border p-4",
      className,
    )}
  >
    <div className="flex items-start justify-between">
      <div className="min-w-0 flex-1">
        <Skeleton className="mb-2 h-4 w-3/4" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-2 w-2 rounded-full" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    </div>
  </div>
);

export const ServiceCard = Object.assign(ServiceCardComponent, {
  Skeleton: ServiceCardSkeleton,
});

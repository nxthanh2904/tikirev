import { Spinner } from "./spinner";
import type { LucideIcon } from "lucide-react";
import { cn } from "../_utils/cn";

export const LoadingModal = ({
  isLoading = true,
  message,
  icon: Icon,
  iconClassName,
}: {
  message: string;
  isLoading?: boolean;
  icon?: LucideIcon;
  iconClassName?: string;
}) => {
  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6">
      <div className="bg-background flex max-w-md items-center gap-5 rounded-lg px-6 py-5">
        <div>
          {Icon ? (
            <Icon className={cn("size-6", iconClassName)} />
          ) : (
            <Spinner className="size-6" />
          )}
        </div>
        <p className="select-none">{message}</p>
      </div>
    </div>
  );
};

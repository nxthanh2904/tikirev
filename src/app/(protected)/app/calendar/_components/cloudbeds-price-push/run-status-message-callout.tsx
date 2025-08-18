import { cn } from "~/app/_utils/cn";

export const RunStatusMessageCallout = ({
  message,
  className,
}: {
  message?: string;
  className?: string;
}) =>
  message ? (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3",
        className,
      )}
    >
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      <span className="text-sm text-blue-700">{message}</span>
    </div>
  ) : null;

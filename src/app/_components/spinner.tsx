import { Loader2 } from "lucide-react";
import { cn } from "../_utils/cn";

export const Spinner = ({ className }: { className?: string }) => (
  <Loader2 className={cn("text-foreground h-4 w-4 animate-spin", className)} />
);

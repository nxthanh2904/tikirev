import { ChevronLeft } from "lucide-react";
import { cn } from "../_utils/cn";
import Link from "next/link";

export const BackButton = ({
  className,
  isDisabled,
  title,
  href,
}: {
  className?: string;
  isDisabled?: boolean;
  title?: string;
  href: string;
}) => (
  <Link aria-disabled={isDisabled} href={href}>
    <button
      disabled={isDisabled}
      aria-disabled={isDisabled}
      className={cn(
        "flex cursor-pointer items-center gap-1 transition hover:opacity-65 aria-disabled:cursor-default aria-disabled:opacity-55",
        className,
      )}
    >
      <ChevronLeft className="text-foreground size-4.5" />
      <p className="text-foreground text-[0.9rem]">{title ?? "Back"}</p>
    </button>
  </Link>
);

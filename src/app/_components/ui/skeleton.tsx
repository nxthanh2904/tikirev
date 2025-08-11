import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "~/app/_utils/cn";
import type { JSX } from "react";

const skeletonVariants = cva("animate-pulse rounded-sm", {
  variants: {
    variant: {
      default: "bg-muted",
      offset: "bg-[#dddddd]",
      gradient: "bg-gradient-to-r from-[#D1D1D1] to-muted",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type SkeletonVariants = VariantProps<typeof skeletonVariants>;

export const Skeleton = ({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> &
  SkeletonVariants & {
    as?: keyof JSX.IntrinsicElements;
  }) => (
  <div className={cn(skeletonVariants({ variant }), className)} {...props} />
);

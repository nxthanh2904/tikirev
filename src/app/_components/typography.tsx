import { forwardRef } from "react";
import { cn } from "../_utils/cn";
import { Skeleton } from "./ui/skeleton";

const TitleComponent = forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>((props, ref) => {
  return (
    <h1
      {...props}
      className={cn(
        props.className,
        "text-foreground text-3xl leading-tight font-bold tracking-normal",
      )}
      ref={ref}
    />
  );
});

const TitleSkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn("h-10 w-64", className)} />
);

export const Title = Object.assign(TitleComponent, {
  Skeleton: TitleSkeleton,
});

const SubtitleComponent = forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>((props, ref) => {
  return (
    <h3
      {...props}
      className={cn(
        props.className,
        "text-foreground text-lg leading-snug font-semibold tracking-tight",
      )}
      ref={ref}
    />
  );
});

const SubtitleSkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn("h-8 w-48", className)} />
);

export const Subtitle = Object.assign(SubtitleComponent, {
  Skeleton: SubtitleSkeleton,
});

const HeadingComponent = forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>((props, ref) => {
  return (
    <h4
      {...props}
      className={cn(
        props.className,
        "text-md text-foreground leading-normal font-semibold tracking-normal",
      )}
      ref={ref}
    />
  );
});

const HeadingSkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn("h-6 w-40", className)} />
);

export const Heading = Object.assign(HeadingComponent, {
  Skeleton: HeadingSkeleton,
});

const BodyComponent = forwardRef<
  HTMLParagraphElement,
  {
    muted?: boolean;
  } & React.HTMLAttributes<HTMLParagraphElement>
>((props, ref) => {
  return (
    <p
      {...props}
      className={cn(
        props.className,
        "text-md text-foreground leading-normal font-normal tracking-normal",
        props.muted && "text-foreground/65",
      )}
      ref={ref}
    />
  );
});

const BodySkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn("h-5 w-96", className)} />
);

export const Body = Object.assign(BodyComponent, {
  Skeleton: BodySkeleton,
});

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, type LucideIcon } from "lucide-react";
import { cn } from "~/app/_utils/cn";
import { Skeleton, type SkeletonVariants } from "./skeleton";
import type { ClassValue } from "clsx";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: [
          "bg-primary text-primary-foreground hover:bg-primary/90",
          "[--spinner-color:theme(colors.primary.foreground)]",
        ],
        destructive: [
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
          "[--spinner-color:theme(colors.destructive.foreground)]",
        ],
        outline: [
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
          "[--spinner-color:theme(colors.primary)]",
        ],
        secondary: [
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-secondary",
          "[--spinner-color:theme(colors.secondary.foreground)]",
        ],
        ghost: [
          "hover:bg-accent hover:text-accent-foreground",
          "[--spinner-color:theme(colors.primary)]",
        ],
        link: [
          "text-primary underline-offset-4 hover:underline",
          "[--spinner-color:theme(colors.primary)]",
        ],
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    ButtonVariants {
  asChild?: boolean;
  isLoading?: boolean;
  Icon?: LucideIcon;
  iconClassName?: ClassValue;
}

const ButtonComponent = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      isLoading,
      Icon,
      size,
      iconClassName,
      asChild = false,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const resolvedProps = {
      className: cn(buttonVariants({ variant, size }), className),
      ref: ref,
      ...props,
      disabled: isLoading ? true : props.disabled,
    };

    return (
      <Comp {...resolvedProps}>
        {!isLoading && !!Icon && (
          <Icon
            className={cn(
              "h-4 w-4 text-inherit",
              !!props.children && "mr-2",
              iconClassName,
            )}
          />
        )}
        {isLoading && (
          <Loader2
            className={cn(
              "h-4 w-4 animate-spin text-[--spinner-color]",
              !!props.children && "mr-2",
            )}
          />
        )}
        {props.children}
      </Comp>
    );
  },
);



ButtonComponent.displayName = "ButtonComponent";

const ButtonSkeleton = ({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: SkeletonVariants["variant"];
}) => <Skeleton variant={variant} className={cn("h-11 min-w-44", className)} />;

const Button = Object.assign(ButtonComponent, { Skeleton: ButtonSkeleton });

Button.displayName = "Button";

export { Button, buttonVariants };

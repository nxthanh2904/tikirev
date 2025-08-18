import { useToast } from "./use-toast";
import type { ToastProps } from "~/app/_components/ui/toast";

type ToastOptions = {
  title?: string;
  description?: string;
  variant?: ToastProps["variant"];
  duration?: number;
};

const PRESET_MESSAGES = {
  error: {
    variant: "destructive" as const,
    title: "Something went wrong",
    description: "Please contact support if this issue persists.",
  },
  success: {
    variant: "success" as const,
    title: "Success",
    description: "Operation completed successfully",
  },
  "success-redirect": {
    variant: "success" as const,
    title: "Success",
    description:
      "Operation completed successfully. You will be redirected shortly.",
  },
} as const;

type PresetType = keyof typeof PRESET_MESSAGES;

export const useGeneralToast = () => {
  const { toast: baseToast, dismiss } = useToast();

  function toast(type: PresetType, overrides?: ToastOptions): void;
  function toast(options: ToastOptions): void;
  function toast(
    typeOrOptions: PresetType | ToastOptions,
    overrides?: ToastOptions,
  ) {
    if (typeof typeOrOptions === "string") {
      const preset = PRESET_MESSAGES[typeOrOptions];
      baseToast({
        ...preset,
        ...overrides,
      });
    } else {
      baseToast({
        variant: "default",
        ...typeOrOptions,
      });
    }
  }

  return {
    toast,
    dismiss,
  };
};

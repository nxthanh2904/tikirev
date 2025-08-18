"use client";

import React, { type Dispatch, type SetStateAction, useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  type AlertDialogContentVariants,
} from "./ui/alert-dialog";
import { Button, type ButtonVariants } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

type OnClick = () => void | Promise<unknown>;

type ConfirmationModalProps = {
  title?: string;
  description: string;
  isLoading?: boolean;
  isSkeleton?: boolean;
  cancelButtonText?: string;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  size?: AlertDialogContentVariants["size"];
  actionButton: {
    onConfirm: OnClick;
    title?: string;
    variant?: ButtonVariants["variant"];
  };
  onCancel?: OnClick;
};

const ConfirmationModalSkeleton = () => (
  <div>
    <div>
      <Skeleton className="h-7 w-full" />
    </div>
    <div className="mt-3 mb-4">
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-full" />
    </div>
    <div className="flex justify-end gap-6">
      <Button.Skeleton variant={"offset"} />
      <Button.Skeleton variant={"offset"} />
    </div>
  </div>
);

export const ConfirmationModal = ({
  title,
  description,
  isOpen,
  setIsOpen,
  isLoading,
  isSkeleton,
  cancelButtonText,
  onCancel,
  actionButton,
  size,
}: ConfirmationModalProps) => {
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isCancelLoading, setIsCancelLoading] = useState(false);

  const handleButtonClick = async (
    event: React.MouseEvent<HTMLButtonElement, MouseEvent>,
    isCancel?: boolean,
  ) => {
    const setIsLoading = isCancel ? setIsCancelLoading : setIsActionLoading;
    const callback = isCancel ? onCancel : actionButton.onConfirm;

    event.stopPropagation();

    try {
      const result = callback?.();
      if (result instanceof Promise) {
        setIsLoading(true);
        await result;
      }
    } catch (error) {}
    setIsLoading(false);
    setIsOpen(false);
  };

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (isActionLoading || isCancelLoading) return;
        setIsOpen(open);
      }}
    >
      <AlertDialogContent size={size ?? "sm"}>
        {isSkeleton ? (
          <ConfirmationModalSkeleton />
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{title ?? "Are you sure?"}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button
                onClick={(e) => handleButtonClick(e, true)}
                variant={"outline"}
                isLoading={isCancelLoading}
                disabled={isLoading ?? isActionLoading}
              >
                {cancelButtonText ?? "Cancel"}
              </Button>
              <Button
                isLoading={isLoading ?? isActionLoading}
                disabled={isCancelLoading}
                onClick={(e) => handleButtonClick(e)}
                variant={actionButton.variant ?? "default"}
              >
                {actionButton.title ?? "Confirm"}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
};

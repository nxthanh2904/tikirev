"use client";

import { useRealtimeRun } from "@trigger.dev/react-hooks";
import { useEffect, useRef, useState } from "react";
import z from "zod";
import { Button } from "~/app/_components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/app/_components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/app/_components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "~/app/_components/ui/form";
import { Input } from "~/app/_components/ui/input";
import { Label } from "~/app/_components/ui/label";
import { Switch } from "~/app/_components/ui/switch";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { useZodForm } from "~/app/_hooks/use-zod-form";
import { clientApi, type RouterOutputs } from "~/app/_lib/trpc";
import { RunStatusMessageCallout } from "./run-status-message-callout";

type CloudbedsLoginTaskMetadata = {
  waitTokenId: string;
  codeLocation: "email" | "google" | "okta";
  error: boolean;
  errorType?: "invalid-code";
  statusMessage?: string;
};

const usePasswordForm = (savedPassword?: string) =>
  useZodForm(
    z.object({
      cloudbedsPassword: z.string().min(1),
      savePassword: z.boolean(),
    }),
    {
      defaultValues: {
        cloudbedsPassword: savedPassword || "",
        savePassword: true, // Default to true
      },
    },
  );

const useAuthCodeForm = () =>
  useZodForm(
    z.object({
      authCode: z.string().min(1),
    }),
    {
      defaultValues: {
        authCode: "",
      },
    },
  );
export const CloudbedsLoginStepContent = ({
  cloudbedsEmail,
  closeModal,
}: {
  cloudbedsEmail: string;
  closeModal: () => void;
}) => {
  const { toast } = useGeneralToast();
  const authCodeForm = useAuthCodeForm();
  const utils = clientApi.useUtils();
  const [criticalErrorAlert, setCriticalErrorAlert] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const [isInvalidCodeError, setIsInvalidCodeError] = useState(false);
  const [isInvalidPasswordError, setIsInvalidPasswordError] = useState(false);
  const previousWaitTokenId = useRef<string | null>(null);

  const { data: sessionStatus } =
    clientApi.cloudbeds.getCloudbedsSessionStatus.useQuery();

  const passwordForm = usePasswordForm(
    sessionStatus?.savedPassword || undefined,
  );

  const {
    mutate: initiateCloudbedsLoginTask,
    data: initiateCloudbedsLoginTaskData,
    isPending: isInitiatingCloudbedsLoginTask,
    reset: resetInitiateTask,
  } = clientApi.cloudbeds.initiateCloudbedsLoginTask.useMutation({
    onMutate() {
      setIsInvalidPasswordError(false);
    },
    onError() {
      toast("error");
    },
  });

  const {
    mutate: completeCloudbedsLoginTask,
    isPending: isCompletingCloudbedsLoginTask,
    reset: resetCompleteCloudbedsLoginTask,
    data: completeCloudbedsLoginTaskData,
  } = clientApi.cloudbeds.completeCloudbedsLoginTask.useMutation({
    onMutate() {
      setIsInvalidCodeError(false);
    },
    onError() {
      toast("error");
    },
  });

  // TODO: We might find flakeyness with this looking at old runs whilst isLoading, if so, store the waitToken in state to
  // to make sure the step stays in sync, then only look at this if there is valid "initiate" data
  const { run: cloudbedsLoginTaskRun } = useRealtimeRun(
    initiateCloudbedsLoginTaskData?.id,
    {
      accessToken: initiateCloudbedsLoginTaskData?.publicAccessToken,
      enabled: !!initiateCloudbedsLoginTaskData?.id,
    },
  );

  const metadata =
    cloudbedsLoginTaskRun?.metadata as null | CloudbedsLoginTaskMetadata;

  const step = metadata?.waitTokenId ? "complete-auth" : "start-auth";
  const runErrorMessage = cloudbedsLoginTaskRun?.error?.message;
  const wasRunSuccessful = cloudbedsLoginTaskRun?.status === "COMPLETED";
  const isPasswordStepLoading =
    isInitiatingCloudbedsLoginTask || !!initiateCloudbedsLoginTaskData;
  const isAuthStepLoading =
    isCompletingCloudbedsLoginTask || !!completeCloudbedsLoginTaskData;

  // Run metadata errors
  useEffect(() => {
    const newToken = metadata?.waitTokenId;
    if (!newToken) return;

    const hasWaitTokenChanged =
      previousWaitTokenId.current && newToken !== previousWaitTokenId.current;

    if (hasWaitTokenChanged) {
      setIsInvalidCodeError(true);
      resetCompleteCloudbedsLoginTask();
      authCodeForm.reset();
    }

    previousWaitTokenId.current = newToken;
  }, [metadata?.waitTokenId]);

  console.log(cloudbedsLoginTaskRun);
  // Run errors
  useEffect(() => {
    if (!runErrorMessage) return;

    if (runErrorMessage === "INCORRECT_PASSWORD") {
      setIsInvalidPasswordError(true);
      resetInitiateTask();
      // Clear the password field so user can enter a new one
      passwordForm.setValue("cloudbedsPassword", "");
    } else {
      if (runErrorMessage === "MFA_NOT_SETUP") {
        setCriticalErrorAlert({
          title: "MFA Not Set Up",
          description:
            "You need to set up Multi-Factor Authentication (MFA) in your Cloudbeds account before you can use this feature. Please log into your Cloudbeds account, enable MFA, then try again.",
        });
      } else if (runErrorMessage === "UNSUPPORTED_MFA") {
        setCriticalErrorAlert({
          title: "Unsupported MFA Method",
          description:
            "Your Cloudbeds account uses an MFA method that we don't currently support. Please contact support for assistance.",
        });
      } else if (runErrorMessage === "AUTH_TIMEOUT") {
        setCriticalErrorAlert({
          title: "Authentication Timeout",
          description:
            "The authentication process took too long (5 minutes). Please try again with a fresh authentication code.",
        });
      } else if (runErrorMessage === "ACCOUNT_LOCKED") {
        setCriticalErrorAlert({
          title: "Account Locked",
          description:
            "Your Cloudbeds account has been locked due to too many failed login attempts. Please sign out of your Cloudbeds account in a web browser, then sign back in and complete the account unlock process. After unlocking your account, try again here.",
        });
      } else {
        setCriticalErrorAlert({
          title: "Login Failed",
          description:
            "An unexpected error occurred during login. Please try again or contact support if the problem persists.",
        });
      }
    }
  }, [runErrorMessage, passwordForm]);

  // Successful run
  useEffect(() => {
    if (!wasRunSuccessful) return;

    utils.cloudbeds.getCloudbedsSessionStatus.setData(undefined, (prev) => {
      if (prev) {
        return {
          ...prev,
          hasActiveSession: true,
        };
      }
      return prev;
    });
  }, [wasRunSuccessful]);

  return (
    <>
      <DialogContent>
        <>
          <DialogHeader>
            <DialogTitle>Log in to Cloudbeds</DialogTitle>
          </DialogHeader>
          {step === "start-auth" && (
            <Form {...passwordForm}>
              <RunStatusMessageCallout
                message={
                  isInvalidPasswordError
                    ? "Waiting for new password"
                    : metadata?.statusMessage
                }
              />
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input disabled value={cloudbedsEmail || ""} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cloudbedsPassword">Password</Label>
                  <FormField
                    name="cloudbedsPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="password"
                            disabled={isPasswordStepLoading}
                            autoFocus={!sessionStatus?.savedPassword}
                            placeholder={
                              sessionStatus?.savedPassword
                                ? "Using saved password (or enter new password)"
                                : "Enter your Cloudbeds password"
                            }
                          />
                        </FormControl>
                        {isInvalidPasswordError && (
                          <p className="text-sm text-red-600">
                            Incorrect password. Please try again.
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <FormField
                    name="savePassword"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center space-x-2">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={isPasswordStepLoading}
                            />
                          </FormControl>
                          <Label
                            htmlFor="savePassword"
                            className="text-sm font-normal"
                          >
                            Save password for future use
                          </Label>
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {sessionStatus?.hasSavedPassword && !field.value
                            ? "Your saved password will be deleted"
                            : "Your password will be encrypted and stored securely"}
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  isLoading={isPasswordStepLoading}
                  autoFocus={!!sessionStatus?.savedPassword}
                  onClick={passwordForm.handleSubmit(
                    ({ cloudbedsPassword, savePassword }) => {
                      initiateCloudbedsLoginTask({
                        password: cloudbedsPassword,
                        savePassword,
                      });
                    },
                  )}
                >
                  Continue
                </Button>
              </DialogFooter>
            </Form>
          )}
          {step === "complete-auth" && (
            <Form {...authCodeForm}>
              <RunStatusMessageCallout message={metadata?.statusMessage} />
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="authCode">Authentication Code</Label>
                  <p className="text-muted-foreground text-sm">
                    {metadata?.codeLocation === "email" &&
                      "Enter the 6-digit code sent to your email address."}
                    {metadata?.codeLocation === "google" &&
                      "Enter the 6-digit code from your Google Authenticator app."}
                    {metadata?.codeLocation === "okta" &&
                      "Enter the 6-digit code from your Okta Verify app or authenticator."}
                  </p>
                  <FormField
                    name="authCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            disabled={isAuthStepLoading}
                            placeholder={
                              metadata?.codeLocation === "email"
                                ? "Enter the code sent to your email"
                                : metadata?.codeLocation === "google"
                                  ? "Enter the code from Google Authenticator"
                                  : metadata?.codeLocation === "okta"
                                    ? "Enter the code from Okta Verify"
                                    : "Enter your authentication code"
                            }
                          />
                        </FormControl>
                        {isInvalidCodeError && (
                          <p className="text-sm text-red-600">
                            Code was invalid, try again
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  isLoading={isAuthStepLoading}
                  onClick={authCodeForm.handleSubmit(({ authCode }) => {
                    completeCloudbedsLoginTask({
                      authCode,
                      tokenId: cloudbedsLoginTaskRun?.metadata
                        ?.waitTokenId as string,
                    });
                  })}
                >
                  Continue
                </Button>
              </DialogFooter>
            </Form>
          )}
        </>
      </DialogContent>

      <AlertDialog
        open={!!criticalErrorAlert}
        onOpenChange={() => setCriticalErrorAlert(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{criticalErrorAlert?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {criticalErrorAlert?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => {
                closeModal();
              }}
            >
              Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
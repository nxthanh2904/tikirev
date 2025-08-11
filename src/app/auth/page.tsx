"use client";

import { useState, useEffect } from "react";
import { Button } from "~/app/_components/ui/button";
import { Input } from "~/app/_components/ui/input";
import { Label } from "~/app/_components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/app/_components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "~/app/_components/ui/input-otp";
import { useZodForm } from "../_hooks/use-zod-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "../_components/ui/form";
import { createSupabaseBrowserClient } from "../_lib/supabase";
import { clientApi } from "~/app/_lib/trpc";
import { cn } from "../_utils/cn";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { getTRPCErrorDescriptor } from "../_utils/get-trpc-error-descriptor";
import { useGeneralToast } from "../_hooks/use-general-toast";
import { useRouter } from "next/navigation";
import { useSessionStore } from "../_components/session-provider";

const emailSchema = z.object({
  email: z.string().min(1, { message: "Email is required" }).email(),
});

const otpSchema = z.object({
  pin: z
    .string()
    .min(6, {
      message: "Your one-time password must be 6 characters.",
    })
    .regex(/^\d+$/, {
      message: "Your one-time password must contain only numbers.",
    }),
});

const initialEmail = "sid@tikirev.com";

export default function AuthPage() {
  const [isEmailLoading, setIsEmailLoading] = useState<boolean>(false);
  const [step, setStep] = useState<1 | 2>(1);
  const { supabase } = useSessionStore();
  const [email, setEmail] = useState<string>(initialEmail ?? "");
  const { toast } = useGeneralToast();
  const [isInvalidOtp, setIsInvalidOtp] = useState(false);
  const router = useRouter();

  const emailForm = useZodForm(emailSchema, {
    defaultValues: {
      email: initialEmail ?? "",
    },
  });

  const otpForm = useZodForm(otpSchema, {
    defaultValues: {
      pin: "",
    },
  });

  const {
    mutate: verify,
    isPending: isVerifyLoading,
    isSuccess: isVerifySuccess,
  } = clientApi.user.verify.useMutation({
    onMutate() {
      setIsInvalidOtp(false);
    },
    async onSuccess(data) {
      toast("success-redirect");
      const { user, session } = data;
      await supabase.auth.setSession(session);

      setTimeout(
        () =>
          router.push(
            user.encryptedCloudbedsApiKey ? "/app/dashboard" : "/connect-pms",
          ),
        1000,
      );
    },
    onError(error) {
      const descriptor = getTRPCErrorDescriptor(error);
      console.log(error, descriptor);

      if (descriptor.code === "BAD_REQUEST") {
        setIsInvalidOtp(true);
      } else {
        toast("error");
      }
    },
  });

  const handleEmailSubmit = async (data: z.infer<typeof emailSchema>) => {
    setIsEmailLoading(true);
    try {
      const { data: otpData, error } =
        await createSupabaseBrowserClient().auth.signInWithOtp({
          email: data.email,
          options: {
            shouldCreateUser: true,
          },
        });

      if (error) {
        console.error("OTP send error:", error);
        if (error.code === "over_email_send_rate_limit") {
          toast("error", {
            title: "Too many requests",
            description: error.message,
          });
        } else {
          toast("error");
        }
      } else {
        setEmail(data.email);
        setStep(2);
      }
    } catch (error) {
      console.error("Error sending OTP:", error);
      toast("error");
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleOtpSubmit = async (data: z.infer<typeof otpSchema>) => {
    verify({
      email,
      token: data.pin,
    });
  };

  return (
    <div className="bg-background flex min-h-screen w-full items-center justify-center p-4">
      <Card
        className={cn(
          step === 1 && "w-full max-w-[400px]",
          step === 2 && "w-fit",
        )}
      >
        <CardHeader>
          <CardTitle className="text-center text-2xl">
            {step === 1 && "Welcome"}
            {step === 2 && "Enter verification code"}
          </CardTitle>
          <CardDescription className="text-center">
            {step === 1 && "Enter your email to sign in or create an account"}
            {step === 2 && `We sent a verification code to ${email}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <Form {...emailForm}>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <FormField
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="email"
                            placeholder="Enter your email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Button
                  onClick={emailForm.handleSubmit(handleEmailSubmit)}
                  isLoading={isEmailLoading}
                  className="w-full"
                >
                  Send verification code
                </Button>
              </div>
            </Form>
          )}

          {step === 2 && (
            <Form {...otpForm}>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="pin">One-time password</Label>
                  <FormField
                    control={otpForm.control}
                    name="pin"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <InputOTP
                            maxLength={6}
                            {...field}
                            pattern={REGEXP_ONLY_DIGITS}
                            disabled={isVerifyLoading || isVerifySuccess}
                          >
                            <InputOTPGroup>
                              <InputOTPSlot
                                className="text-md h-12 w-12"
                                index={0}
                              />
                              <InputOTPSlot
                                className="text-md h-12 w-12"
                                index={1}
                              />
                              <InputOTPSlot
                                className="text-md h-12 w-12"
                                index={2}
                              />
                              <InputOTPSlot
                                className="text-md h-12 w-12"
                                index={3}
                              />
                              <InputOTPSlot
                                className="text-md h-12 w-12"
                                index={4}
                              />
                              <InputOTPSlot
                                className="text-md h-12 w-12"
                                index={5}
                              />
                            </InputOTPGroup>
                          </InputOTP>
                        </FormControl>
                        {isInvalidOtp && (
                          <p className="text-destructive">
                            Code is expired or invalid
                          </p>
                        )}
                      </FormItem>
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Button
                    onClick={otpForm.handleSubmit(handleOtpSubmit)}
                    isLoading={isVerifyLoading || isVerifySuccess}
                    disabled={otpForm.watch("pin").length !== 6}
                    className="w-full"
                  >
                    Verify code
                  </Button>
                  <Button
                    variant="outline"
                    disabled={isVerifyLoading || isVerifySuccess}
                    onClick={() => {
                      setStep(1);
                      otpForm.reset();
                    }}
                    className="w-full"
                  >
                    Back to email
                  </Button>
                </div>
              </div>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

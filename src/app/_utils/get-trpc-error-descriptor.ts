import { TRPCClientError } from "@trpc/client";
import {
  type TRPC_ERROR_CODE_KEY,
  TRPCError,
} from "@trpc/server/unstable-core-do-not-import";
import type { AppRouter } from "~/server/api/root";

export type TRPCClientErrorType = TRPCClientError<AppRouter>;


export type TRPCErrorDescriptor = {
  code: TRPC_ERROR_CODE_KEY;
  message?: string;
  errorPageHref: string;
};

const getRedirectPath = (tprcErrorCode: string) => {
  switch (tprcErrorCode) {
    case "NOT_FOUND":
      return "/404";
    case "UNAUTHORIZED":
      return "/auth";
    case "FORBIDDEN":
      return "/403";
    default:
      return "/500";
  }
};

export const getTRPCErrorDescriptor = (error: unknown): TRPCErrorDescriptor => {
  const isClientError = error instanceof TRPCClientError;
  const isServerError = error instanceof TRPCError;

  let descriptor: TRPCErrorDescriptor = {
    code: "INTERNAL_SERVER_ERROR",
    message: "An unknown error occurred",
    errorPageHref: "/500",
  };

  if (isClientError) {
    const clientErrorCode = (error as TRPCClientError<AppRouter>).data?.code;
    const clientErrorMessage = (error as TRPCClientError<AppRouter>).message;

    if (clientErrorCode) {
      descriptor.code = clientErrorCode;
      descriptor.errorPageHref = getRedirectPath(clientErrorCode);
    }

    if (clientErrorMessage) {
      descriptor.message = clientErrorMessage;
    }
  }

  if (isServerError) {
    const serverErrorCode = error.code;
    const serverErrorMessage = error.message;

    if (serverErrorCode) {
      descriptor.code = serverErrorCode;
      descriptor.errorPageHref = getRedirectPath(serverErrorCode);
    }

    if (serverErrorMessage) {
      descriptor.message = serverErrorMessage;
    }
  }

  return descriptor;
};

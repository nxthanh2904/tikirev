"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "../_components/ui/button";

export default function Page() {
  const router = useRouter();
  const queryParams = useSearchParams();
  const redirect = queryParams.get("redirect");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-4xl font-bold">404 - Page Not Found</h1>
      <p className="mt-4 text-gray-600">
        The page you're looking for doesn't exist.
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          if (redirect) {
            router.push(decodeURIComponent(redirect));
          } else {
            router.back();
          }
        }}
      >
        Go back
      </Button>
    </div>
  );
}

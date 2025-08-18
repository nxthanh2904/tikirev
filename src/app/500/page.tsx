import Link from "next/link";

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-4xl font-bold">500 - Internal Server Error</h1>
      <p className="mt-4 text-gray-600">
        Something went wrong. Please try again later.
      </p>
      <Link
        href="/app/dashboard"
        className="mt-6 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      >
        Return Home
      </Link>
    </div>
  );
}

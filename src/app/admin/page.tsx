"use client";

import Link from "next/link";
import { useState } from "react";
import { clientApi } from "~/app/_lib/trpc";
import { Input } from "~/app/_components/ui/input";
import { Button } from "~/app/_components/ui/button";

export default function AdminIndexPage() {
  const [value, setValue] = useState("");
  const [decryptResult, setDecryptResult] = useState<string | null>(null);
  const [encryptResult, setEncryptResult] = useState<string | null>(null);
  const decryptMutation = clientApi.admin.decryptValue.useMutation();
  const encryptMutation = clientApi.admin.encryptValue.useMutation();

  const handleDecrypt = async () => {
    if (!value) return;
    const res = await decryptMutation.mutateAsync({ value });
    setDecryptResult(res.plaintext);
  };

  const handleEncrypt = async () => {
    if (!value) return;
    const res = await encryptMutation.mutateAsync({ value });
    setEncryptResult(res.ciphertext);
  };

  return (
    <div className="container mx-auto max-w-2xl space-y-8 p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Admin</h1>
        <p className="text-muted-foreground text-sm">
          Quick links and tools for administrators.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Navigation</h2>
        <ul className="list-disc pl-6">
          <li>
            <Link href="/admin/users" className="underline">
              Manage Users
            </Link>
          </li>
        </ul>
      </div>

      <div className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Enter plaintext or encrypted value"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button onClick={handleDecrypt} disabled={decryptMutation.isPending}>
            Decrypt
          </Button>
          <Button onClick={handleEncrypt} disabled={encryptMutation.isPending}>
            Encrypt
          </Button>
        </div>

        {(decryptResult !== null || encryptResult !== null) && (
          <div className="grid gap-4 md:grid-cols-2">
            {decryptResult !== null && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Decrypted</div>
                <div className="bg-muted rounded-md border p-3 text-sm break-all whitespace-pre-wrap">
                  {decryptResult}
                </div>
              </div>
            )}
            {encryptResult !== null && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Encrypted</div>
                <div className="bg-muted rounded-md border p-3 text-sm break-all whitespace-pre-wrap">
                  {encryptResult}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

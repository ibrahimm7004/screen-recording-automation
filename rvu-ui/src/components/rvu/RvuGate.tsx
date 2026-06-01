"use client";

import React, { useEffect } from "react";
import { useRvuIdentity } from "./useRvuIdentity";
import { useRouter } from "next/navigation";

export default function RvuGate({
  children,
}: {
  children: (identity: NonNullable<ReturnType<typeof useRvuIdentity>["identity"]>) => React.ReactNode;
}) {
  const router = useRouter();
  const { state, error, identity, reason } = useRvuIdentity();

  useEffect(() => {
    // If session is missing inside admin shell, show the same full-screen handoff UI.
    if (state === "error" && reason === "missing") {
      router.replace(`/handoff?reason=${reason}`);
    }
  }, [state, reason, router]);

  if (state === "loading") {
    return (
      <div className="rounded-2xl border border-blue-500/30 bg-white p-6 dark:bg-gray-900">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Signing you in</h2>
        <p className="mt-2 text-gray-600 dark:text-gray-300">Verifying OpenEMR handoff token...</p>
      </div>
    );
  }

  if (state === "error" || !identity) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-white p-6 dark:bg-gray-900">
        <h2 className="text-xl font-semibold text-red-600 dark:text-red-400">Handoff Error</h2>
        <p className="mt-2 text-gray-700 dark:text-gray-300">{error}</p>
      </div>
    );
  }

  return <>{children(identity)}</>;
}


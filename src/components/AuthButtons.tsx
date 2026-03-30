"use client";

import Link from "next/link";
import { useUser } from "@auth0/nextjs-auth0/client";

export function AuthButtons() {
  const { user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="text-sm text-slate-500 dark:text-slate-400">
        Checking auth…
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/api/auth/login"
        className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
      >
        Sign in with Auth0
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[160px]">
        Signed in as {user.email}
      </span>
      <Link
        href="/api/auth/logout"
        className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
      >
        Sign out
      </Link>
    </div>
  );
}


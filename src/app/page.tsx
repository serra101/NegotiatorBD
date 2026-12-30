"use client";

import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard/Dashboard";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center">Loading feed...</div>}>
      <Dashboard />
    </Suspense>
  );
}

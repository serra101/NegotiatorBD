"use client";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useState } from "react";

export default function AdminShopsPage() {
  const [shops] = useState([]); // Will fetch from DB when shop collection is added

  return (
    <div className="p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Shop & Market Management</h1>
          <Button>Add Market</Button>
        </div>
        <Card>
          {shops.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-48 border border-dashed border-gray-300 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900/50">
               <p className="text-gray-500 font-medium">No registered markets yet.</p>
               <p className="text-sm text-gray-400 mt-1">Markets added by admins will appear here.</p>
             </div>
          ) : (
            <div className="space-y-3">
              {/* Dynamic shops will render here in the future */}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

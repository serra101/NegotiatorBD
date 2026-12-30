"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { cn } from "@/lib/utils";

const TABS = ["Platform", "Roles & Permissions", "Security"] as const;

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Platform");
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  return (
    <div className="p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="text-2xl font-bold">Admin Settings</h1>

        <div className="flex gap-2 border-b border-gray-200 dark:border-border-dark">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "border-b-2 px-4 py-2.5 text-sm font-medium transition",
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "Platform" && (
          <Card title="Platform Configuration">
            <div className="space-y-4">
              <Input id="platformName" label="Platform Name" defaultValue="Negotiator BD" />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Logo Upload</label>
                <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 text-center text-sm text-muted dark:border-border-dark">
                  Drag & drop logo or click to upload
                </div>
              </div>
              <Input id="apiUrl" label="API Base URL" placeholder="https://api.negotiator.bd" />
              <Button>Save Configuration</Button>
            </div>
          </Card>
        )}

        {tab === "Roles & Permissions" && (
          <Card title="Roles & Permissions">
            <div className="space-y-4 text-sm">
              <div className="rounded-lg border border-gray-200 p-4 dark:border-border-dark">
                <p className="font-semibold">Admin</p>
                <p className="text-muted">Full access to all platform features and settings</p>
              </div>
              <div className="rounded-lg border border-gray-200 p-4 dark:border-border-dark">
                <p className="font-semibold">Moderator</p>
                <p className="text-muted">Can moderate reports, reviews, and manage shops</p>
              </div>
              <div className="rounded-lg border border-gray-200 p-4 dark:border-border-dark">
                <p className="font-semibold">Member</p>
                <p className="text-muted">Can submit price reports and vote on community data</p>
              </div>
              <p className="text-muted">Assign roles from User Management.</p>
            </div>
          </Card>
        )}

        {tab === "Security" && (
          <Card title="Security">
            <div className="space-y-4">
              <Toggle
                label="Maintenance Mode"
                checked={maintenanceMode}
                onChange={setMaintenanceMode}
              />
              <div className="rounded-lg bg-gray-50 p-4 font-mono text-xs dark:bg-gray-800">
                <p className="mb-2 font-sans text-sm font-medium">System Logs</p>
                <p>[2026-07-20 02:00] Admin login: admin@negotiator.bd</p>
                <p>[2026-07-20 01:45] Report verified: iPhone 15 Pro</p>
                <p>[2026-07-20 01:30] New user registered: fatima_k</p>
              </div>
              <Button variant="secondary">Export Logs</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

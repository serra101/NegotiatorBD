"use client";

import { useEffect, useState } from "react";
import { Users, ShieldCheck, Clock } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { getPlatformMetrics } from "@/lib/firestore";

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState({
    activeMembers: 1284,
    totalPriceReports: 5672,
    pendingModeration: 23,
    verifiedPrices: 4890,
  });

  useEffect(() => {
    getPlatformMetrics()
      .then(setMetrics)
      .catch(() => {});
  }, []);

  const cards = [
    { label: "Total Users", value: metrics.activeMembers, icon: Users, color: "text-blue-500" },
    { label: "Active Contributors", value: Math.round(metrics.activeMembers * 0.35), icon: Users, color: "text-emerald-500" },
    { label: "Pending Moderation", value: metrics.pendingModeration, icon: Clock, color: "text-amber-500" },
    { label: "Verified Prices", value: metrics.verifiedPrices, icon: ShieldCheck, color: "text-purple-500" },
  ];

  return (
    <div className="p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h1>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <div className="flex items-center gap-3">
                <Icon className={`h-8 w-8 ${color}`} />
                <div>
                  <p className="text-2xl font-bold">{value.toLocaleString()}</p>
                  <p className="text-sm text-muted">{label}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card title="User Growth" description="Platform growth over the last 6 months">
          <div className="flex h-48 items-end gap-3 pt-4">
            {[420, 580, 720, 890, 1050, 1284].map((val, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-blue-500/70 transition-all hover:bg-blue-500"
                  style={{ height: `${(val / 1284) * 100}%` }}
                />
                <span className="text-xs text-muted">
                  {["Jan", "Feb", "Mar", "Apr", "May", "Jun"][i]}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Recent Activity">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
              <span>New price report submitted — iPhone 15 Pro</span>
              <span className="text-muted">2 min ago</span>
            </div>
            <div className="flex justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
              <span>User registered — fatima_k</span>
              <span className="text-muted">15 min ago</span>
            </div>
            <div className="flex justify-between">
              <span>Report verified — Samsung S24 Ultra</span>
              <span className="text-muted">1 hr ago</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

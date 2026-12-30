"use client";

import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/Card";
import { getPriceReports } from "@/lib/firestore";

export default function PopularPage() {
  const [markets, setMarkets] = useState<{ name: string; city: string; reports: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const reports = await getPriceReports();
        
        // Group by marketLocation
        const marketGroups = reports.reduce((acc, r) => {
          const key = r.marketLocation || "Unknown Market";
          if (!acc[key]) acc[key] = { name: key, city: r.region || "Unknown", reports: 0 };
          acc[key].reports++;
          return acc;
        }, {} as Record<string, { name: string; city: string; reports: number }>);

        const sortedMarkets = Object.values(marketGroups).sort((a, b) => b.reports - a.reports);
        setMarkets(sortedMarkets);
      } catch (e) {
        console.error("Failed to load popular markets:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <h1 className="text-2xl font-bold">Popular Markets</h1>
          
          {loading ? (
            <p className="py-8 text-center text-muted animate-pulse">Loading markets...</p>
          ) : markets.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/50">
              <p className="text-gray-500">No market data available yet.</p>
              <p className="text-sm text-gray-400">Be the first to post a price report from your local market!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {markets.map((m, i) => (
                <Card key={m.name}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span className="text-2xl font-bold text-primary">#{i + 1}</span>
                      <div>
                        <p className="font-semibold">{m.name}</p>
                        <p className="text-sm text-muted">{m.city}</p>
                      </div>
                    </div>
                    <span className="text-sm text-muted">{m.reports.toLocaleString()} reports</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}

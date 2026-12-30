"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { cn, formatCurrency } from "@/lib/utils";
import type { PriceReport } from "@/types";

interface MarketTrendsProps {
  reports: PriceReport[];
}

const PERIODS = ["7d", "30d", "90d"] as const;

export function MarketTrends({ reports }: MarketTrendsProps) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("7d");

  // If no reports exist at all, show empty state
  if (!reports || reports.length === 0) {
    return (
      <Card title="Market Trends" description="Average price trends for highly searched items">
        <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/50">
          <p className="text-sm text-gray-500">Not enough data to show market trends yet. Be the first to post!</p>
        </div>
      </Card>
    );
  }

  // Group reports by product name
  const productGroups = reports.reduce((acc, r) => {
    if (!acc[r.productName]) acc[r.productName] = [];
    acc[r.productName].push(r.finalPrice || r.askingPrice);
    return acc;
  }, {} as Record<string, number[]>);

  // Take top 3 most reported products
  const TREND_ITEMS = Object.entries(productGroups)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([name, prices]) => {
      // If we only have 1 or 2 prices, we'll duplicate it slightly to simulate a trend line visually for now,
      // since a real trend line needs historical dates.
      let trendPrices = [...prices];
      if (trendPrices.length < 7) {
        const avg = trendPrices.reduce((a, b) => a + b, 0) / trendPrices.length;
        while (trendPrices.length < 7) trendPrices.unshift(avg); // Pad with average
      } else {
        trendPrices = trendPrices.slice(-7); // take last 7
      }
      return { name, prices: trendPrices };
    });

  return (
    <Card title="Market Trends" description="Average price trends for highly searched items">
      <div className="mb-4 flex gap-2">
        {PERIODS.map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition",
              period === p
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
            )}
          >
            {p === "7d" ? "7 Days" : p === "30d" ? "30 Days" : "90 Days"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {TREND_ITEMS.map(({ name, prices }) => {
          const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
          const max = Math.max(...prices);
          const min = Math.min(...prices);

          return (
            <div
              key={name}
              className="rounded-lg border border-gray-200 p-4 dark:border-border-dark"
            >
              <p className="text-sm font-semibold truncate" title={name}>{name}</p>
              <p className="mt-1 text-lg font-bold text-primary">
                {formatCurrency(avg)}
              </p>
              <p className="text-xs text-muted">avg / {period}</p>

              <div className="mt-3 flex h-16 items-end gap-1">
                {prices.map((price, i) => {
                  const height = max === min ? 50 : ((price - min) / (max - min)) * 100;
                  return (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-primary/20 transition-all hover:bg-primary/40"
                      style={{ height: `${Math.max(height, 10)}%` }}
                      title={formatCurrency(price)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

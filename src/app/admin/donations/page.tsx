"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getDonations } from "@/lib/firestore";
import type { DonationRecord } from "@/types";

const GATEWAYS = [
  { id: "sslcommerz", name: "SSLCommerz", enabled: true },
  { id: "stripe", name: "Stripe", enabled: false },
  { id: "bkash", name: "bKash", enabled: true },
];

const TIERS = [
  { name: "Supporter", amount: 100, description: "Help keep the platform running" },
  { name: "Contributor", amount: 500, description: "Support community price transparency" },
  { name: "Champion", amount: 1000, description: "Champion of market transparency" },
];

export default function AdminDonationsPage() {
  const [donations, setDonations] = useState<DonationRecord[]>([]);

  useEffect(() => {
    getDonations().then(setDonations).catch(() => {});
  }, []);

  return (
    <div className="p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold">Donation Settings</h1>

        <Card title="Payment Gateways">
          <div className="space-y-3">
            {GATEWAYS.map((gw) => (
              <div
                key={gw.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 p-4 dark:border-border-dark"
              >
                <p className="font-semibold">{gw.name}</p>
                <Toggle label="" checked={gw.enabled} onChange={() => {}} />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Donation Tiers">
          <div className="space-y-3">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className="flex items-center justify-between rounded-lg border border-gray-200 p-4 dark:border-border-dark"
              >
                <div>
                  <p className="font-semibold">{tier.name}</p>
                  <p className="text-sm text-muted">{tier.description}</p>
                </div>
                <p className="text-lg font-bold text-primary">{formatCurrency(tier.amount)}</p>
              </div>
            ))}
            <Button variant="secondary">Add Tier</Button>
          </div>
        </Card>

        <Card title="Donation History">
          {donations.length === 0 ? (
            <p className="py-4 text-center text-muted">No donations recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {donations.map((d) => (
                <div key={d.id} className="flex justify-between text-sm">
                  <span>{d.userName} via {d.gateway}</span>
                  <span>{formatCurrency(d.amount)} · {formatDate(d.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

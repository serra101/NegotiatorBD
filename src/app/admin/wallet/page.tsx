"use client";

import { useEffect, useState } from "react";
import { Wallet, CheckCircle, XCircle, Filter } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";
import { getWalletBalance, getDonations, getApprovedRecharges, processRechargeRequest } from "@/lib/firestore";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import type { DonationRecord, RechargeRequest } from "@/types";

interface TransactionHistoryItem {
  id: string;
  type: "donation" | "recharge";
  userName: string;
  method: string;
  amountBDT: number;
  coins?: number;
  createdAt: Date;
}

export default function AdminWalletPage() {
  const [balance, setBalance] = useState(0);
  const [rechargeRequests, setRechargeRequests] = useState<RechargeRequest[]>([]);
  const [history, setHistory] = useState<TransactionHistoryItem[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<TransactionHistoryItem[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  // Filters
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [quickFilter, setQuickFilter] = useState<string>("all");

  const loadData = async () => {
    try {
      const [bal, dons, approvedReqs] = await Promise.all([
        getWalletBalance(),
        getDonations(),
        getApprovedRecharges()
      ]);
      
      const total = bal > 0 ? bal : dons.reduce((acc, d) => acc + d.amount, 0);
      setBalance(total);

      const txs: TransactionHistoryItem[] = [];
      
      dons.forEach(d => {
        txs.push({
          id: d.id,
          type: "donation",
          userName: d.userName,
          method: d.gateway,
          amountBDT: d.amount,
          createdAt: d.createdAt,
        });
      });

      approvedReqs.forEach(req => {
        const numPrice = parseInt(req.price.replace(/\D/g, ''), 10) || 0;
        txs.push({
          id: req.id,
          type: "recharge",
          userName: req.userName,
          method: req.method,
          amountBDT: numPrice,
          coins: req.amount,
          createdAt: req.createdAt,
        });
      });

      txs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      setHistory(txs);
      setFilteredHistory(txs);
    } catch (err) {
      console.error("Failed to load wallet data:", err);
    }
  };

  useEffect(() => {
    loadData();

    const q = query(
      collection(db, "rechargeRequests"),
      where("status", "==", "pending")
    );

    const unsub = onSnapshot(q, (snap) => {
      const reqs = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as RechargeRequest[];
      
      reqs.sort((a, b) => {
        const aTime = (a.createdAt as unknown as { toMillis?: () => number, getTime?: () => number })?.toMillis?.() || (a.createdAt as unknown as { getTime?: () => number })?.getTime?.() || 0;
        const bTime = (b.createdAt as unknown as { toMillis?: () => number, getTime?: () => number })?.toMillis?.() || (b.createdAt as unknown as { getTime?: () => number })?.getTime?.() || 0;
        return bTime - aTime;
      });
      
      setRechargeRequests(reqs);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleProcess = async (req: RechargeRequest, status: "approved" | "rejected") => {
    if (!confirm(`Are you sure you want to ${status} this request for ${req.amount} coins?`)) return;
    
    setProcessing(req.id);
    try {
      await processRechargeRequest(req.id, status, req.userId, req.amount, req.price);
      
      if (status === "approved") {
        const numPrice = parseInt(req.price.replace(/\D/g, ''), 10) || 0;
        if (numPrice > 0) {
          setBalance((prev) => prev + numPrice);
        }
      }
      loadData();
    } catch (err) {
      console.error(err);
      alert("Failed to process request");
    } finally {
      setProcessing(null);
    }
  };

  useEffect(() => {
    let result = [...history];
    const now = new Date();
    
    if (quickFilter !== "all") {
      result = result.filter(tx => {
        const txDate = new Date(tx.createdAt);
        if (quickFilter === "today") {
          return txDate.toDateString() === now.toDateString();
        }
        if (quickFilter === "week") {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return txDate >= weekAgo;
        }
        if (quickFilter === "month") {
          return txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear();
        }
        if (quickFilter === "year") {
          return txDate.getFullYear() === now.getFullYear();
        }
        return true;
      });
    } else if (startDate || endDate) {
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        result = result.filter(tx => new Date(tx.createdAt) >= start);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        result = result.filter(tx => new Date(tx.createdAt) <= end);
      }
    }
    
    setFilteredHistory(result);
  }, [history, quickFilter, startDate, endDate]);

  const handleQuickFilter = (filter: string) => {
    setQuickFilter(filter);
    setStartDate("");
    setEndDate("");
  };

  const handleCustomDateChange = () => {
    setQuickFilter("all");
  };

  return (
    <div className="p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="text-2xl font-bold">Platform Wallet & Recharges</h1>

        <Card>
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-emerald-100 p-4 dark:bg-emerald-900/30">
              <Wallet className="h-8 w-8 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted">Current Platform Balance</p>
              <p className="text-3xl font-bold">{formatCurrency(balance)}</p>
            </div>
          </div>
        </Card>

        <Card title="Pending Recharge Requests">
          {loading ? (
             <p className="py-8 text-center text-muted animate-pulse">Loading requests...</p>
          ) : rechargeRequests.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-32 border border-dashed border-gray-300 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900/50">
               <p className="text-sm text-gray-500">No pending requests.</p>
             </div>
          ) : (
            <div className="space-y-4">
              {rechargeRequests.map((req) => (
                <div key={req.id} className="flex flex-col sm:flex-row justify-between sm:items-center p-4 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                  <div className="mb-4 sm:mb-0">
                    <p className="font-semibold text-lg">{req.userName} <span className="text-sm font-normal text-muted">requested {req.amount} Coins</span></p>
                    <p className="text-sm text-muted">Amount: <span className="font-medium text-black dark:text-white">{req.price}</span> via <span className="uppercase">{req.method}</span></p>
                    <p className="text-sm text-muted mt-1">TrxID: <span className="font-mono bg-white dark:bg-black px-1 rounded text-primary">{req.transactionId}</span></p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => handleProcess(req, "rejected")} 
                      disabled={processing === req.id}
                      variant="secondary" 
                      className="text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <XCircle className="w-4 h-4 mr-1" /> Reject
                    </Button>
                    <Button 
                      onClick={() => handleProcess(req, "approved")}
                      disabled={processing === req.id}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle className="w-4 h-4 mr-1" /> Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Transaction History">
          <div className="mb-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button 
                variant={quickFilter === "all" && !startDate && !endDate ? "primary" : "secondary"} 
                onClick={() => handleQuickFilter("all")}
                size="sm"
              >
                All Time
              </Button>
              <Button 
                variant={quickFilter === "today" ? "primary" : "secondary"} 
                onClick={() => handleQuickFilter("today")}
                size="sm"
              >
                Today
              </Button>
              <Button 
                variant={quickFilter === "week" ? "primary" : "secondary"} 
                onClick={() => handleQuickFilter("week")}
                size="sm"
              >
                This Week
              </Button>
              <Button 
                variant={quickFilter === "month" ? "primary" : "secondary"} 
                onClick={() => handleQuickFilter("month")}
                size="sm"
              >
                This Month
              </Button>
              <Button 
                variant={quickFilter === "year" ? "primary" : "secondary"} 
                onClick={() => handleQuickFilter("year")}
                size="sm"
              >
                This Year
              </Button>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-lg border border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-medium">Custom Range:</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => { setStartDate(e.target.value); handleCustomDateChange(); }}
                  className="bg-white dark:bg-black border border-gray-300 dark:border-gray-700 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary w-full sm:w-auto"
                />
                <span className="text-gray-500 text-sm">to</span>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => { setEndDate(e.target.value); handleCustomDateChange(); }}
                  className="bg-white dark:bg-black border border-gray-300 dark:border-gray-700 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary w-full sm:w-auto"
                />
              </div>
              {(startDate || endDate) && (
                <Button variant="ghost" size="sm" onClick={() => handleQuickFilter("all")} className="text-red-500 ml-auto">
                  Clear
                </Button>
              )}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-32 border border-dashed border-gray-300 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900/50">
               <p className="text-sm text-gray-500">No transactions found for this period.</p>
             </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((tx) => (
                <div key={tx.id} className="flex justify-between items-center border border-gray-100 p-4 rounded-lg dark:border-gray-800 bg-white dark:bg-black hover:shadow-sm transition">
                  <div className="flex flex-col">
                    <span className="font-semibold">{tx.type === "recharge" ? "Coin Recharge" : "Donation"} <span className="font-normal text-gray-500">— {tx.userName}</span></span>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs uppercase bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-muted">{tx.method}</span>
                      <span className="text-xs text-gray-400">{new Date(tx.createdAt).toLocaleString()}</span>
                      {tx.coins && <span className="text-xs text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded ml-1">+{tx.coins} Coins</span>}
                    </div>
                  </div>
                  <span className="font-bold text-lg text-emerald-600">+{formatCurrency(tx.amountBDT)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

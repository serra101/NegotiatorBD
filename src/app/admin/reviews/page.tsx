"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getPriceReports, moderateReport } from "@/lib/firestore";
import type { PriceReport } from "@/types";
import { ExternalLink, Store } from "lucide-react";

export default function AdminReviewsPage() {
  const [reports, setReports] = useState<PriceReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPending();
  }, []);

  async function loadPending() {
    setLoading(true);
    try {
      const pending = await getPriceReports("pending");
      setReports(pending);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleModerate(report: PriceReport, action: "verified" | "rejected") {
    try {
      await moderateReport(report.id, action);
      // Remove from list
      setReports((prev) => prev.filter((r) => r.id !== report.id));
    } catch (err) {
      console.error("Moderation failed", err);
      alert("Failed to moderate report.");
    }
  }

  return (
    <div className="p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="text-2xl font-bold">Review Moderation</h1>
        
        {loading ? (
           <p className="py-8 text-center text-muted animate-pulse">Loading pending reports...</p>
        ) : reports.length === 0 ? (
           <div className="flex flex-col items-center justify-center h-48 border border-dashed border-gray-300 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900/50">
             <p className="text-gray-500 font-medium">No pending reports.</p>
             <p className="text-sm text-gray-400 mt-1">All caught up! New price submissions will appear here for review.</p>
           </div>
        ) : (
          <div className="space-y-6">
            {reports.map((report) => (
              <div
                key={report.id}
                className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-border-dark dark:bg-gray-900"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold">{report.productName}</h3>
                      <Badge variant="pending">Pending</Badge>
                    </div>
                    
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
                      <p><strong>By:</strong> {report.submittedByName}</p>
                      <p><strong>Location:</strong> {report.marketLocation}</p>
                      <p><strong>Type:</strong> <span className="capitalize">{report.priceType}</span></p>
                    </div>

                    <div className="flex items-center gap-4 text-sm font-bold bg-gray-50 dark:bg-gray-800/50 p-2 rounded-lg w-fit">
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Final: BDT {report.finalPrice}
                      </span>
                      {report.priceType === "negotiated" && (
                         <span className="text-gray-400 line-through">
                           Asking: BDT {report.askingPrice}
                         </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                      {report.shopName && (
                        <span className="flex items-center gap-1">
                          <Store className="h-4 w-4" /> {report.shopName}
                        </span>
                      )}
                      {report.purchaseUrl && (
                        <a href={report.purchaseUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline font-medium">
                          <ExternalLink className="h-4 w-4" /> Link
                        </a>
                      )}
                    </div>

                    {report.review && (
                      <p className="text-sm italic text-gray-700 dark:text-gray-300 border-l-2 border-gray-300 dark:border-gray-700 pl-3">
                        &quot;{report.review}&quot;
                      </p>
                    )}
                  </div>

                  <div className="flex flex-row sm:flex-col gap-2 shrink-0 border-t sm:border-t-0 sm:border-l border-gray-100 dark:border-gray-800 pt-4 sm:pt-0 sm:pl-4">
                    <Button onClick={() => handleModerate(report, "verified")} className="flex-1 sm:flex-none w-full sm:w-32 bg-emerald-600 hover:bg-emerald-700 text-white">Approve</Button>
                    <Button variant="danger" onClick={() => handleModerate(report, "rejected")} className="flex-1 sm:flex-none w-full sm:w-32">Reject</Button>
                  </div>
                </div>

                {/* Images */}
                {(report.photoUrls && report.photoUrls.length > 0) ? (
                  <div className="mt-2 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                    {report.photoUrls.map((url, i) => (
                      <img key={i} src={url} alt={`Proof ${i+1}`} className="h-48 rounded-lg object-contain bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800" />
                    ))}
                  </div>
                ) : report.photoUrl ? (
                  <div className="mt-2">
                    <img src={report.photoUrl} alt="Proof" className="max-h-48 rounded-lg object-contain bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800" />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

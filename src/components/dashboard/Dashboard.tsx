"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MainLayout } from "@/components/layout/MainLayout";
import { PostCard } from "@/components/dashboard/PostCard";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { getPlatformMetrics } from "@/lib/firestore";
import type { PriceReport } from "@/types";
import { Users, FileText, Calendar, Clock, Award, Activity, TrendingDown, Search, MapPin, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";

const toDate = (val: unknown): Date => {
  if (val && typeof (val as { toDate?: () => Date }).toDate === "function") return (val as { toDate: () => Date }).toDate();
  if (val instanceof Date) return val;
  return new Date();
};

export function Dashboard() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q")?.toLowerCase() || "";
  const postId = searchParams.get("post");
  
  const [reports, setReports] = useState<PriceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"newest" | "best" | "popular" | "least_voted">("newest");
  const [timeframe, setTimeframe] = useState<"daily" | "monthly" | "yearly" | "alltime">("alltime");
  const [totalUsers, setTotalUsers] = useState(0);
  const [visibleCount, setVisibleCount] = useState(15);

  useEffect(() => {
    const q = query(collection(db, "priceReports"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: toDate(d.data().createdAt),
      })) as PriceReport[];
      setReports(data);
      setLoading(false);
    }, (error) => {
      // console.error("Failed to load real-time reports:", error);
      setLoading(false);
    });

    getPlatformMetrics().then(metrics => {
      setTotalUsers(metrics.activeMembers);
    }).catch(() => {});

    return () => unsubscribe();
  }, []);



  const filtered = useMemo(() => {
    if (postId) {
      const specificPost = reports.find(r => r.id === postId);
      return specificPost ? [specificPost] : [];
    }

    let result = reports;

    if (user) {
      result = result.filter(r => r.verificationStatus === "verified" || (r.submittedBy === user.uid && r.verificationStatus === "pending"));
    } else {
      result = result.filter(r => r.verificationStatus === "verified");
    }

    if (searchQuery) {
      result = result.filter(r => {
        const prod = r.productName.toLowerCase();
        const loc = r.marketLocation.toLowerCase();
        const shop = (r.shopName || "").toLowerCase();
        return prod.includes(searchQuery) || loc.includes(searchQuery) || shop.includes(searchQuery);
      });
    }

    if (sortBy === "best") {
      result = [...result].sort((a, b) => (b.upvotedBy?.length || 0) - (a.upvotedBy?.length || 0));
    } else if (sortBy === "popular") {
      result = [...result].sort((a, b) => {
        const scoreA = (a.upvotedBy?.length || 0) + (a.commentCount || 0);
        const scoreB = (b.upvotedBy?.length || 0) + (b.commentCount || 0);
        return scoreB - scoreA;
      });
    } else {
      result = [...result].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    return result;
  }, [reports, user, searchQuery, sortBy, postId]);

  // Compute stats
  const now = new Date();
  const timeFilteredPosts = reports.filter(r => {
    if (timeframe === "alltime") return true;
    const diffTime = Math.abs(now.getTime() - r.createdAt.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (timeframe === "daily") return diffDays <= 1;
    if (timeframe === "monthly") return diffDays <= 30;
    if (timeframe === "yearly") return diffDays <= 365;
    return true;
  });

  useEffect(() => {
    setVisibleCount(15);
  }, [searchQuery, sortBy, timeframe, postId]);

  return (
    <MainLayout>
      <div className="bg-gray-100 min-h-screen dark:bg-black/95">
        <div className="mx-auto flex max-w-[1200px] gap-6 p-4 sm:p-6 justify-center">
          
          {/* Center Feed */}
          <div className="flex w-full max-w-[700px] flex-col gap-4">
            
            {searchQuery && (
              <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm dark:border-border-dark dark:bg-gray-900">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Search results for: <span className="font-bold text-gray-900 dark:text-white">&quot;{searchQuery}&quot;</span>
                </p>
              </div>
            )}

            {postId && (
              <div className="mb-2">
                <button 
                  onClick={() => window.history.back()} 
                  className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition"
                >
                  ← Back to Feed
                </button>
              </div>
            )}

            {!postId && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {/* Sorting Options */}
              <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-2 py-2 shadow-sm dark:border-border-dark dark:bg-gray-900 w-fit">
                <button
                  onClick={() => setSortBy("newest")}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-semibold transition flex items-center gap-1.5",
                    sortBy === "newest" ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white" : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  )}
                >
                  <Clock className="h-3.5 w-3.5" /> Newest
                </button>
                <button
                  onClick={() => setSortBy("best")}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-semibold transition flex items-center gap-1.5",
                    sortBy === "best" ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white" : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  )}
                >
                  <Award className="h-3.5 w-3.5" /> Best
                </button>
                <button
                  onClick={() => setSortBy("popular")}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-semibold transition flex items-center gap-1.5",
                    sortBy === "popular" ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white" : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  )}
                >
                  <Activity className="h-3.5 w-3.5" /> Popular
                </button>
                <button
                  onClick={() => setSortBy("least_voted")}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-semibold transition flex items-center gap-1.5",
                    sortBy === "least_voted" ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white" : "text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  )}
                >
                  <TrendingDown className="h-3.5 w-3.5" /> Least Voted
                </button>
              </div>
              </div>
            )}

            <div className="flex flex-col gap-4">
              {!loading && filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-16 shadow-sm dark:border-border-dark dark:bg-gray-900">
                  <p className="text-gray-500">
                    {postId ? "Post not found or has been deleted." : searchQuery ? "No posts match your search." : "No verified reports yet. Be the first to post!"}
                  </p>
                </div>
              )}
              {loading && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-16 shadow-sm dark:border-border-dark dark:bg-gray-900">
                  <p className="animate-pulse text-gray-500">Loading feed...</p>
                </div>
              )}
              {filtered.slice(0, visibleCount).map((report) => (
                <PostCard 
                  key={report.id} 
                  report={report} 
                  onDelete={() => {}}
                />
              ))}
              
              {visibleCount < filtered.length && (
                <div className="flex justify-center py-4">
                  <Button 
                    variant="ghost" 
                    onClick={() => setVisibleCount(prev => prev + 15)}
                    className="text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  >
                    Load More
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="hidden w-[350px] shrink-0 flex-col gap-4 xl:flex">
            
            {/* Platform Stats Widget */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-border-dark dark:bg-gray-900 overflow-hidden">
              <div className="bg-gradient-to-r from-primary/10 to-transparent p-5 border-b border-gray-100 dark:border-gray-800">
                <h2 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" /> Platform Stats
                </h2>
              </div>
              
              <div className="p-5 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 dark:bg-blue-900/30 p-2.5 rounded-lg text-blue-600 dark:text-blue-400">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Users</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalUsers}</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 dark:border-gray-800 pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2.5 rounded-lg text-primary">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Posts</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{timeFilteredPosts.length}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(["daily", "monthly", "yearly", "alltime"] as const).map(tf => (
                      <button
                        key={tf}
                        onClick={() => setTimeframe(tf)}
                        className={cn(
                          "px-3 py-1.5 rounded-md text-xs font-medium transition flex items-center gap-1",
                          timeframe === tf 
                            ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" 
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
                        )}
                      >
                        <Calendar className="h-3 w-3" />
                        {tf.charAt(0).toUpperCase() + tf.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500 shadow-sm dark:border-border-dark dark:bg-gray-900">
              <p>Negotiator BD © 2026. Empowering smart purchases across Bangladesh.</p>
            </div>
          </div>

        </div>
      </div>
    </MainLayout>
  );
}

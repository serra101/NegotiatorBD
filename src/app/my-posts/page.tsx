"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { PostCard } from "@/components/dashboard/PostCard";
import type { PriceReport } from "@/types";

const toDate = (val: unknown): Date => {
  if (val && typeof (val as { toDate?: () => Date }).toDate === "function") return (val as { toDate: () => Date }).toDate();
  if (val instanceof Date) return val;
  return new Date();
};

export default function MyPostsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<PriceReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const q = query(
      collection(db, "priceReports"),
      where("submittedBy", "==", user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        createdAt: toDate(d.data().createdAt)
      })) as PriceReport[];
      // Sort client-side to avoid requiring a composite index in Firestore
      data.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      setReports(data);
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  if (!user) {
    return (
      <div className="p-8 text-center text-gray-500">
        Please log in to view your posts.
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">My Posts</h1>
      
      {loading ? (
        <p className="text-center text-gray-500 py-8 animate-pulse">Loading your posts...</p>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-300 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900/50">
          <p className="text-gray-500 font-medium">You have posted nothing yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {reports.map((report) => (
            <PostCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}

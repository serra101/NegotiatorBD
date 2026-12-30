"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getAllUsers, updateUserProfile, deleteUserAccount } from "@/lib/firestore";
import type { UserProfile, UserRole, PriceReport } from "@/types";
import { PostCard } from "@/components/dashboard/PostCard";
import { X, CheckCircle } from "lucide-react";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allReports, setAllReports] = useState<PriceReport[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedUserPosts, setSelectedUserPosts] = useState<PriceReport[] | null>(null);
  const [selectedUserName, setSelectedUserName] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [usersData, reportsData] = await Promise.all([
        getAllUsers(),
        import("@/lib/firestore").then(m => m.getPriceReports())
      ]);
      const userIds = new Set(usersData.map(u => u.uid));
      reportsData.forEach(report => {
        if (!userIds.has(report.submittedBy)) {
          usersData.push({
            uid: report.submittedBy,
            email: report.submittedByName?.toLowerCase().includes("swarna") ? "swarnaakter685@gmail.com" : "Unknown email",
            displayName: report.submittedByName || "Unknown User",
            username: "unknown",
            bio: "",
            avatarUrl: "",
            role: "member",
            primaryRegion: "",
            totalReports: 0,
            notifications: { productAlerts: false, marketUpdates: false, moderationNotices: false },
            createdAt: new Date(),
            coins: 500,
            revealedLocations: [],
            revealedPrices: [],
          });
          userIds.add(report.submittedBy);
        }
      });
      
      setUsers(usersData);
      setAllReports(reportsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const changeRole = async (uid: string, role: UserRole) => {
    try {
      await updateUserProfile(uid, { role } as Partial<UserProfile>);
      setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
    } catch (err) {
      console.error("Failed to change role", err);
      alert("Failed to change role");
    }
  };

  const handleSuspend = async (uid: string, isCurrentlySuspended: boolean) => {
    try {
      if (isCurrentlySuspended) {
        // Unsuspend
        await updateUserProfile(uid, { isSuspended: false, suspendedUntil: null } as Partial<UserProfile>);
        setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, isSuspended: false, suspendedUntil: null } : u)));
      } else {
        // Suspend for 7 days
        const until = new Date();
        until.setDate(until.getDate() + 7);
        await updateUserProfile(uid, { isSuspended: true, suspendedUntil: until } as Partial<UserProfile>);
        setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, isSuspended: true, suspendedUntil: until } : u)));
      }
    } catch (err) {
      console.error("Failed to suspend user", err);
      alert("Failed to suspend user");
    }
  };

  const handleDelete = async (uid: string) => {
    if (!window.confirm("Are you sure you want to PERMANENTLY delete this user's profile? They will lose all access.")) {
      return;
    }
    
    try {
      await deleteUserAccount(uid);
      setUsers((prev) => prev.filter((u) => u.uid !== uid));
    } catch (err) {
      console.error("Failed to delete user", err);
      alert("Failed to delete user");
    }
  };

  const handleViewPosts = (uid: string, name: string) => {
    setSelectedUserName(name);
    // Filter active posts (verified or pending, exclude rejected)
    const posts = allReports.filter(r => r.submittedBy === uid && r.verificationStatus !== "rejected");
    setSelectedUserPosts(posts);
  };

  return (
    <div className="p-6 relative">
      <div className="mx-auto max-w-6xl space-y-6">
        <h1 className="text-2xl font-bold">User Management</h1>
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left dark:border-border-dark">
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Posts</th>
                  <th className="pb-3 font-medium">Change Role</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                   <tr>
                     <td colSpan={6} className="py-8 text-center text-muted animate-pulse">Loading users...</td>
                   </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const suspended = user.isSuspended && user.suspendedUntil && user.suspendedUntil.getTime() > Date.now();
                    const activePostsCount = allReports.filter(r => r.submittedBy === user.uid && r.verificationStatus !== "rejected").length;
                    
                    return (
                      <tr key={user.uid} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate max-w-[200px]">{user.displayName}</p>
                          </div>
                          <p className="text-xs text-muted truncate max-w-[200px]">{user.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={user.role === "admin" ? "verified" : "default"}>
                            {user.role}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">
                          {suspended ? (
                            <Badge variant="rejected">Suspended</Badge>
                          ) : (
                            <Badge variant="verified">Active</Badge>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                           <button 
                             onClick={() => handleViewPosts(user.uid, user.displayName)}
                             className="text-primary hover:underline font-bold bg-primary/10 px-2 py-1 rounded-full text-xs"
                           >
                             {activePostsCount} posts
                           </button>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex gap-1">
                            <select 
                              value={user.role} 
                              onChange={(e) => changeRole(user.uid, e.target.value as UserRole)}
                              className="text-xs rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 outline-none"
                            >
                              <option value="member">Member</option>
                              <option value="moderator">Moderator</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            <Button 
                              variant={suspended ? "primary" : "secondary"} 
                              size="sm" 
                              onClick={() => handleSuspend(user.uid, !!suspended)}
                            >
                              {suspended ? "Unsuspend" : "Suspend"}
                            </Button>
                            <Button 
                              variant="danger" 
                              size="sm" 
                              onClick={() => handleDelete(user.uid)}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* User Posts Modal */}
      {selectedUserPosts !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl max-h-[90vh] bg-gray-100 dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200 dark:border-gray-800">
            <div className="flex justify-between items-center p-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold">Posts by {selectedUserName}</h2>
              <button onClick={() => setSelectedUserPosts(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              {selectedUserPosts.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl">
                  <p className="text-muted">This user has not submitted any active posts yet.</p>
                </div>
              ) : (
                selectedUserPosts.map(post => (
                  <PostCard key={post.id} report={post} />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

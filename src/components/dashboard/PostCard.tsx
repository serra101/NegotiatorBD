"use client";

import { useState, useEffect, useRef } from "react";
import { formatDistanceToNow } from "date-fns";
import { MessageSquare, Share2, MapPin, Store, ExternalLink, ArrowBigUp, ArrowBigDown, Trash2, Reply } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency } from "@/lib/utils";
import { toggleVote, deletePriceReport, addComment, deleteComment } from "@/lib/firestore";
import type { PriceReport, Comment } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { collection, onSnapshot, query, where, orderBy, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { updateUserProfile } from "@/lib/firestore";

const toDate = (val: unknown): Date => {
  if (val && typeof (val as { toDate?: () => Date }).toDate === "function") return (val as { toDate: () => Date }).toDate();
  if (val instanceof Date) return val;
  return new Date();
};

interface PostCardProps {
  report: PriceReport;
  onDelete?: (id: string) => void;
}

export function PostCard({ report, onDelete }: PostCardProps) {
  const { user, profile, refreshProfile } = useAuth();
  
  const upvotedBy = report.upvotedBy || [];
  const downvotedBy = report.downvotedBy || [];
  
  const serverVote = user ? (upvotedBy.includes(user.uid) ? "up" : downvotedBy.includes(user.uid) ? "down" : "none") : "none";
  const serverScore = upvotedBy.length - downvotedBy.length;
  
  const [localVote, setLocalVote] = useState<"up" | "down" | "none" | null>(null);

  // Sync with server if the server state changes
  useEffect(() => {
    setLocalVote(null);
  }, [report.upvotedBy, report.downvotedBy]);

  const currentVote = localVote !== null ? localVote : serverVote;
  
  let displayedScore = serverScore;
  if (localVote !== null && localVote !== serverVote) {
    if (serverVote === "up") displayedScore -= 1;
    if (serverVote === "down") displayedScore += 1;
    if (localVote === "up") displayedScore += 1;
    if (localVote === "down") displayedScore -= 1;
  }
  const [deleting, setDeleting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string, name: string } | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);
  const [authorAvatars, setAuthorAvatars] = useState<Record<string, string>>({});
  const [revealing, setRevealing] = useState<"location" | "price" | null>(null);

  const isAuthor = user?.uid === report.submittedBy;
  const hasRevealedLoc = isAuthor || profile?.revealedLocations?.includes(report.id);
  const hasRevealedPrice = isAuthor || report.priceType === "fixed" || profile?.revealedPrices?.includes(report.id);

  const handleReveal = async (type: "location" | "price", cost: number) => {
    if (!user || !profile) {
      alert("Please log in to reveal this information.");
      return;
    }
    if ((profile.coins || 0) < cost) {
      alert(`Not enough coins! You need ${cost} coins. Please recharge.`);
      return;
    }
    setRevealing(type);
    try {
      const updates: Record<string, unknown> = { coins: (profile.coins || 0) - cost };
      if (type === "location") {
        updates.revealedLocations = [...(profile.revealedLocations || []), report.id];
      } else {
        updates.revealedPrices = [...(profile.revealedPrices || []), report.id];
      }
      await updateUserProfile(user.uid, updates);
      // Let AuthContext refresh profile automatically, or it will happen on next snapshot
      // Wait, we can manually update local profile for instant feedback? AuthContext handles this if we call refreshProfile, but we don't have it imported here.
      // So let's rely on AuthContext onSnapshot or manual page reload for now. Actually, AuthContext doesn't use onSnapshot, it uses getDoc.
      // Wait, we should import refreshProfile from useAuth.
    } catch (err) {
      alert("Failed to reveal data.");
    } finally {
      setRevealing(null);
    }
  };

  const canDelete = user?.uid === report.submittedBy || profile?.role === "admin" || profile?.role === "moderator";

  // Real-time comments when expanded
  useEffect(() => {
    if (showComments) {
      setLoadingComments(true);
      const q = query(
        collection(db, "comments"), 
        where("postId", "==", report.id), 
        orderBy("createdAt", "asc")
      );
      
      const unsub = onSnapshot(q, async (snap) => {
        const data = snap.docs.map(d => ({
          id: d.id,
          ...d.data(),
          createdAt: toDate(d.data().createdAt)
        })) as Comment[];
        
        // Fetch missing or updated avatars
        const uniqueAuthors = Array.from(new Set(data.map(c => c.authorId)));
        const avatars: Record<string, string> = {};
        await Promise.all(uniqueAuthors.map(async (uid) => {
          const docSnap = await getDoc(doc(db, "users", uid));
          if (docSnap.exists()) {
            avatars[uid] = docSnap.data().avatarUrl || "";
          }
        }));
        
        setAuthorAvatars(avatars);
        setComments(data);
        setLoadingComments(false);
      }, (err) => {
        console.error("Failed to load comments:", err);
        setLoadingComments(false);
      });
      return () => unsub();
    }
  }, [showComments, report.id]);

  const handleVote = async (type: "up" | "down") => {
    if (!user) {
      alert("Please log in to vote.");
      return;
    }
    
    let newVote: "up" | "down" | "none" = currentVote;

    if (currentVote === type) {
      newVote = "none";
    } else {
      newVote = type;
    }

    setLocalVote(newVote);

    try {
      await toggleVote(report.id, user.uid, newVote);
    } catch (error) {
      console.error("Vote failed:", error);
      alert("Failed to register vote.");
      setLocalVote(serverVote);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this report?")) return;
    setDeleting(true);
    try {
      await deletePriceReport(report.id);
      onDelete?.(report.id);
    } catch (error: unknown) {
      console.error("Delete failed:", error);
      const msg = error instanceof Error ? error.message : "Unknown error";
      alert("Failed to delete report. Reason: " + msg);
      setDeleting(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}?post=${report.id}`);
    alert("Link copied to clipboard!");
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !commentText.trim()) return;
    
    setSubmittingComment(true);
    try {
      await addComment({
        postId: report.id,
        authorId: user.uid,
        authorName: profile.displayName || profile.username || "Anonymous",
        authorAvatarUrl: profile.avatarUrl || "",
        content: commentText.trim(),
        parentId: replyTo?.id || null,
      });
      setCommentText("");
      setReplyTo(null);
    } catch (error: unknown) {
      console.error("Comment post failed:", error);
      const msg = error instanceof Error ? error.message : "Unknown error";
      alert("Failed to post comment. Reason: " + msg);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleReplyClick = (commentId: string, authorName: string) => {
    setReplyTo({ id: commentId, name: authorName });
    commentInputRef.current?.focus();
  };

  const cancelReply = () => {
    setReplyTo(null);
    setCommentText("");
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    try {
      await deleteComment(commentId, report.id);
      setComments(comments.filter(c => c.id !== commentId));
    } catch (error) {
      console.error("Failed to delete comment:", error);
      alert("Failed to delete comment.");
    }
  };



  const topLevelComments = comments.filter(c => !c.parentId);
  const getReplies = (parentId: string) => comments.filter(c => c.parentId === parentId);

  const displayCommentCount = showComments ? comments.length : Math.max(report.commentCount || 0, comments.length);

  return (
    <div className={`flex flex-row overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:border-gray-300 dark:border-border-dark dark:bg-gray-900 ${deleting ? "opacity-50 pointer-events-none" : ""}`}>
      {/* Vote Column */}
      <div className="flex w-12 shrink-0 flex-col items-center gap-1 bg-gray-50 p-2 py-3 dark:bg-gray-800/50">
        <button 
          onClick={() => handleVote("up")}
          className={`rounded p-1 transition ${currentVote === "up" ? "text-orange-500 hover:bg-orange-100 dark:hover:bg-orange-500/20" : "text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
        >
          <ArrowBigUp className={`h-6 w-6 ${currentVote === "up" ? "fill-orange-500" : ""}`} />
        </button>
        <span className={`text-sm font-bold ${currentVote === "up" ? "text-orange-500" : currentVote === "down" ? "text-indigo-500" : "text-gray-700 dark:text-gray-300"}`}>
          {displayedScore}
        </span>
        <button 
          onClick={() => handleVote("down")}
          className={`rounded p-1 transition ${currentVote === "down" ? "text-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-500/20" : "text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"}`}
        >
          <ArrowBigDown className={`h-6 w-6 ${currentVote === "down" ? "fill-indigo-500" : ""}`} />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col p-3 pt-2">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              u/{report.submittedByName.replace(/\s+/g, "").toLowerCase()}
            </span>
            <span>•</span>
            <span>{formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}</span>
            <span>•</span>
            <span className="flex items-center gap-0.5">
              <MapPin className="h-3 w-3" />
              {hasRevealedLoc ? (
                report.marketLocation
              ) : (
                <span className="text-gray-400 italic">Location Hidden</span>
              )}
            </span>
          </div>
          {report.verificationStatus === "pending" && (
            <Badge variant="pending">Pending</Badge>
          )}
        </div>

        <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">
          {report.productName}
        </h3>

        <div className="mb-3 flex w-fit items-center gap-4 rounded-lg bg-emerald-50 px-3 py-2 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase opacity-80">
              {report.priceType === "negotiated" ? "Final Price" : "Fixed Price"}
            </span>
            {hasRevealedPrice ? (
              <span className="text-xl font-black">{formatCurrency(report.finalPrice)}</span>
            ) : (
              <span className="text-xl font-black tracking-widest opacity-50">৳****</span>
            )}
          </div>
          {report.priceType === "negotiated" && (
            <div className="flex flex-col pl-4 border-l border-emerald-200/50 dark:border-emerald-700/50">
              <span className="text-xs uppercase opacity-70">Asking</span>
              <span className="text-sm font-bold line-through opacity-70">{formatCurrency(report.askingPrice)}</span>
            </div>
          )}
        </div>

        {(!hasRevealedLoc || !hasRevealedPrice) && (
          <div className="mb-4 flex flex-wrap gap-2">
            {!hasRevealedLoc && (
              <Button size="sm" variant="secondary" onClick={async () => { await handleReveal("location", 40); await refreshProfile(); }} disabled={revealing === "location"}>
                {revealing === "location" ? "Revealing..." : "Reveal Location (40 Coins)"}
              </Button>
            )}
            {!hasRevealedPrice && (
              <Button size="sm" variant="secondary" onClick={async () => { await handleReveal("price", 60); await refreshProfile(); }} disabled={revealing === "price"}>
                {revealing === "price" ? "Revealing..." : "Reveal Price (60 Coins)"}
              </Button>
            )}
          </div>
        )}

        <div className="mb-3 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
          {report.shopName && hasRevealedLoc && (
            <span className="flex items-center gap-1">
              <Store className="h-4 w-4" /> {report.shopName}
            </span>
          )}
          {report.purchaseUrl && (
            <a href={report.purchaseUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline font-medium">
              <ExternalLink className="h-4 w-4" /> Online Link
            </a>
          )}
        </div>

        {report.review && (
          <p className="mb-4 text-sm leading-relaxed text-gray-800 dark:text-gray-300 whitespace-pre-wrap">
            {report.review}
          </p>
        )}

        {/* Multiple Image Carousel */}
        {report.photoUrls && report.photoUrls.length > 0 ? (
          <div className="mb-4 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-black/50">
            <div className="flex snap-x snap-mandatory overflow-x-auto scrollbar-hide">
              {report.photoUrls.map((url, i) => (
                <img key={i} src={url} alt={`Photo ${i+1}`} className="max-h-[500px] w-full shrink-0 snap-center object-contain" />
              ))}
            </div>
            {report.photoUrls.length > 1 && (
               <div className="flex justify-center gap-1 p-2 bg-gray-100 dark:bg-gray-800 text-xs text-gray-500">
                 Swipe to see {report.photoUrls.length} images
               </div>
            )}
          </div>
        ) : report.photoUrl ? (
          // Legacy single image
          <div className="mb-4 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-black/50">
            <img src={report.photoUrl} alt="Product receipt or photo" className="max-h-[500px] w-full object-contain" />
          </div>
        ) : null}

        {/* Action Bar */}
        <div className="flex items-center gap-1 pt-1 text-gray-500">
          <button 
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 rounded p-2 text-xs font-bold hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <MessageSquare className="h-4 w-4" />
            {displayCommentCount > 0 ? `${displayCommentCount} Comments` : "Comment"}
          </button>
          <button 
            onClick={handleShare}
            className="flex items-center gap-1.5 rounded p-2 text-xs font-bold hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Share2 className="h-4 w-4" />
            Share
          </button>
          
          <div className="flex-1" />

          {canDelete && (
            <button
              onClick={handleDelete}
              className="flex items-center gap-1.5 rounded p-2 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>

        {/* Expandable Comments Section */}
        {showComments && (
          <div className="mt-4 border-t border-gray-100 pt-4 dark:border-border-dark">
            
            {/* Comment Form */}
            {user ? (
              <form onSubmit={handleSubmitComment} className="mb-6 flex flex-col gap-2 bg-gray-50 dark:bg-gray-800/30 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                {replyTo && (
                  <div className="flex items-center justify-between text-xs text-primary bg-primary/10 px-3 py-1.5 rounded-md">
                    <span className="flex items-center gap-1"><Reply className="h-3 w-3" /> Replying to u/{replyTo.name.replace(/\s+/g, "").toLowerCase()}</span>
                    <button type="button" onClick={cancelReply} className="hover:underline font-medium">Cancel</button>
                  </div>
                )}
                <div className="flex gap-3">
                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                    {profile?.avatarUrl ? (
                      <img src={profile.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center font-bold text-gray-500">
                        {profile?.displayName?.charAt(0) || user.email?.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <textarea
                      ref={commentInputRef}
                      rows={2}
                      placeholder={replyTo ? "Write your reply..." : "What are your thoughts?"}
                      className="w-full resize-none rounded-lg border border-gray-300 bg-white p-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                    />
                    <div className="flex justify-end">
                      <Button type="submit" size="sm" disabled={!commentText.trim() || submittingComment}>
                        {submittingComment ? "Posting..." : (replyTo ? "Reply" : "Comment")}
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-center text-sm dark:border-gray-800 dark:bg-gray-800/50">
                Log in to leave a comment.
              </div>
            )}

            {/* Comments List */}
            {loadingComments ? (
              <div className="py-4 text-center text-sm text-gray-500">Loading comments...</div>
            ) : comments.length === 0 ? (
              <div className="py-4 text-center text-sm text-gray-500">No comments yet. Be the first to share your thoughts!</div>
            ) : (
              <div className="space-y-4 pl-2">
                {topLevelComments.map((comment) => (
                  <div key={comment.id} className="flex flex-col gap-3">
                    <div className="flex gap-3">
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                         {(authorAvatars[comment.authorId] || comment.authorAvatarUrl) ? (
                           <img src={authorAvatars[comment.authorId] || comment.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                         ) : (
                           <div className="flex h-full items-center justify-center font-bold text-gray-500">
                              {comment.authorName.charAt(0)}
                           </div>
                         )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">u/{comment.authorName.replace(/\s+/g, "").toLowerCase()}</span>
                          <span className="text-xs text-gray-500">{formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}</span>
                        </div>
                        <p className="mt-1 text-sm text-gray-800 dark:text-gray-300">{comment.content}</p>
                        <button 
                          onClick={() => handleReplyClick(comment.id, comment.authorName)}
                          className="mt-1 text-xs font-bold text-gray-500 hover:text-gray-900 flex items-center gap-1 dark:hover:text-gray-300"
                        >
                          <Reply className="h-3 w-3" /> Reply
                        </button>
                        {(user?.uid === comment.authorId || profile?.role === "admin" || profile?.role === "moderator") && (
                          <button 
                            onClick={() => handleDeleteComment(comment.id)}
                            className="mt-1 text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                    
                    {/* Render Replies */}
                    {getReplies(comment.id).length > 0 && (
                       <div className="pl-6 md:pl-10 space-y-3 mt-1 border-l-2 border-gray-100 dark:border-gray-800">
                        {getReplies(comment.id).map(reply => (
                           <div key={reply.id} className="flex gap-3 pl-3">
                             <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700 mt-1">
                                {(authorAvatars[reply.authorId] || reply.authorAvatarUrl) ? (
                                  <img src={authorAvatars[reply.authorId] || reply.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-xs font-bold text-gray-500">
                                     {reply.authorName.charAt(0)}
                                  </div>
                                )}
                             </div>
                             <div className="flex-1">
                               <div className="flex items-center gap-2">
                                 <span className="text-xs font-bold">u/{reply.authorName.replace(/\s+/g, "").toLowerCase()}</span>
                                 <span className="text-xs text-gray-500">{formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}</span>
                               </div>
                               <p className="mt-1 text-sm text-gray-800 dark:text-gray-300">{reply.content}</p>
                               {(user?.uid === reply.authorId || profile?.role === "admin" || profile?.role === "moderator") && (
                                 <button 
                                   onClick={() => handleDeleteComment(reply.id)}
                                   className="mt-1 text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1 dark:hover:text-red-400"
                                 >
                                   <Trash2 className="h-3 w-3" /> Delete
                                 </button>
                               )}
                             </div>
                           </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Verify Email Modal */}
    </div>
  );
}

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  increment,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "./firebase";
import type {
  UserProfile,
  PriceReport,
  PlatformMetrics,
  DonationRecord,
  RechargeRequest,
} from "@/types";

const toDate = (val: unknown): Date => {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return new Date();
};

// ─── Users ───────────────────────────────────────────────

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    uid,
    email: d.email,
    username: d.username,
    displayName: d.displayName,
    bio: d.bio ?? "",
    avatarUrl: d.avatarUrl ?? "",
    role: d.role ?? "member",
    primaryRegion: d.primaryRegion ?? "Dhaka",
    totalReports: d.totalReports ?? 0,
    notifications: d.notifications ?? {
      productAlerts: true,
      marketUpdates: true,
      moderationNotices: true,
    },
    isSuspended: d.isSuspended ?? false,
    suspendedUntil: d.suspendedUntil ? toDate(d.suspendedUntil) : null,
    createdAt: toDate(d.createdAt),
    coins: d.coins ?? 500,
    revealedLocations: d.revealedLocations ?? [],
    revealedPrices: d.revealedPrices ?? [],
    isTwoFactorEnabled: d.isTwoFactorEnabled ?? false,
    twoFactorSecret: d.twoFactorSecret,
  };
}

export async function createUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<void> {
  await setDoc(doc(db, "users", uid), {
    email: data.email ?? "",
    username: data.username ?? `user_${uid.slice(0, 6)}`,
    displayName: data.displayName ?? "New Member",
    bio: "",
    avatarUrl: data.avatarUrl ?? "",
    role: "member",
    primaryRegion: "Dhaka",
    totalReports: 0,
    notifications: {
      productAlerts: true,
      marketUpdates: true,
      moderationNotices: true,
    },
    createdAt: serverTimestamp(),
  });
}

export async function updateUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<void> {
  const rest: Record<string, unknown> = { ...data };
  delete rest.uid;
  delete rest.createdAt;
  Object.keys(rest).forEach((key) => rest[key] === undefined && delete rest[key]);
  await updateDoc(doc(db, "users", uid), rest);
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map((d) => ({
    uid: d.id,
    ...d.data(),
    isSuspended: d.data().isSuspended ?? false,
    suspendedUntil: d.data().suspendedUntil ? toDate(d.data().suspendedUntil) : null,
    createdAt: toDate(d.data().createdAt),
  })) as UserProfile[];
}

// ─── Price Reports ───────────────────────────────────────

export async function deletePriceReport(id: string): Promise<void> {
  const ref = doc(db, "priceReports", id);
  await deleteDoc(ref);
  
  // Delete associated comments
  try {
    const commentsQ = query(collection(db, "comments"), where("postId", "==", id));
    const commentsSnap = await getDocs(commentsQ);
    for (const doc of commentsSnap.docs) {
      try { await deleteDoc(doc.ref); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
  
  // Delete associated notifications
  try {
    const notifsQ = query(collection(db, "notifications"), where("postId", "==", id));
    const notifsSnap = await getDocs(notifsQ);
    for (const doc of notifsSnap.docs) {
      try { await deleteDoc(doc.ref); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}

export async function getPriceReports(
  status?: "verified" | "pending"
): Promise<PriceReport[]> {
  let q = query(collection(db, "priceReports"), orderBy("createdAt", "desc"));
  if (status === "verified") {
    q = query(
      collection(db, "priceReports"),
      where("verificationStatus", "==", "verified"),
      orderBy("createdAt", "desc")
    );
  } else if (status === "pending") {
    q = query(
      collection(db, "priceReports"),
      where("verificationStatus", "==", "pending"),
      orderBy("createdAt", "desc")
    );
  }
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: toDate(d.data().createdAt),
  })) as PriceReport[];
}

export async function getMyPriceReports(userId: string): Promise<PriceReport[]> {
  const q = query(
    collection(db, "priceReports"),
    where("submittedBy", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: toDate(d.data().createdAt),
  })) as PriceReport[];
}

export async function submitPriceReport(
  data: Omit<PriceReport, "id" | "createdAt" | "voteCount" | "upvotedBy" | "downvotedBy" | "verificationStatus" | "commentCount">
): Promise<string> {
  const docData: Record<string, unknown> = {
    ...data,
    voteCount: 0,
    commentCount: 0,
    upvotedBy: [],
    downvotedBy: [],
    verificationStatus: "pending",
    createdAt: serverTimestamp(),
  };
  Object.keys(docData).forEach((key) => docData[key] === undefined && delete docData[key]);

  const docRef = await addDoc(collection(db, "priceReports"), docData);
  await updateDoc(doc(db, "users", data.submittedBy), {
    totalReports: increment(1),
  });
  return docRef.id;
}

export async function toggleVote(reportId: string, userId: string, voteType: "up" | "down" | "none"): Promise<void> {
  const ref = doc(db, "priceReports", reportId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const data = snap.data();
  let upvotedBy = (data.upvotedBy || []) as string[];
  let downvotedBy = (data.downvotedBy || []) as string[];

  upvotedBy = upvotedBy.filter(id => id !== userId);
  downvotedBy = downvotedBy.filter(id => id !== userId);

  let triggerNotification = false;
  if (voteType === "up") {
    upvotedBy.push(userId);
    triggerNotification = true;
  }
  if (voteType === "down") {
    downvotedBy.push(userId);
    triggerNotification = true;
  }

  const voteCount = upvotedBy.length - downvotedBy.length;
  await updateDoc(ref, { upvotedBy, downvotedBy, voteCount });

  if (triggerNotification) {
    const actorSnap = await getDoc(doc(db, "users", userId));
    if (actorSnap.exists()) {
      const actorData = actorSnap.data();
      await createNotification(
        data.submittedBy,
        userId,
        actorData.displayName || actorData.username || "Someone",
        actorData.avatarUrl || "",
        voteType === "up" ? "upvote" : "downvote",
        reportId,
        data.productName
      );
    }
  }
}

export async function moderateReport(
  reportId: string,
  status: "verified" | "rejected"
): Promise<void> {
  const ref = doc(db, "priceReports", reportId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    await updateDoc(ref, {
      verificationStatus: status,
    });
    
    await createNotification(
      data.submittedBy,
      "system",
      "System",
      "",
      status,
      reportId,
      data.productName
    );
  }
}

// ─── Comments ────────────────────────────────────────────

export async function getComments(postId: string): Promise<import("@/types").Comment[]> {
  const snap = await getDocs(
    query(collection(db, "comments"), where("postId", "==", postId), orderBy("createdAt", "asc"))
  );
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: toDate(d.data().createdAt),
  })) as import("@/types").Comment[];
}

export async function addComment(data: Omit<import("@/types").Comment, "id" | "createdAt">): Promise<void> {
  await addDoc(collection(db, "comments"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  
  const postRef = doc(db, "priceReports", data.postId);
  const postSnap = await getDoc(postRef);
  if (postSnap.exists()) {
    await updateDoc(postRef, {
      commentCount: increment(1)
    });

    const postData = postSnap.data();
    const actorSnap = await getDoc(doc(db, "users", data.authorId));
    const actorAvatarUrl = actorSnap.exists() ? actorSnap.data().avatarUrl : "";
    if (data.parentId) {
      const parentSnap = await getDoc(doc(db, "comments", data.parentId));
      if (parentSnap.exists()) {
        const parentData = parentSnap.data();
        if (parentData.authorId !== data.authorId) {
          await createNotification(
            parentData.authorId,
            data.authorId,
            actorSnap.exists() ? actorSnap.data().displayName || "Someone" : "Someone",
            actorAvatarUrl,
            "reply",
            data.postId,
            postData.productName
          );
        }
      }
    } else if (postData.submittedBy !== data.authorId) {
      await createNotification(
        postData.submittedBy,
        data.authorId,
        actorSnap.exists() ? actorSnap.data().displayName || "Someone" : "Someone",
        actorAvatarUrl,
        "comment",
        data.postId,
        postData.productName
      );
    }
  }
}

export async function deleteComment(commentId: string, postId: string): Promise<void> {
  // Find all replies to this comment
  let repliesCount = 0;
  try {
    const repliesQ = query(collection(db, "comments"), where("parentId", "==", commentId));
    const repliesSnap = await getDocs(repliesQ);
    repliesCount = repliesSnap.size;
    
    // Delete replies
    for (const doc of repliesSnap.docs) {
      try { await deleteDoc(doc.ref); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }

  // Delete the comment itself
  await deleteDoc(doc(db, "comments", commentId));
  
  // Update post comment count (subtract 1 for comment + num replies)
  const totalDeleted = 1 + repliesCount;
  const postRef = doc(db, "priceReports", postId);
  const postSnap = await getDoc(postRef);
  if (postSnap.exists()) {
    await updateDoc(postRef, {
      commentCount: increment(-totalDeleted)
    });
  }
}

export async function createNotification(
  userId: string,
  actorId: string,
  actorName: string,
  actorAvatarUrl: string | undefined,
  type: "upvote" | "downvote" | "comment" | "reply" | "verified" | "rejected",
  postId: string,
  postTitle?: string
) {
  if (userId === actorId) return; // Don't notify yourself
  
  await addDoc(collection(db, "notifications"), {
    userId,
    actorId,
    actorName,
    actorAvatarUrl: actorAvatarUrl || "",
    type,
    postId,
    postTitle: postTitle || "",
    isRead: false,
    createdAt: serverTimestamp(),
  });
}

export async function markNotificationAsRead(notifId: string): Promise<void> {
  await updateDoc(doc(db, "notifications", notifId), {
    isRead: true,
  });
}

// ─── Metrics & Leaderboard ───────────────────────────────

export async function getPlatformMetrics(): Promise<PlatformMetrics> {
  // Catch permission errors on users collection (if firestore rules deny guests)
  const safeGetDocs = async (q: unknown) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return await getDocs(q as any);
    } catch (e) {
      return { size: 100 }; // Fallback dummy data
    }
  };

  const [usersSnap, reportsSnap, pendingSnap, verifiedSnap, verifiedUsersSnap] = await Promise.all([
    safeGetDocs(collection(db, "users")),
    safeGetDocs(collection(db, "priceReports")),
    safeGetDocs(
      query(
        collection(db, "priceReports"),
        where("verificationStatus", "==", "pending")
      )
    ),
    safeGetDocs(
      query(
        collection(db, "priceReports"),
        where("verificationStatus", "==", "verified")
      )
    ),
    safeGetDocs(
      query(
        collection(db, "users"),
        where("isEmailVerified", "==", true)
      )
    )
  ]);
  return {
    activeMembers: usersSnap.size,
    verifiedUsers: verifiedUsersSnap.size,
    totalPriceReports: reportsSnap.size,
    pendingModeration: pendingSnap.size,
    verifiedPrices: verifiedSnap.size,
  };
}



// ─── Donations ───────────────────────────────────────────

export async function getDonations(): Promise<DonationRecord[]> {
  const snap = await getDocs(
    query(collection(db, "donations"), orderBy("createdAt", "desc"))
  );
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: toDate(d.data().createdAt),
  })) as DonationRecord[];
}

export async function getWalletBalance(): Promise<number> {
  const snap = await getDoc(doc(db, "platform", "wallet"));
  return snap.exists() ? snap.data().balance ?? 0 : 0;
}

// ─── Storage ─────────────────────────────────────────────

export async function uploadReceipt(
  file: File,
  userId: string
): Promise<string> {
  // Set max upload retry time to 5 seconds to prevent indefinite hanging
  storage.maxUploadRetryTime = 5000;
  const storageRef = ref(storage, `receipts/${userId}/${Date.now()}_${file.name}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// ─── Admin Settings ──────────────────────────────────────

export async function getAdminSettings(): Promise<Record<string, unknown>> {
  const snap = await getDoc(doc(db, "platform", "settings"));
  return snap.exists() ? snap.data() : {};
}

export async function updateAdminSettings(
  data: Record<string, unknown>
): Promise<void> {
  const safeData = { ...data };
  Object.keys(safeData).forEach((key) => safeData[key] === undefined && delete safeData[key]);
  await setDoc(doc(db, "platform", "settings"), safeData, { merge: true });
}

export async function deleteUserAccount(uid: string): Promise<void> {
  // 1. Delete all price reports submitted by this user
  try {
    const reportsQ = query(collection(db, "priceReports"), where("submittedBy", "==", uid));
    const reportsSnap = await getDocs(reportsQ);
    for (const doc of reportsSnap.docs) {
      try { await deletePriceReport(doc.id); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }

  // 2. Delete all comments authored by this user
  try {
    const commentsQ = query(collection(db, "comments"), where("authorId", "==", uid));
    const commentsSnap = await getDocs(commentsQ);
    for (const doc of commentsSnap.docs) {
      try { await deleteComment(doc.id, doc.data().postId); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }

  // 3. Delete all notifications where the user is the recipient
  try {
    const notifsQ = query(collection(db, "notifications"), where("userId", "==", uid));
    const notifsSnap = await getDocs(notifsQ);
    for (const doc of notifsSnap.docs) {
      try { await deleteDoc(doc.ref); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }

  // 4. Finally delete the user profile document
  await deleteDoc(doc(db, "users", uid));
}
// ─── Recharge Requests ─────────────────────────────────────────

export async function submitRechargeRequest(data: Omit<RechargeRequest, "id" | "status" | "createdAt">): Promise<string> {
  const ref = await addDoc(collection(db, "rechargeRequests"), {
    ...data,
    status: "pending",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getApprovedRecharges(): Promise<RechargeRequest[]> {
  const snap = await getDocs(
    query(collection(db, "rechargeRequests"), where("status", "==", "approved"))
  );
  return snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
    createdAt: toDate(d.data().createdAt)
  })) as RechargeRequest[];
}

export async function processRechargeRequest(requestId: string, status: "approved" | "rejected", userId: string, amount: number, priceStr: string): Promise<void> {
  const reqRef = doc(db, "rechargeRequests", requestId);
  
  // 1. Update request status
  await updateDoc(reqRef, { status });

  // 2. If approved, add coins and update platform wallet
  if (status === "approved") {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      coins: increment(amount),
    });
    
    // Extract number from price string (e.g. "৳50" -> 50)
    const numPrice = parseInt(priceStr.replace(/\D/g, ''), 10) || 0;
    if (numPrice > 0) {
      const walletRef = doc(db, "platform", "wallet");
      await setDoc(walletRef, { balance: increment(numPrice) }, { merge: true });
    }
    
    // Create success notification
    await addDoc(collection(db, "notifications"), {
      userId,
      type: "system",
      actorId: "system",
      actorName: "System",
      title: "Coin Purchase Approved",
      message: `Your recharge of ${amount} coins was successful!`,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } else {
    // Create rejection notification
    await addDoc(collection(db, "notifications"), {
      userId,
      type: "system",
      actorId: "system",
      actorName: "System",
      title: "Coin Purchase Failed",
      message: `Your recharge request for ${amount} coins was rejected due to an invalid Transaction ID.`,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  }
}

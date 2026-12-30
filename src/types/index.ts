export type UserRole = "member" | "moderator" | "admin";

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  role: UserRole;
  primaryRegion: string;
  totalReports: number;
  notifications: {
    productAlerts: boolean;
    marketUpdates: boolean;
    moderationNotices: boolean;
  };
  isSuspended?: boolean;
  suspendedUntil?: Date | null;
  isEmailVerified?: boolean;
  coins: number;
  revealedLocations: string[];
  revealedPrices: string[];
  isTwoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  createdAt: Date;
}

export type PriceType = "fixed" | "negotiated";
export type VerificationStatus = "verified" | "pending" | "rejected";

export interface PriceReport {
  id: string;
  productName: string;
  marketLocation: string; // The legacy string representation
  district?: string;
  subDistrict?: string;
  postOffice?: string;
  shopName?: string;
  purchaseUrl?: string; // Optional link for online purchases
  askingPrice: number;
  finalPrice: number;
  priceType: PriceType;
  verificationStatus: VerificationStatus;
  voteCount: number; // Keep for legacy compatibility if needed
  upvotedBy: string[];
  downvotedBy: string[];
  photoUrl?: string; // Legacy
  photoUrls?: string[];
  commentCount?: number;
  review?: string;
  submittedBy: string;
  submittedByName: string;
  region: string;
  createdAt: Date;
}

export interface PlatformMetrics {
  activeMembers: number;
  verifiedUsers: number;
  totalPriceReports: number;
  pendingModeration: number;
  verifiedPrices: number;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  content: string;
  parentId: string | null;
  createdAt: Date;
}

export interface AppNotification {
  id: string;
  userId: string; // The person receiving the notification
  actorId: string; // The person who performed the action
  actorName: string;
  actorAvatarUrl?: string;
  type: "upvote" | "downvote" | "comment" | "reply" | "system" | "verified" | "rejected";
  postId?: string;
  postTitle?: string;
  title?: string;
  message?: string;
  isRead: boolean;
  createdAt: Date;
}

export interface DonationTier {
  id: string;
  name: string;
  amount: number;
  description: string;
}

export interface DonationRecord {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  gateway: string;
  transactionId?: string;
  createdAt: Date;
}

export type RechargeStatus = "pending" | "approved" | "rejected";

export interface RechargeRequest {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  price: string;
  method: string;
  transactionId: string;
  status: RechargeStatus;
  createdAt: Date;
}

export interface MarketTrend {
  productName: string;
  data: { date: string; avgPrice: number }[];
}

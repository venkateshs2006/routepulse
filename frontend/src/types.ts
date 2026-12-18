export interface User {
  id: number;
  name: string;
  email: string;
  role: 'ROLE_USER' | 'ROLE_ADMIN';
  subscriptionStatus: 'FREE' | 'ACTIVE_PRO' | 'EXPIRED';
  authProvider: string;
  createdAt: string;
}

export interface ActivityItem {
  timeSlot: string;
  placeName: string;
  category: string;
  description: string;
  estimatedCost: number;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ItineraryDay {
  id: number;
  dayNumber: number;
  estimatedCost: number;
  activities: ActivityItem[];
}

export interface TourPlan {
  id: number;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  travelersCount: number;
  interests?: string;
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  paymentStatus: 'PENDING' | 'PAID' | 'UNLOCKED_BY_SUBSCRIPTION';
  generationSource: 'AI_GEMINI' | 'FALLBACK_RULE_BASED';
  unlocked: boolean;
  unlockPrice: number;
  createdAt: string;
  days: ItineraryDay[];
}

export interface LocationLog {
  id: number;
  tourRequestId: number;
  destination?: string;
  latitude: number;
  longitude: number;
  loggedAt: string;
  alertGenerated: string;
}

export interface TouristPlace {
  id: number;
  name: string;
  city: string;
  category: string;
  description: string;
  avgCost: number;
  bestTimeToVisit: string;
  latitude?: number;
  longitude?: number;
  isFallbackDefault: boolean;
  averageRating: number;
  reviewCount: number;
}

export interface Review {
  id: number;
  userId: number;
  userName: string;
  placeId: number;
  placeName: string;
  city: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  tourRequestId?: number | null;
  amount: number;
  type: 'PER_TOUR' | 'SUBSCRIPTION';
  gatewayRefId: string;
  paymentMethod: string;
  status: 'CREATED' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  createdAt: string;
}

export interface AdminOverview {
  totalUsers: number;
  totalTours: number;
  totalLocationsLogged: number;
  totalPayments: number;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
}

export interface UserActivityReport {
  id: number;
  name: string;
  email: string;
  role: string;
  subscriptionStatus: string;
  tourCount: number;
  locationCheckinsCount: number;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: number;
  userId?: number | null;
  userEmail: string;
  action: string;
  endpoint: string;
  metadata?: string;
  createdAt: string;
}

export interface LedgerEntry {
  id: number;
  entryType: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  description: string;
  entryDate: string;
}

export interface BalanceSheet {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  categoryBreakdown: { category: string; entryType: string; total: number }[];
  dailySeries: { date: string; income: number; expense: number }[];
  entries: LedgerEntry[];
}

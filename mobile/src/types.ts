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
  amount: number;
  type: 'PER_TOUR' | 'SUBSCRIPTION';
  gatewayRefId: string;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

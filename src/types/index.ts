// User Types
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  language: 'en' | 'te' | 'hi';
  budget: {
    daily: number;
    weekly: number;
  };
  dietaryPreferences: string[];
  favoriteCuisines: string[];
  hostelId?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Order Types
export interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  items: OrderItem[];
  totalAmount: number;
  deliveryAddress: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  itemId: string;
  name: string;
  quantity: number;
  price: number;
}

// Restaurant Types
export interface Restaurant {
  id: string;
  name: string;
  rating: number;
  cuisines: string[];
  averageCost: number;
  deliveryTime: number;
  minOrder: number;
  discount: number;
  location: {
    latitude: number;
    longitude: number;
  };
}

// Workflow Types
export interface Workflow {
  id: string;
  userId: string;
  name: string;
  trigger: string;
  action: string;
  frequency: 'once' | 'daily' | 'weekly' | 'custom';
  enabled: boolean;
  createdAt: Date;
}

// Recommendation Types
export interface Recommendation {
  restaurantId: string;
  restaurant: Restaurant;
  matchScore: number;
  reason: string;
}

// Budget Analysis Types
export interface BudgetAnalysis {
  userId: string;
  dailySpend: number;
  weeklySpend: number;
  averageOrderValue: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  recommendations: string[];
}

// Voice Input Types
export interface VoiceInput {
  userId: string;
  transcript: string;
  language: string;
  intent: string;
  confidence: number;
  processedAt: Date;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'offer' | 'reminder' | 'recommendation' | 'alert';
  read: boolean;
  createdAt: Date;
}

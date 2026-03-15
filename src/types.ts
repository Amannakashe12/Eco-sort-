export type WasteType = 'plastic' | 'paper' | 'glass' | 'metal' | 'organic';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  points: number;
  recycledItems: number;
  ecoScore: number;
  totalCarbonSaved: number;
  achievements: string[];
  dailyChallenge?: {
    type: string;
    target: number;
    current: number;
    lastReset: string;
    completed: boolean;
  };
  createdAt: string;
}

export interface WasteScan {
  id?: string;
  userId: string;
  wasteType: WasteType;
  timestamp: string;
  imageUrl?: string;
  status: 'pending' | 'verified' | 'rejected';
  pointsEarned?: number;
  binId?: string;
}

export interface Bin {
  id?: string;
  type: WasteType;
  lat: number;
  lng: number;
  address?: string;
}

export interface Reward {
  id?: string;
  title: string;
  description: string;
  cost: number;
  type: 'coupon' | 'giftcard' | 'badge';
  imageUrl?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

import type { ID, ISODateString } from '@/types';

export interface AuthUser {
  id: ID;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: 'student' | 'lecturer';
  school?: string;
  schoolId?: string;
  schoolRequest?: string;
  schoolCity?: string | null;
  schoolLevel?: string | null;
  push?: boolean;
  birthDate?: string | null;
  academicYear?: number | null;
  studentCode?: string;
  department?: string;
  phone?: string;
  createdAt: ISODateString;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
}

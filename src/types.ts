export type UserRole = 'admin' | 'editor' | 'viewer';

export interface UserDef {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: UserRole;
  status: 'active' | 'blocked';
  createdAt: string | number | null;
  lastActive: string | number | null;
  quizzesTakenCount: number;
  avgScore: number;
  emailVerified: boolean;

  // Custom DB fields from real accounts
  username?: string;
  accountActive?: boolean;
  accountCreated?: number;
  lastLogin?: number;
  examDate?: string;
  licenseType?: string;
  onboardingComplete?: boolean;
  hptsCount?: number;
  hpthistory?: Record<string, any>;
  examhistory?: Record<string, any> | any[];
  examHistory?: Record<string, any> | any[];
  trophyCount?: number;
  maxStreak?: number;
  masteredQuestions?: Record<string, boolean>;
}

export interface QuizDef {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  durationMinutes: number;
  questionsCount: number;
  createdAt: string;
  questions?: QuestionDef[];
}

export interface QuestionDef {
  id: string;
  text: string;
  options: string[];
  correctAnswerIndex: number;
  points: number;
}

export interface AttemptDef {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  quizId: string;
  quizTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  completedAt: string;
  durationSeconds: number;
  status: 'passed' | 'failed';
}

export interface RolePermissionDef {
  id: string;
  name: string;
  description: string;
  module: 'users' | 'quizzes' | 'settings' | 'telemetry' | 'HPT';
}

export interface RoleDetail {
  role: UserRole;
  name: string;
  description: string;
  permissions: string[]; // references permission ids
}

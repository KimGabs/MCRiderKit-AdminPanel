import { UserDef, QuizDef, AttemptDef, RolePermissionDef, RoleDetail } from './types';

export const INITIAL_PERMISSIONS: RolePermissionDef[] = [
  { id: 'users_view', name: 'View Users', description: 'Permission to list and view user details', module: 'users' },
  { id: 'users_edit', name: 'Modify Users & Roles', description: 'Permission to edit roles, block or delete accounts', module: 'users' },
  { id: 'quizzes_view', name: 'View Quizzes', description: 'Permission to list and view quizzes', module: 'quizzes' },
  { id: 'quizzes_edit', name: 'Modify Quizzes', description: 'Permission to create, update, or delete quizzes & questions', module: 'quizzes' },
  { id: 'hpt_view', name: 'View HPT Dashboard', description: 'Permission to view hazard perception test statistics and history', module: 'HPT' },
  { id: 'hpt_edit', name: 'Modify HPT Clips', description: 'Permission to edit trigger windows and manage hazard clip documents', module: 'HPT' },
];

export const INITIAL_ROLES: RoleDetail[] = [
  {
    role: 'admin',
    name: 'Administrator',
    description: 'Full unmitigated access to all features, including user RBAC, system settings, and quiz updates.',
    permissions: ['users_view', 'users_edit', 'quizzes_view', 'quizzes_edit', 'hpt_view', 'hpt_edit']
  },
  {
    role: 'editor',
    name: 'Content Editor',
    description: 'Can build, modify, and delete quizzes and questions. Allowed to view analytics, but completely locked out of editing user roles or system configuration.',
    permissions: ['quizzes_view', 'quizzes_edit', 'users_view', 'hpt_view', 'hpt_edit']
  },
  {
    role: 'viewer',
    name: 'General Viewer',
    description: 'Read-only access to browse quizzes, see scores, and inspect dashboard metrics. Cannot modify any records or alter configuration.',
    permissions: ['quizzes_view', 'users_view', 'hpt_view']
  }
];

export const INITIAL_QUIZZES: QuizDef[] = [
  {
    id: 'quiz_react',
    title: 'React 19 & Modern Hooks',
    description: 'Evaluate understanding of state management, concurrent rendering, and server actions.',
    category: 'Web Development',
    difficulty: 'medium',
    durationMinutes: 15,
    questionsCount: 5,
    createdAt: '2026-05-10T10:00:00Z',
    questions: [
      { id: 'qr_1', text: 'Which React hook allows scheduling updates on a non-blocking thread?', options: ['useTransition', 'useEffect', 'useMemo', 'useId'], correctAnswerIndex: 0, points: 10 },
      { id: 'qr_2', text: 'In React 19, what directly replaced forwardRef for custom components?', options: ['Normal ref props', 'useRef', 'refCallback', 'createRef'], correctAnswerIndex: 0, points: 10 },
      { id: 'qr_3', text: 'What is the utility of useActionState?', options: ['Tracking form submission and response', 'Performing server-side page fetches', 'Checking internet connectivity', 'Listening to keyboard shortcuts'], correctAnswerIndex: 0, points: 10 },
      { id: 'qr_4', text: 'Which of the following describes concurrent loading?', options: ['Rendering component trees asynchronously without freezing the UI', 'Executing queries concurrently via worker threads', 'Uploading multiple file fields simultaneously', 'Running Redux triggers synchronously'], correctAnswerIndex: 0, points: 10 },
      { id: 'qr_5', text: 'Does updating state inside useEffect trigger additional re-renders?', options: ['Yes, always', 'No, never', 'Only on mobile devices', 'Only in StrictMode'], correctAnswerIndex: 0, points: 10 },
    ]
  },
  {
    id: 'quiz_firebase',
    title: 'Firebase Architecture & Realtime sync',
    description: 'Analyze knowledge on rules configurations, sync listeners, limits, and offline capability.',
    category: 'Cloud Services',
    difficulty: 'hard',
    durationMinutes: 20,
    questionsCount: 4,
    createdAt: '2026-05-12T12:00:00Z',
    questions: [
      { id: 'qf_1', text: 'Which Firestore security rules parameter is null during simple get requests?', options: ['request.resource', 'resource', 'request.auth', 'request.path'], correctAnswerIndex: 0, points: 15 },
      { id: 'qf_2', text: 'How does the client authenticate in Firebase without exposing secret admin credentials?', options: ['By authenticating via Firebase Auth triggers on client side with restricted API key permissions', 'Using specialized backend proxies for every basic read', 'Hardcoding master auth details inside user headers', 'Generating custom hashes for every single action'], correctAnswerIndex: 0, points: 15 },
      { id: 'qf_3', text: 'What is the main advantage of Firebase Realtime Database over standard Cloud SQL for quiz apps?', options: ['Instant WebSocket-based active listeners for high speed low latency multi-user synchronizations', 'Native SQL relational constraints and support for massive joins', 'Completely free unlimited reads and writes', 'In-memory relational indexing'], correctAnswerIndex: 0, points: 15 },
      { id: 'qf_4', text: 'How do you check for unique fields in Firestore security rules natively?', options: ['By doing a lookup on a reserved collection using exists() keys', 'Using JSON.stringify search models', 'Checking token payload variables', 'Relies solely on browser client validations'], correctAnswerIndex: 0, points: 15 },
    ]
  },
  {
    id: 'quiz_tailwind',
    title: 'Tailwind CSS Modern Layouts',
    description: 'Speed run through modern adaptive column grid architectures, styles, and themes.',
    category: 'Web Design',
    difficulty: 'easy',
    durationMinutes: 10,
    questionsCount: 3,
    createdAt: '2026-05-14T14:30:00Z',
    questions: [
      { id: 'qt_1', text: 'How do you declare container fluid layouts in responsive modern spacing?', options: ['w-full max-w-7xl mx-auto', 'width: 100vw', 'flex basis-3', 'container-spread'], correctAnswerIndex: 0, points: 10 },
      { id: 'qt_2', text: 'Which prefix defines element properties applied on screen breakpoints exceeding 1024px?', options: ['lg:', 'md:', 'sm:', 'xl:'], correctAnswerIndex: 0, points: 10 },
      { id: 'qt_3', text: 'How do we enable user smooth visual interactions during status transitions?', options: ['transition-all duration-300 ease-in-out', 'animation-bounce', 'motion-reduce', 'fast-fade'], correctAnswerIndex: 0, points: 10 }
    ]
  }
];

export const INITIAL_USERS: UserDef[] = [
  {
    id: 'user_1',
    name: 'Carlos Mendez (Admin)',
    email: 'kimcarlo2@gmail.com',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150',
    role: 'admin',
    status: 'active',
    createdAt: new Date('2026-01-15T08:30:00Z').getTime(),
    lastActive: new Date('2026-05-22T08:55:00Z').getTime(),
    lastLogin: new Date('2026-05-22T08:55:00Z').getTime(),
    quizzesTakenCount: 12,
    hptsCount: 12,
    hpthistory: {
      "m1": { Daily: true, clipId: "hpt1", date: 1779256505046, dateKey: "2026-05-20", score: 4, tapTime: 12450 },
      "m2": { Daily: false, clipId: "hpt2", date: 1779342905046, dateKey: "2026-05-21", score: 5, tapTime: 8900 },
      "m3": { Daily: true, clipId: "hpt4", date: 1779429305046, dateKey: "2026-05-22", score: 3, tapTime: 14120 }
    },
    examhistory: {
      "ex1": { date: 1771095198466, examType: "Road Courtesy", passed: true, percentage: 100, score: 5, total: 5 },
      "ex2": { date: 1771241646162, examType: "Driving", passed: false, percentage: 0, score: 0, total: 10 }
    },
    avgScore: 92.5,
    emailVerified: true,
    trophyCount: 14,
    maxStreak: 21,
    masteredQuestions: {
      "2QkPjHsgSau4KRT1sJTr": true,
      "2gsBbp6dzQlNMDZeL6lD": true,
      "2vypsDILvvgPolSju3xi": true,
      "temp_q_idx_4": true,
      "temp_q_idx_5": true
    }
  },
  {
    id: 'user_2',
    name: 'Jane Doe',
    email: 'jane.doe@example.com',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150',
    role: 'editor',
    status: 'active',
    createdAt: new Date('2026-02-10T11:20:00Z').getTime(),
    lastActive: new Date('2026-05-21T14:40:00Z').getTime(),
    lastLogin: new Date('2026-05-21T14:40:00Z').getTime(),
    quizzesTakenCount: 8,
    hptsCount: 8,
    hpthistory: {
      "j1": { Daily: true, clipId: "hpt3", date: 1779256505046, dateKey: "2026-05-20", score: 5, tapTime: 9150 }
    },
    avgScore: 84.0,
    emailVerified: true,
    trophyCount: 6,
    maxStreak: 8,
    masteredQuestions: {
      "2QkPjHsgSau4KRT1sJTr": true,
      "2gsBbp6dzQlNMDZeL6lD": true
    }
  },
  {
    id: 'user_3',
    name: 'Alex Rivera',
    email: 'alex.rivera@example.com',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150',
    role: 'viewer',
    status: 'active',
    createdAt: new Date('2026-03-01T09:15:00Z').getTime(),
    lastActive: new Date('2026-05-22T08:12:00Z').getTime(),
    lastLogin: new Date('2026-05-22T08:12:00Z').getTime(),
    quizzesTakenCount: 15,
    hptsCount: 15,
    hpthistory: {
      "hpt1": { Daily: true, clipId: "hpt1", date: 1779256505046, dateKey: "2026-05-20", score: 0, tapTime: 0 }
    },
    avgScore: 78.6,
    emailVerified: true
  },
  {
    id: 'user_4',
    name: 'Sarah Connor',
    email: 'sarah.c@example.com',
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150',
    role: 'viewer',
    status: 'blocked',
    createdAt: new Date('2026-03-12T15:45:00Z').getTime(),
    lastActive: new Date('2026-05-18T10:30:00Z').getTime(),
    lastLogin: new Date('2026-05-18T10:30:00Z').getTime(),
    quizzesTakenCount: 3,
    hptsCount: 3,
    avgScore: 45.0,
    emailVerified: false
  },
  {
    id: 'user_5',
    name: 'Liam Neeson',
    email: 'liam.n@example.com',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150',
    role: 'viewer',
    status: 'active',
    createdAt: new Date('2026-04-05T14:20:00Z').getTime(),
    lastActive: new Date('2026-05-22T02:15:00Z').getTime(),
    lastLogin: new Date('2026-05-22T02:15:00Z').getTime(),
    quizzesTakenCount: 5,
    hptsCount: 5,
    hpthistory: {
      "hpt1": { Daily: true, clipId: "hpt1", date: 1779256505046, dateKey: "2026-05-20", score: 0, tapTime: 0 }
    },
    avgScore: 96.0,
    emailVerified: true
  }
];

export const INITIAL_ATTEMPTS: AttemptDef[] = [
  {
    id: 'att_1',
    userId: 'user_3',
    userName: 'Alex Rivera',
    userEmail: 'alex.rivera@example.com',
    quizId: 'quiz_react',
    quizTitle: 'React 19 & Modern Hooks',
    score: 40,
    maxScore: 50,
    percentage: 80,
    completedAt: '2026-05-22T08:12:00Z',
    durationSeconds: 420,
    status: 'passed'
  },
  {
    id: 'att_2',
    userId: 'user_1',
    userName: 'Carlos Mendez (Admin)',
    userEmail: 'kimcarlo2@gmail.com',
    quizId: 'quiz_firebase',
    quizTitle: 'Firebase Architecture & Realtime sync',
    score: 60,
    maxScore: 60,
    percentage: 100,
    completedAt: '2026-05-22T07:45:00Z',
    durationSeconds: 610,
    status: 'passed'
  },
  {
    id: 'att_3',
    userId: 'user_5',
    userName: 'Liam Neeson',
    userEmail: 'liam.n@example.com',
    quizId: 'quiz_react',
    quizTitle: 'React 19 & Modern Hooks',
    score: 50,
    maxScore: 50,
    percentage: 100,
    completedAt: '2026-05-22T02:15:00Z',
    durationSeconds: 310,
    status: 'passed'
  },
  {
    id: 'att_4',
    userId: 'user_3',
    userName: 'Alex Rivera',
    userEmail: 'alex.rivera@example.com',
    quizId: 'quiz_firebase',
    quizTitle: 'Firebase Architecture & Realtime sync',
    score: 30,
    maxScore: 60,
    percentage: 50,
    completedAt: '2026-05-21T17:02:00Z',
    durationSeconds: 840,
    status: 'failed'
  },
  {
    id: 'att_5',
    userId: 'user_2',
    userName: 'Jane Doe',
    userEmail: 'jane.doe@example.com',
    quizId: 'quiz_tailwind',
    quizTitle: 'Tailwind CSS Modern Layouts',
    score: 30,
    maxScore: 30,
    percentage: 100,
    completedAt: '2026-05-21T14:40:00Z',
    durationSeconds: 154,
    status: 'passed'
  },
  {
    id: 'att_6',
    userId: 'user_4',
    userName: 'Sarah Connor',
    userEmail: 'sarah.c@example.com',
    quizId: 'quiz_react',
    quizTitle: 'React 19 & Modern Hooks',
    score: 20,
    maxScore: 50,
    percentage: 40,
    completedAt: '2026-05-18T10:30:00Z',
    durationSeconds: 590,
    status: 'failed'
  },
  {
    id: 'att_7',
    userId: 'user_3',
    userName: 'Alex Rivera',
    userEmail: 'alex.rivera@example.com',
    quizId: 'quiz_tailwind',
    quizTitle: 'Tailwind CSS Modern Layouts',
    score: 20,
    maxScore: 30,
    percentage: 66.7,
    completedAt: '2026-05-15T12:30:00Z',
    durationSeconds: 180,
    status: 'passed'
  }
];

export const MONTHLY_TREND_DATA = [
  { name: 'Jan', completions: 45, avgScore: 72 },
  { name: 'Feb', completions: 52, avgScore: 78 },
  { name: 'Mar', completions: 85, avgScore: 81 },
  { name: 'Apr', completions: 98, avgScore: 80 },
  { name: 'May', completions: 124, avgScore: 85 },
];

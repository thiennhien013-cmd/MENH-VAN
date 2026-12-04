import type {
  ChatMessage,
  DominantHand,
  FaqItem,
  LibraryArticle,
  PalmAnalysisRecord,
  PalmSide,
  QualityCheckResult,
  QuotaInfo,
  TimelineSnapshot,
  UserProfile,
} from '../types/palmistry';

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Yêu cầu thất bại (${response.status})`) as Error & {
      qualityFailure?: { side: PalmSide; quality: QualityCheckResult };
    };
    if (data.qualityFailure) {
      err.qualityFailure = data.qualityFailure;
    }
    throw err;
  }
  return data as T;
}

export const api = {
  getHealth: () =>
    apiRequest<{ ok: boolean; aiConfigured: boolean; quota: QuotaInfo }>('/api/health'),

  register: (payload: {
    email: string;
    password: string;
    displayName: string;
    dominantHand: DominantHand;
  }) => apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  me: () =>
    apiRequest<{ user: UserProfile | null; quota: QuotaInfo }>('/api/auth/me'),

  checkQuality: (imageDataUrl: string, expectedSide?: PalmSide) =>
    apiRequest<{ quality: QualityCheckResult }>('/api/palm/quality-check', {
      method: 'POST',
      body: JSON.stringify({ imageDataUrl, expectedSide }),
    }),

  analyzePalm: (payload: {
    leftImageDataUrl?: string;
    rightImageDataUrl?: string;
    dominantHand: DominantHand;
    consentAccepted: boolean;
    saveHistory: boolean;
    retentionPolicy: PalmAnalysisRecord['retentionPolicy'];
    title?: string;
  }) =>
    apiRequest<{ record: PalmAnalysisRecord; quota: QuotaInfo }>('/api/palm/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  compareSnapshots: (payload: {
    olderImageDataUrl: string;
    newerImageDataUrl: string;
    olderLabel: string;
    newerLabel: string;
  }) =>
    apiRequest<{
      result: {
        visualChanges: string[];
        stableFeatures: string[];
        lightingOrAngleNote: string;
        summary: string;
      };
    }>('/api/palm/compare-snapshots', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  chat: (payload: {
    message: string;
    history: ChatMessage[];
    analysisContext?: PalmAnalysisRecord | null;
    attachedImageDataUrl?: string;
    referencedLine?: string;
  }) =>
    apiRequest<{
      reply: string;
      userMsg: ChatMessage;
      assistantMsg: ChatMessage;
      quota: QuotaInfo;
    }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getHistory: () =>
    apiRequest<{
      analyses: PalmAnalysisRecord[];
      snapshots: TimelineSnapshot[];
      chats: ChatMessage[];
    }>('/api/user/history'),

  updateAnalysis: (id: string, patch: Partial<PalmAnalysisRecord>) =>
    apiRequest<{ record: PalmAnalysisRecord }>(`/api/user/analyses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteAnalysis: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/user/analyses/${id}`, { method: 'DELETE' }),

  addSnapshot: (payload: {
    label: string;
    side: 'left' | 'right';
    imageDataUrl: string;
    note: string;
    analysisId?: string;
  }) =>
    apiRequest<{ snapshots: TimelineSnapshot[] }>('/api/user/snapshots', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteSnapshot: (id: string) =>
    apiRequest<{ snapshots: TimelineSnapshot[] }>(`/api/user/snapshots/${id}`, {
      method: 'DELETE',
    }),

  clearChat: () =>
    apiRequest<{ ok: boolean }>('/api/user/chat', { method: 'DELETE' }),

  exportUserData: () =>
    apiRequest<Record<string, unknown>>('/api/user/export'),

  wipeUserData: () =>
    apiRequest<{ ok: boolean }>('/api/user/data', { method: 'DELETE' }),

  shareReport: (record: PalmAnalysisRecord) =>
    apiRequest<{ shareToken: string }>('/api/reports/share', {
      method: 'POST',
      body: JSON.stringify({
        title: record.title,
        dominantHand: record.dominantHand,
        chapters: record.chapters,
        comparison: record.comparison,
      }),
    }),

  getSharedReport: (token: string) =>
    apiRequest<{
      report: {
        token: string;
        createdAt: string;
        title: string;
        dominantHand: DominantHand;
        chapters: PalmAnalysisRecord['chapters'];
        comparison?: PalmAnalysisRecord['comparison'];
      };
    }>(`/api/reports/shared/${token}`),

  getLibrary: () =>
    apiRequest<{ library: LibraryArticle[]; faqs: FaqItem[] }>('/api/library'),

  submitFeedback: (payload: { authorLabel: string; category: string; message: string }) =>
    apiRequest<{ entry: unknown }>('/api/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminBootstrapStatus: () =>
    apiRequest<{ envConfigured: boolean; claimed: boolean; needsFirstRunClaim: boolean }>(
      '/api/admin/bootstrap-status'
    ),

  adminClaim: (password: string) =>
    apiRequest<{ token: string }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  adminLogin: (passcode: string) =>
    apiRequest<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  adminOverview: () =>
    apiRequest<{
      currentRole: 'staff' | 'admin';
      userCount: number;
      users: Array<{
        id: string;
        email: string;
        displayName: string;
        role: 'user' | 'staff' | 'admin';
        createdAt: string;
        aiMessagesUsedToday: number;
        analysesUsedToday: number;
        savedCount: number;
      }>;
      metrics: {
        totalUploads: number;
        totalAnalyses: number;
        totalAiMessages: number;
        estimatedApiCostUsd: number;
        totalSavedAnalyses: number;
        totalSnapshots: number;
        sharedReportsCount: number;
      };
      settings: {
        dailyAiLimitFree: number;
        dailyAnalysisLimitFree: number;
        maxSnapshotsPerUser: number;
        estimatedCostPerAnalysisUsd: number;
        estimatedCostPerChatUsd: number;
      };
      feedbacks: Array<{
        id: string;
        createdAt: string;
        authorLabel: string;
        category: string;
        message: string;
        status: 'new' | 'reviewed';
      }>;
      logs: Array<{
        id: string;
        timestamp: string;
        level: 'info' | 'warn' | 'error';
        category: string;
        message: string;
      }>;
      library: LibraryArticle[];
      faqs: FaqItem[];
      apiKeyConfigured: boolean;
    }>('/api/admin/overview'),

  adminUpdateSettings: (patch: Record<string, number>) =>
    apiRequest<{ settings: unknown }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  adminUpdateRole: (userId: string, role: 'user' | 'staff' | 'admin') =>
    apiRequest<{ user: UserProfile }>(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  adminUpsertFaq: (faq: Partial<FaqItem>) =>
    apiRequest<{ faqs: FaqItem[] }>('/api/admin/faqs', {
      method: 'POST',
      body: JSON.stringify(faq),
    }),

  adminDeleteFaq: (id: string) =>
    apiRequest<{ faqs: FaqItem[] }>(`/api/admin/faqs/${id}`, { method: 'DELETE' }),

  adminUpsertArticle: (article: Partial<LibraryArticle>) =>
    apiRequest<{ library: LibraryArticle[] }>('/api/admin/library', {
      method: 'POST',
      body: JSON.stringify(article),
    }),

  adminDeleteArticle: (id: string) =>
    apiRequest<{ library: LibraryArticle[] }>(`/api/admin/library/${id}`, { method: 'DELETE' }),

  adminReviewFeedback: (id: string, status: 'new' | 'reviewed') =>
    apiRequest<{ feedbacks: unknown[] }>(`/api/admin/feedback/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

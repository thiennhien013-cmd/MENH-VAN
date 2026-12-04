import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  ChatMessage,
  DominantHand,
  FaqItem,
  LibraryArticle,
  PalmAnalysisRecord,
  TimelineSnapshot,
} from '../src/types/palmistry.ts';

export interface StoredUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  passwordSalt: string;
  role: 'user' | 'staff' | 'admin';
  dominantHand: DominantHand;
  createdAt: string;
  aiUsageDate: string;
  aiMessagesUsedToday: number;
  analysesUsedToday: number;
}

export interface SessionRecord {
  token: string;
  userId: string;
  role: 'user' | 'staff' | 'admin';
  createdAt: number;
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  category: 'auth' | 'gemini' | 'analysis' | 'admin' | 'privacy';
  message: string;
}

export interface FeedbackEntry {
  id: string;
  createdAt: string;
  authorLabel: string;
  category: string;
  message: string;
  status: 'new' | 'reviewed';
}

export interface AppSettings {
  dailyAiLimitFree: number;
  dailyAnalysisLimitFree: number;
  maxSnapshotsPerUser: number;
  estimatedCostPerAnalysisUsd: number;
  estimatedCostPerChatUsd: number;
}

interface PersistedDatabase {
  users: StoredUser[];
  analyses: Record<string, PalmAnalysisRecord[]>; // keyed by userId
  snapshots: Record<string, TimelineSnapshot[]>; // keyed by userId
  chats: Record<string, ChatMessage[]>; // keyed by userId
  sharedReports: Record<string, {
    token: string;
    createdAt: string;
    title: string;
    dominantHand: DominantHand;
    chapters: PalmAnalysisRecord['chapters'];
    comparison?: PalmAnalysisRecord['comparison'];
  }>;
  library: LibraryArticle[];
  faqs: FaqItem[];
  feedbacks: FeedbackEntry[];
  logs: SystemLogEntry[];
  settings: AppSettings;
  metrics: {
    totalUploads: number;
    totalAnalyses: number;
    totalAiMessages: number;
    estimatedApiCostUsd: number;
  };
  adminCredentialHash?: {
    hash: string;
    salt: string;
    claimedAt: string;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'huyen_chuong_db.json');

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Nguyên lý AI',
    question: 'Mệnh Văn có sử dụng đường chỉ tay giả lập khi ảnh bị mờ không?',
    answer:
      'Không. Hệ thống tuân thủ nguyên tắc trung thực thị giác: nếu vùng bàn tay bị thiếu sáng, mất nét hoặc bị che khuất, AI sẽ đánh dấu trạng thái "Chưa đủ dữ liệu" và hướng dẫn bạn chụp lại thay vì tự vẽ đường giả.',
  },
  {
    id: 'faq-2',
    category: 'Chụp ảnh',
    question: 'Nên chụp ảnh lòng bàn tay trong điều kiện nào để AI nhận diện chính xác nhất?',
    answer:
      'Hãy xòe bàn tay tự nhiên dưới ánh sáng khuếch tán (tránh ánh nắng gắt gây chói), đặt trên nền tối hoặc tương phản đều, giữ camera song song với lòng bàn tay và tắt các bộ lọc làm mịn da.',
  },
  {
    id: 'faq-3',
    category: 'Nhân tướng học',
    question: 'Nên xem tay trái hay tay phải khi đối chiếu chỉ tay?',
    answer:
      'Các trường phái Đông phương và Tây phương có góc nhìn khác nhau về vai trò tay thuận và tay không thuận (bẩm sinh vs. rèn luyện thực tế). Vì vậy Mệnh Văn cho phép bạn tự khai báo tay thuận và đối chiếu cả hai tay song song.',
  },
  {
    id: 'faq-4',
    category: 'Quyền riêng tư',
    question: 'Ảnh bàn tay của tôi có bị công khai hoặc nhân viên quản trị xem được không?',
    answer:
      'Không. Ảnh bàn tay là dữ liệu sinh trắc nhạy cảm. Chỉ tài khoản chủ sở hữu mới có quyền xem lại ảnh của chính mình; nhân viên và quản trị viên chỉ thấy số liệu thống kê tổng hợp ẩn danh, không có quyền truy cập ảnh bàn tay riêng tư.',
  },
  {
    id: 'faq-5',
    category: 'Giới hạn miễn phí',
    question: 'Tôi có thể trải nghiệm miễn phí mà không cần đăng nhập không?',
    answer:
      'Có. Khách vãng lai có thể tải ảnh, kiểm tra chất lượng, nhận bản đồ chỉ tay và đàm đạo cùng trợ lý Huyền Đàm theo hạn mức phiên miễn phí được công khai minh bạch.',
  },
];

const DEFAULT_LIBRARY: LibraryArticle[] = [
  {
    id: 'art-1',
    slug: 'nhap-mon-nghe-thuat-xem-tay',
    category: 'Nhập môn',
    title: 'Nhập Môn Nghệ Thuật Xem Tay: Giao Điểm Đông – Tây',
    readTime: '6 phút đọc',
    excerpt:
      'Tìm hiểu cách người xưa quan sát cấu trúc bàn tay như một bản đồ tự phản chiếu tâm tính, thói quen và hành trình sống.',
    imageUrl: '/src/assets/images/tang_thu_archive_1796352317780.jpg',
    tableOfContents: [
      'Nguồn gốc cổ đại của tướng thủ học',
      'Khác biệt giữa truyền thống Á Đông và Tây phương',
      'Thái độ đúng đắn khi tự khám phá bản thân',
    ],
    sections: [
      {
        heading: '1. Nguồn gốc cổ đại của tướng thủ học',
        body: 'Từ hơn ba thiên niên kỷ trước tại lưu vực sông Hoàng Hà và Ấn Độ cổ đại, các học giả đã ghi chép mối liên hệ giữa cấu trúc xương bàn tay, độ đàn hồi của da và các nếp gấp chính. Trong Đông y và Nhân tướng học, bàn tay được xem là phần mở rộng tinh tế của hệ thần kinh và khí huyết.',
      },
      {
        heading: '2. Khác biệt giữa truyền thống Á Đông và Tây phương',
        body: 'Nhân tướng học Đông phương chú trọng Tam Tài (Thiên – Địa – Nhân), Ngũ Hành hình thái và khí sắc lòng bàn tay. Trong khi đó, Chirology Tây phương phân tích chi tiết tỷ lệ các đốt ngón, bảy gò hành tinh và sự phân nhánh vi mô của từng đường vân.',
      },
      {
        heading: '3. Thái độ đúng đắn khi tự khám phá bản thân',
        body: 'Đọc chỉ tay hiện đại không phải là định mệnh bất biến. Những đường vân là dấu ấn của thói quen vận động, trạng thái tâm lý và cơ địa tích lũy qua năm tháng — một tấm gương giúp ta lắng nghe chính mình sâu sắc hơn.',
      },
    ],
    relatedIds: ['art-2', 'art-3'],
  },
  {
    id: 'art-2',
    slug: 'tam-duong-chinh-sinh-tri-tam',
    category: 'Đường chỉ tay',
    title: 'Tam Tài Chỉ Đạo: Sinh Đạo, Trí Đạo và Tâm Đạo',
    readTime: '8 phút đọc',
    excerpt:
      'Giải mã ba đường vân nền tảng xuất hiện sớm nhất trên lòng bàn tay cùng cách nhận diện độ cong, độ sâu và nhánh phụ.',
    imageUrl: '/src/assets/images/palm_scan_guide_1796352317026.jpg',
    tableOfContents: [
      'Đường Sinh Đạo — Nền tảng sinh lực',
      'Đường Trí Đạo — Nhịp điệu tư duy',
      'Đường Tâm Đạo — Dòng chảy cảm xúc',
    ],
    sections: [
      {
        heading: '1. Đường Sinh Đạo — Nền tảng sinh lực',
        body: 'Bắt đầu từ khoảng giữa ngón cái và ngón trỏ, uốn cong ôm lấy gò Kim Tinh xuống cổ tay. Trong quan niệm truyền thống, đường Sinh Đạo phản ánh mức độ dồi dào của sinh khí, khả năng thích nghi và nhịp sống bền bỉ chứ không đo đếm tuổi thọ một cách cơ học.',
      },
      {
        heading: '2. Đường Trí Đạo — Nhịp điệu tư duy',
        body: 'Chạy ngang qua trung tâm lòng bàn tay, thể hiện khuynh hướng tiếp nhận thông tin: đường thẳng thường gắn với tư duy phân tích thực tế, còn đường cong hướng xuống gò Thái Âm gợi mở trí tưởng tượng và cảm thụ nghệ thuật.',
      },
      {
        heading: '3. Đường Tâm Đạo — Dòng chảy cảm xúc',
        body: 'Nằm phía trên cùng dưới chân bốn ngón tay, biểu trưng cho cách con người kết nối tình cảm, bày tỏ sự quan tâm và giữ gìn ranh giới nội tâm.',
      },
    ],
    relatedIds: ['art-1', 'art-4'],
  },
  {
    id: 'art-3',
    slug: 'ngu-hanh-hinh-thai-ban-tay',
    category: 'Ngũ Hành',
    title: 'Ngũ Hành Bàn Tay: Kim, Mộc, Thủy, Hỏa, Thổ Trong Hình Thái Học',
    readTime: '7 phút đọc',
    excerpt:
      'Cách nhận biết tỷ lệ lòng bàn tay và độ dài ngón tay qua lăng kính triết học Ngũ Hành phương Đông.',
    imageUrl: '/src/assets/images/wuxing_elements_scroll_1796352316472.jpg',
    tableOfContents: [
      'Tỷ lệ lòng bàn tay và ngón tay',
      'Năm dạng hình thái Ngũ Hành cơ bản',
      'Sự giao thoa và biến đổi theo thời gian',
    ],
    sections: [
      {
        heading: '1. Tỷ lệ lòng bàn tay và ngón tay',
        body: 'Triết học Ngũ Hành phân loại hình thái dựa trên sự cân đối giữa khung lòng bàn tay (vuông, chữ nhật, thon dài) và tỷ lệ ngón tay so với gan bàn tay.',
      },
      {
        heading: '2. Năm dạng hình thái Ngũ Hành cơ bản',
        body: 'Hành Thổ mang nét vuông vức vững chãi; hành Hỏa có lòng bàn tay dài và ngón linh hoạt; hành Thủy nổi bật bởi đường nét mềm mại và nhiều vân phụ; hành Mộc thon dài thanh tú với khớp ngón rõ; hành Kim cân xứng, gọn gàng và sắc nét.',
      },
      {
        heading: '3. Sự giao thoa và biến đổi theo thời gian',
        body: 'Hiếm có bàn tay nào thuần nhất một hành. Phần lớn con người mang sự kết hợp giữa một hành chủ đạo và một hành bổ trợ, thể hiện sự đa chiều trong tính cách và môi trường rèn luyện.',
      },
    ],
    relatedIds: ['art-1', 'art-4'],
  },
  {
    id: 'art-4',
    slug: 'chin-go-va-nhung-hieu-lam-thuong-gap',
    category: 'Chín gò & Thực hành',
    title: 'Chín Gò Bàn Tay & Những Hiểu Lầm Thường Gặp Khi Xem Chỉ Tay',
    readTime: '6 phút đọc',
    excerpt:
      'Khám phá địa hình 9 vùng gò nổi trên lòng bàn tay và lý giải vì sao không nên gán ghép mê tín vào đường vân ngắn hay đứt đoạn.',
    imageUrl: '/src/assets/images/thien_thu_manuscript_1796352316454.jpg',
    tableOfContents: [
      'Bản đồ Chín Gò trên lòng bàn tay',
      'Những hiểu lầm phổ biến nhất',
      'Phương pháp chụp ảnh chuẩn cho AI',
    ],
    sections: [
      {
        heading: '1. Bản đồ Chín Gò trên lòng bàn tay',
        body: 'Từ gò Mộc Tinh dưới ngón trỏ, Thổ Tinh dưới ngón giữa, Thái Dương dưới ngón áp út, Thủy Tinh dưới ngón út đến Kim Tinh, Thái Âm và vùng Hỏa Tinh — mỗi gò phản ánh độ đầy đặn của mô cơ và sắc thái năng lượng tương ứng trong cổ thư.',
      },
      {
        heading: '2. Những hiểu lầm phổ biến nhất',
        body: 'Hiểu lầm lớn nhất là cho rằng đường Sinh Đạo ngắn đồng nghĩa với đoản thọ, hay đường Hôn Nhân có nhiều nét là trắc trở. Thực tế cổ thư chỉ xem đó là dấu hiệu của nhịp sống thay đổi hoặc sự nhạy cảm trong giao tiếp.',
      },
      {
        heading: '3. Phương pháp chụp ảnh chuẩn cho AI',
        body: 'Để phân tích chính xác bằng thị giác máy tính, hãy chụp trực diện không nghiêng góc, đủ sáng đều và đặt trên nền tối để độ tương phản của nếp vân đạt mức rõ ràng nhất.',
      },
    ],
    relatedIds: ['art-2', 'art-3'],
  },
];

function createInitialDb(): PersistedDatabase {
  return {
    users: [],
    analyses: {},
    snapshots: {},
    chats: {},
    sharedReports: {},
    library: DEFAULT_LIBRARY,
    faqs: DEFAULT_FAQS,
    feedbacks: [],
    logs: [
      {
        id: 'log-init',
        timestamp: new Date().toISOString(),
        level: 'info',
        category: 'admin',
        message: 'Khởi tạo hệ thống Mệnh Văn thành công.',
      },
    ],
    settings: {
      dailyAiLimitFree: 15,
      dailyAnalysisLimitFree: 5,
      maxSnapshotsPerUser: 20,
      estimatedCostPerAnalysisUsd: 0.0024,
      estimatedCostPerChatUsd: 0.0006,
    },
    metrics: {
      totalUploads: 0,
      totalAnalyses: 0,
      totalAiMessages: 0,
      estimatedApiCostUsd: 0,
    },
  };
}

let dbCache: PersistedDatabase | null = null;
const sessions = new Map<string, SessionRecord>();
const guestUsage = new Map<string, { date: string; aiMessages: number; analyses: number }>();

function ensureLoaded(): PersistedDatabase {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      dbCache = JSON.parse(raw) as PersistedDatabase;
      return dbCache;
    } catch {
      dbCache = createInitialDb();
      saveDb();
      return dbCache;
    }
  }
  dbCache = createInitialDb();
  saveDb();
  return dbCache;
}

function saveDb(): void {
  if (!dbCache) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `huyen_chuong_db.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addLog(
  level: SystemLogEntry['level'],
  category: SystemLogEntry['category'],
  message: string
): void {
  const db = ensureLoaded();
  db.logs.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    level,
    category,
    message,
  });
  if (db.logs.length > 200) db.logs.length = 200;
  saveDb();
}

export function createSession(userId: string, role: 'user' | 'staff' | 'admin'): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { token, userId, role, createdAt: Date.now() });
  return token;
}

export function getSession(token: string | undefined): SessionRecord | null {
  if (!token) return null;
  const s = sessions.get(token);
  if (!s) return null;
  if (Date.now() - s.createdAt > 7 * 24 * 60 * 60 * 1000) {
    sessions.delete(token);
    return null;
  }
  return s;
}

export function revokeSession(token: string | undefined): void {
  if (token) sessions.delete(token);
}

export function registerUser(
  email: string,
  password: string,
  displayName: string,
  dominantHand: DominantHand = 'right'
): { user: StoredUser; token: string } {
  const db = ensureLoaded();
  const normalized = email.trim().toLowerCase();
  if (db.users.some((u) => u.email === normalized)) {
    throw new Error('Email đã được đăng ký.');
  }
  const { hash, salt } = hashPassword(password);
  const user: StoredUser = {
    id: crypto.randomUUID(),
    email: normalized,
    displayName: displayName.trim() || normalized.split('@')[0],
    passwordHash: hash,
    passwordSalt: salt,
    role: 'user',
    dominantHand,
    createdAt: new Date().toISOString(),
    aiUsageDate: todayKey(),
    aiMessagesUsedToday: 0,
    analysesUsedToday: 0,
  };
  db.users.push(user);
  saveDb();
  addLog('info', 'auth', `Tài khoản mới đăng ký (${user.role}).`);
  const token = createSession(user.id, user.role);
  return { user, token };
}

export function authenticateUser(email: string, password: string): { user: StoredUser; token: string } {
  const db = ensureLoaded();
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalized);
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    throw new Error('Email hoặc mật khẩu không đúng.');
  }
  resetDailyQuotaIfNeeded(user);
  saveDb();
  const token = createSession(user.id, user.role);
  return { user, token };
}

export function getUserById(userId: string): StoredUser | null {
  const db = ensureLoaded();
  const user = db.users.find((u) => u.id === userId) || null;
  if (user) resetDailyQuotaIfNeeded(user);
  return user;
}

function resetDailyQuotaIfNeeded(user: StoredUser): void {
  const today = todayKey();
  if (user.aiUsageDate !== today) {
    user.aiUsageDate = today;
    user.aiMessagesUsedToday = 0;
    user.analysesUsedToday = 0;
  }
}

export function checkAndConsumeQuota(
  userId: string | null,
  guestKey: string,
  kind: 'ai' | 'analysis'
): { allowed: boolean; remaining: number; limit: number } {
  const db = ensureLoaded();
  const limit = kind === 'ai' ? db.settings.dailyAiLimitFree : db.settings.dailyAnalysisLimitFree;

  if (userId) {
    const user = getUserById(userId);
    if (!user) return { allowed: false, remaining: 0, limit };
    if (user.role === 'admin') {
      if (kind === 'ai') user.aiMessagesUsedToday += 1;
      else user.analysesUsedToday += 1;
      saveDb();
      return { allowed: true, remaining: 999, limit: 999 };
    }
    const used = kind === 'ai' ? user.aiMessagesUsedToday : user.analysesUsedToday;
    if (used >= limit) {
      return { allowed: false, remaining: 0, limit };
    }
    if (kind === 'ai') user.aiMessagesUsedToday += 1;
    else user.analysesUsedToday += 1;
    saveDb();
    return { allowed: true, remaining: Math.max(0, limit - used - 1), limit };
  }

  const today = todayKey();
  const current = guestUsage.get(guestKey) || { date: today, aiMessages: 0, analyses: 0 };
  if (current.date !== today) {
    current.date = today;
    current.aiMessages = 0;
    current.analyses = 0;
  }
  const used = kind === 'ai' ? current.aiMessages : current.analyses;
  if (used >= limit) {
    return { allowed: false, remaining: 0, limit };
  }
  if (kind === 'ai') current.aiMessages += 1;
  else current.analyses += 1;
  guestUsage.set(guestKey, current);
  return { allowed: true, remaining: Math.max(0, limit - used - 1), limit };
}

export function getQuotaStatus(userId: string | null, guestKey: string) {
  const db = ensureLoaded();
  if (userId) {
    const user = getUserById(userId);
    if (user) {
      return {
        dailyAiLimit: user.role === 'admin' ? 999 : db.settings.dailyAiLimitFree,
        dailyAnalysisLimit: user.role === 'admin' ? 999 : db.settings.dailyAnalysisLimitFree,
        aiMessagesUsedToday: user.aiMessagesUsedToday,
        analysesUsedToday: user.analysesUsedToday,
      };
    }
  }
  const today = todayKey();
  const current = guestUsage.get(guestKey);
  const validToday = current && current.date === today ? current : { aiMessages: 0, analyses: 0 };
  return {
    dailyAiLimit: db.settings.dailyAiLimitFree,
    dailyAnalysisLimit: db.settings.dailyAnalysisLimitFree,
    aiMessagesUsedToday: validToday.aiMessages,
    analysesUsedToday: validToday.analyses,
  };
}

export function recordUsageMetrics(kind: 'upload' | 'analysis' | 'chat'): void {
  const db = ensureLoaded();
  if (kind === 'upload') db.metrics.totalUploads += 1;
  if (kind === 'analysis') {
    db.metrics.totalAnalyses += 1;
    db.metrics.estimatedApiCostUsd += db.settings.estimatedCostPerAnalysisUsd;
  }
  if (kind === 'chat') {
    db.metrics.totalAiMessages += 1;
    db.metrics.estimatedApiCostUsd += db.settings.estimatedCostPerChatUsd;
  }
  saveDb();
}

export function saveUserAnalysis(userId: string, record: PalmAnalysisRecord): void {
  const db = ensureLoaded();
  if (!db.analyses[userId]) db.analyses[userId] = [];
  db.analyses[userId].unshift(record);
  saveDb();
}

export function getUserHistory(userId: string) {
  const db = ensureLoaded();
  return {
    analyses: db.analyses[userId] || [],
    snapshots: db.snapshots[userId] || [],
    chats: db.chats[userId] || [],
  };
}

export function updateUserAnalysis(
  userId: string,
  analysisId: string,
  patch: Partial<PalmAnalysisRecord>
): PalmAnalysisRecord | null {
  const db = ensureLoaded();
  const list = db.analyses[userId] || [];
  const idx = list.findIndex((a) => a.id === analysisId);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveDb();
  return list[idx];
}

export function deleteUserAnalysis(userId: string, analysisId: string): boolean {
  const db = ensureLoaded();
  const list = db.analyses[userId] || [];
  const next = list.filter((a) => a.id !== analysisId);
  if (next.length === list.length) return false;
  db.analyses[userId] = next;
  saveDb();
  addLog('info', 'privacy', 'Người dùng đã xóa một hồ sơ phân tích bàn tay.');
  return true;
}

export function addUserSnapshot(userId: string, snapshot: TimelineSnapshot): TimelineSnapshot[] {
  const db = ensureLoaded();
  if (!db.snapshots[userId]) db.snapshots[userId] = [];
  if (db.snapshots[userId].length >= db.settings.maxSnapshotsPerUser) {
    db.snapshots[userId].pop();
  }
  db.snapshots[userId].unshift(snapshot);
  saveDb();
  return db.snapshots[userId];
}

export function deleteUserSnapshot(userId: string, snapshotId: string): TimelineSnapshot[] {
  const db = ensureLoaded();
  db.snapshots[userId] = (db.snapshots[userId] || []).filter((s) => s.id !== snapshotId);
  saveDb();
  return db.snapshots[userId];
}

export function appendUserChatMessages(userId: string, msgs: ChatMessage[]): void {
  const db = ensureLoaded();
  if (!db.chats[userId]) db.chats[userId] = [];
  db.chats[userId].push(...msgs);
  if (db.chats[userId].length > 100) {
    db.chats[userId] = db.chats[userId].slice(-100);
  }
  saveDb();
}

export function clearUserChat(userId: string): void {
  const db = ensureLoaded();
  db.chats[userId] = [];
  saveDb();
}

export function wipeAllUserData(userId: string): void {
  const db = ensureLoaded();
  delete db.analyses[userId];
  delete db.snapshots[userId];
  delete db.chats[userId];
  saveDb();
  addLog('info', 'privacy', 'Người dùng đã xóa toàn bộ ảnh và lịch sử cá nhân.');
}

export function createSharedReport(record: {
  title: string;
  dominantHand: DominantHand;
  chapters: PalmAnalysisRecord['chapters'];
  comparison?: PalmAnalysisRecord['comparison'];
}): string {
  const db = ensureLoaded();
  const token = crypto.randomBytes(12).toString('hex');
  db.sharedReports[token] = {
    token,
    createdAt: new Date().toISOString(),
    title: record.title,
    dominantHand: record.dominantHand,
    chapters: record.chapters,
    comparison: record.comparison,
  };
  saveDb();
  return token;
}

export function getSharedReport(token: string) {
  const db = ensureLoaded();
  return db.sharedReports[token] || null;
}

export function getLibraryAndFaqs() {
  const db = ensureLoaded();
  return { library: db.library, faqs: db.faqs };
}

export function addFeedback(authorLabel: string, category: string, message: string): FeedbackEntry {
  const db = ensureLoaded();
  const entry: FeedbackEntry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    authorLabel: authorLabel || 'Ẩn danh',
    category: category || 'Góp ý',
    message,
    status: 'new',
  };
  db.feedbacks.unshift(entry);
  saveDb();
  return entry;
}

// --- Admin & RBAC Bootstrap ---
export function getAdminBootstrapStatus() {
  const db = ensureLoaded();
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const claimed = Boolean(db.adminCredentialHash);
  return {
    envConfigured,
    claimed,
    needsFirstRunClaim: !envConfigured && !claimed,
  };
}

export function claimFirstRunAdmin(password: string): string {
  const db = ensureLoaded();
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  if (envConfigured) {
    throw new Error('Quản trị đã được cấu hình qua biến môi trường.');
  }
  if (db.adminCredentialHash) {
    throw new Error('Mật khẩu quản trị lần đầu đã được thiết lập.');
  }
  if (password.length < 8) {
    throw new Error('Mật khẩu quản trị cần tối thiểu 8 ký tự.');
  }
  const { hash, salt } = hashPassword(password);
  db.adminCredentialHash = {
    hash,
    salt,
    claimedAt: new Date().toISOString(),
  };
  saveDb();
  addLog('info', 'admin', 'Đã thiết lập mật khẩu quản trị viên lần đầu.');
  return createSession('system-admin', 'admin');
}

export function verifyAdminPasscode(passcode: string): string {
  const db = ensureLoaded();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return createSession('system-admin', 'admin');
    }
    throw new Error('Mã quản trị không chính xác.');
  }
  if (!db.adminCredentialHash) {
    throw new Error('Chưa thiết lập mật khẩu quản trị lần đầu.');
  }
  if (!verifyPassword(passcode, db.adminCredentialHash.hash, db.adminCredentialHash.salt)) {
    throw new Error('Mật khẩu quản trị không chính xác.');
  }
  return createSession('system-admin', 'admin');
}

export function getAdminOverview() {
  const db = ensureLoaded();
  // Strictly aggregate-only! Zero access to private palm images.
  const totalSavedAnalyses = Object.values(db.analyses).reduce((acc, arr) => acc + arr.length, 0);
  const totalSnapshots = Object.values(db.snapshots).reduce((acc, arr) => acc + arr.length, 0);
  return {
    userCount: db.users.length,
    users: db.users.map((u) => ({
      id: u.id,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      createdAt: u.createdAt,
      aiMessagesUsedToday: u.aiMessagesUsedToday,
      analysesUsedToday: u.analysesUsedToday,
      savedCount: (db.analyses[u.id] || []).length,
    })),
    metrics: {
      ...db.metrics,
      totalSavedAnalyses,
      totalSnapshots,
      sharedReportsCount: Object.keys(db.sharedReports).length,
    },
    settings: db.settings,
    feedbacks: db.feedbacks,
    logs: db.logs.slice(0, 60),
    library: db.library,
    faqs: db.faqs,
    apiKeyConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
  };
}

export function updateAdminSettings(patch: Partial<AppSettings>): AppSettings {
  const db = ensureLoaded();
  db.settings = { ...db.settings, ...patch };
  saveDb();
  addLog('info', 'admin', 'Cập nhật cấu hình giới hạn AI miễn phí.');
  return db.settings;
}

export function updateUserRole(userId: string, role: 'user' | 'staff' | 'admin') {
  const db = ensureLoaded();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error('Không tìm thấy người dùng.');
  user.role = role;
  saveDb();
  addLog('info', 'admin', `Cập nhật phân quyền tài khoản ${user.email} -> ${role}.`);
  return user;
}

export function upsertFaq(item: FaqItem): FaqItem[] {
  const db = ensureLoaded();
  const idx = db.faqs.findIndex((f) => f.id === item.id);
  if (idx >= 0) db.faqs[idx] = item;
  else db.faqs.unshift(item);
  saveDb();
  return db.faqs;
}

export function deleteFaq(id: string): FaqItem[] {
  const db = ensureLoaded();
  db.faqs = db.faqs.filter((f) => f.id !== id);
  saveDb();
  return db.faqs;
}

export function upsertArticle(article: LibraryArticle): LibraryArticle[] {
  const db = ensureLoaded();
  const idx = db.library.findIndex((a) => a.id === article.id);
  if (idx >= 0) db.library[idx] = article;
  else db.library.unshift(article);
  saveDb();
  return db.library;
}

export function deleteArticle(id: string): LibraryArticle[] {
  const db = ensureLoaded();
  db.library = db.library.filter((a) => a.id !== id);
  saveDb();
  return db.library;
}

export function updateFeedbackStatus(id: string, status: 'new' | 'reviewed'): FeedbackEntry[] {
  const db = ensureLoaded();
  const item = db.feedbacks.find((f) => f.id === id);
  if (item) item.status = status;
  saveDb();
  return db.feedbacks;
}

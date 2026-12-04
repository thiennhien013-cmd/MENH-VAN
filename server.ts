import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type { ChatMessage, DominantHand, PalmAnalysisRecord, PalmSide } from './src/types/palmistry.ts';
import {
  analyzeSingleHand,
  chatWithHuyenDam,
  checkPalmImageQuality,
  compareSnapshotsOverTime,
  compareTwoHands,
  generateThienThuChapters,
} from './server/gemini.ts';
import {
  addFeedback,
  addLog,
  addUserSnapshot,
  appendUserChatMessages,
  authenticateUser,
  checkAndConsumeQuota,
  claimFirstRunAdmin,
  clearUserChat,
  createSharedReport,
  deleteArticle,
  deleteFaq,
  deleteUserAnalysis,
  deleteUserSnapshot,
  getAdminBootstrapStatus,
  getAdminOverview,
  getLibraryAndFaqs,
  getQuotaStatus,
  getSession,
  getSharedReport,
  getUserById,
  getUserHistory,
  recordUsageMetrics,
  registerUser,
  revokeSession,
  saveUserAnalysis,
  updateAdminSettings,
  updateFeedbackStatus,
  updateUserAnalysis,
  updateUserRole,
  upsertArticle,
  upsertFaq,
  verifyAdminPasscode,
  wipeAllUserData,
} from './server/store.ts';

dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '18mb' }));

function extractBearerToken(req: express.Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function getRequestContext(req: express.Request) {
  const token = extractBearerToken(req);
  const session = getSession(token);
  const guestKey = req.ip || 'guest-default';
  return { token, session, guestKey };
}

function formatUserResponse(user: ReturnType<typeof getUserById>) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    dominantHand: user.dominantHand,
    createdAt: user.createdAt,
    aiMessagesUsedToday: user.aiMessagesUsedToday,
    analysesUsedToday: user.analysesUsedToday,
  };
}

// --- Health & Quota ---
app.get('/api/health', (req, res) => {
  const { session, guestKey } = getRequestContext(req);
  const quota = getQuotaStatus(session?.userId ?? null, guestKey);
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    quota,
  });
});

// --- Auth Routes ---
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, displayName, dominantHand } = req.body as {
      email?: string;
      password?: string;
      displayName?: string;
      dominantHand?: DominantHand;
    };
    if (!email || !email.includes('@') || !password || password.length < 6) {
      res.status(400).json({ error: 'Vui lòng nhập email hợp lệ và mật khẩu tối thiểu 6 ký tự.' });
      return;
    }
    const { user, token } = registerUser(email, password, displayName || '', dominantHand || 'right');
    res.json({ token, user: formatUserResponse(user) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Đăng ký thất bại.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
      return;
    }
    const { user, token } = authenticateUser(email, password);
    res.json({ token, user: formatUserResponse(user) });
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Đăng nhập thất bại.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  revokeSession(token);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const { session, guestKey } = getRequestContext(req);
  const quota = getQuotaStatus(session?.userId ?? null, guestKey);
  if (!session) {
    res.json({ user: null, quota });
    return;
  }
  if (session.userId === 'system-admin') {
    res.json({
      user: {
        id: 'system-admin',
        email: 'admin@menhvan.local',
        displayName: 'Quản trị viên Hệ thống',
        role: 'admin',
        dominantHand: 'right',
        createdAt: new Date().toISOString(),
        aiMessagesUsedToday: 0,
        analysesUsedToday: 0,
      },
      quota,
    });
    return;
  }
  const user = getUserById(session.userId);
  res.json({ user: formatUserResponse(user), quota });
});

// --- Palm Quality Check & Full Analysis ---
app.post('/api/palm/quality-check', async (req, res) => {
  try {
    const { imageDataUrl, expectedSide } = req.body as {
      imageDataUrl?: string;
      expectedSide?: PalmSide;
    };
    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'Thiếu dữ liệu ảnh bàn tay.' });
      return;
    }
    recordUsageMetrics('upload');
    const quality = await checkPalmImageQuality(imageDataUrl, expectedSide);
    res.json({ quality });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Không thể kiểm tra chất lượng ảnh.';
    addLog('error', 'gemini', `Lỗi kiểm tra ảnh: ${msg}`);
    res.status(500).json({ error: msg });
  }
});

app.post('/api/palm/analyze', async (req, res) => {
  try {
    const { session, guestKey } = getRequestContext(req);
    const {
      leftImageDataUrl,
      rightImageDataUrl,
      dominantHand = 'right',
      consentAccepted,
      saveHistory = true,
      retentionPolicy = '30d',
      title,
    } = req.body as {
      leftImageDataUrl?: string;
      rightImageDataUrl?: string;
      dominantHand?: DominantHand;
      consentAccepted?: boolean;
      saveHistory?: boolean;
      retentionPolicy?: PalmAnalysisRecord['retentionPolicy'];
      title?: string;
    };

    if (!consentAccepted) {
      res.status(400).json({
        error: 'Cần xác nhận đồng ý xử lý dữ liệu sinh trắc bàn tay trước khi phân tích.',
      });
      return;
    }
    if (!leftImageDataUrl && !rightImageDataUrl) {
      res.status(400).json({ error: 'Vui lòng cung cấp ít nhất một ảnh lòng bàn tay.' });
      return;
    }

    const quotaCheck = checkAndConsumeQuota(
      session && session.userId !== 'system-admin' ? session.userId : null,
      guestKey,
      'analysis'
    );
    if (!quotaCheck.allowed) {
      res.status(429).json({
        error: `Bạn đã dùng hết ${quotaCheck.limit} lượt phân tích miễn phí trong ngày hôm nay. Vui lòng quay lại vào ngày mai.`,
      });
      return;
    }

    const [leftQuality, rightQuality] = await Promise.all([
      leftImageDataUrl ? checkPalmImageQuality(leftImageDataUrl, 'left') : Promise.resolve(undefined),
      rightImageDataUrl ? checkPalmImageQuality(rightImageDataUrl, 'right') : Promise.resolve(undefined),
    ]);

    if (leftQuality && !leftQuality.isPalm) {
      res.status(422).json({
        error: 'Ảnh bàn tay trái chưa đúng khuôn lòng bàn tay mở. Vui lòng chụp lại theo hướng dẫn.',
        qualityFailure: { side: 'left', quality: leftQuality },
      });
      return;
    }
    if (rightQuality && !rightQuality.isPalm) {
      res.status(422).json({
        error: 'Ảnh bàn tay phải chưa đúng khuôn lòng bàn tay mở. Vui lòng chụp lại theo hướng dẫn.',
        qualityFailure: { side: 'right', quality: rightQuality },
      });
      return;
    }

    const [leftHand, rightHand] = await Promise.all([
      leftImageDataUrl && leftQuality
        ? analyzeSingleHand(leftImageDataUrl, 'left', leftQuality)
        : Promise.resolve(undefined),
      rightImageDataUrl && rightQuality
        ? analyzeSingleHand(rightImageDataUrl, 'right', rightQuality)
        : Promise.resolve(undefined),
    ]);

    const comparison = await compareTwoHands(leftHand, rightHand, dominantHand);
    const chapters = await generateThienThuChapters(leftHand, rightHand, comparison, dominantHand);

    const record: PalmAnalysisRecord = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      title:
        title?.trim() ||
        `Hồ sơ Mệnh Văn · ${new Date().toLocaleDateString('vi-VN')}`,
      dominantHand,
      leftHand,
      rightHand,
      comparison,
      chapters,
      retentionPolicy,
    };

    recordUsageMetrics('analysis');
    addLog('info', 'analysis', 'Hoàn tất phiên phân tích bàn tay và khởi tạo Thiên Thư 12 chương.');

    if (session && session.userId !== 'system-admin' && saveHistory && retentionPolicy !== 'session_only') {
      saveUserAnalysis(session.userId, record);
    }

    const quota = getQuotaStatus(session?.userId ?? null, guestKey);
    res.json({ record, quota });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Quá trình phân tích bàn tay gặp sự cố.';
    addLog('error', 'gemini', `Lỗi phân tích: ${msg}`);
    res.status(500).json({ error: msg });
  }
});

// --- Time-series Snapshot Comparison (Huyền Ảnh) ---
app.post('/api/palm/compare-snapshots', async (req, res) => {
  try {
    const { session, guestKey } = getRequestContext(req);
    const { olderImageDataUrl, newerImageDataUrl, olderLabel, newerLabel } = req.body as {
      olderImageDataUrl?: string;
      newerImageDataUrl?: string;
      olderLabel?: string;
      newerLabel?: string;
    };
    if (!olderImageDataUrl || !newerImageDataUrl) {
      res.status(400).json({ error: 'Cần hai ảnh bàn tay ở hai thời điểm để đối chiếu.' });
      return;
    }
    const quotaCheck = checkAndConsumeQuota(
      session && session.userId !== 'system-admin' ? session.userId : null,
      guestKey,
      'ai'
    );
    if (!quotaCheck.allowed) {
      res.status(429).json({ error: 'Bạn đã hết lượt hỏi đáp/đối chiếu AI miễn phí hôm nay.' });
      return;
    }
    const result = await compareSnapshotsOverTime(
      olderImageDataUrl,
      newerImageDataUrl,
      olderLabel || 'Thời điểm trước',
      newerLabel || 'Thời điểm hiện tại'
    );
    recordUsageMetrics('chat');
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Lỗi đối chiếu ảnh.' });
  }
});

// --- Huyền Đàm AI Chat ---
app.post('/api/chat', async (req, res) => {
  try {
    const { session, guestKey } = getRequestContext(req);
    const { message, history = [], analysisContext, attachedImageDataUrl, referencedLine } = req.body as {
      message?: string;
      history?: ChatMessage[];
      analysisContext?: PalmAnalysisRecord | null;
      attachedImageDataUrl?: string;
      referencedLine?: string;
    };
    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi.' });
      return;
    }
    const quotaCheck = checkAndConsumeQuota(
      session && session.userId !== 'system-admin' ? session.userId : null,
      guestKey,
      'ai'
    );
    if (!quotaCheck.allowed) {
      res.status(429).json({
        error: `Bạn đã đạt giới hạn ${quotaCheck.limit} câu hỏi miễn phí hôm nay với Huyền Đàm AI.`,
      });
      return;
    }

    const reply = await chatWithHuyenDam({
      message: message.trim(),
      history,
      analysisContext,
      attachedImageDataUrl,
    });

    recordUsageMetrics('chat');

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message.trim(),
      createdAt: new Date().toISOString(),
      attachedImage: attachedImageDataUrl,
      referencedLine,
    };
    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: reply,
      createdAt: new Date().toISOString(),
      referencedLine,
    };

    if (session && session.userId !== 'system-admin') {
      appendUserChatMessages(session.userId, [userMsg, assistantMsg]);
    }

    const quota = getQuotaStatus(session?.userId ?? null, guestKey);
    res.json({ reply, userMsg, assistantMsg, quota });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Trợ lý Huyền Đàm tạm thời gián đoạn.';
    addLog('error', 'gemini', `Lỗi chatbot: ${msg}`);
    res.status(500).json({ error: msg });
  }
});

// --- User History, Snapshots & Privacy Routes ---
app.get('/api/user/history', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Vui lòng đăng nhập để xem hồ sơ cá nhân.' });
    return;
  }
  res.json(getUserHistory(session.userId));
});

app.patch('/api/user/analyses/:id', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Chưa đăng nhập.' });
    return;
  }
  const { leftHand, rightHand, journalNote, title, retentionPolicy } = req.body as Partial<PalmAnalysisRecord>;
  const safePatch: Partial<PalmAnalysisRecord> = {};
  if (leftHand !== undefined) safePatch.leftHand = leftHand;
  if (rightHand !== undefined) safePatch.rightHand = rightHand;
  if (typeof journalNote === 'string') safePatch.journalNote = journalNote;
  if (typeof title === 'string') safePatch.title = title;
  if (retentionPolicy !== undefined) safePatch.retentionPolicy = retentionPolicy;

  const updated = updateUserAnalysis(session.userId, req.params.id, safePatch);
  if (!updated) {
    res.status(404).json({ error: 'Không tìm thấy hồ sơ.' });
    return;
  }
  res.json({ record: updated });
});

app.delete('/api/user/analyses/:id', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Chưa đăng nhập.' });
    return;
  }
  const ok = deleteUserAnalysis(session.userId, req.params.id);
  res.json({ ok });
});

app.post('/api/user/snapshots', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Vui lòng đăng nhập để lưu mốc ảnh Huyền Ảnh.' });
    return;
  }
  const { label, side, imageDataUrl, note, analysisId } = req.body as {
    label?: string;
    side?: 'left' | 'right';
    imageDataUrl?: string;
    note?: string;
    analysisId?: string;
  };
  if (!imageDataUrl) {
    res.status(400).json({ error: 'Thiếu ảnh bàn tay.' });
    return;
  }
  const snapshots = addUserSnapshot(session.userId, {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    label: label || `Mốc ${new Date().toLocaleDateString('vi-VN')}`,
    side: side || 'right',
    imageDataUrl,
    note: note || '',
    analysisId,
  });
  res.json({ snapshots });
});

app.delete('/api/user/snapshots/:id', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Chưa đăng nhập.' });
    return;
  }
  const snapshots = deleteUserSnapshot(session.userId, req.params.id);
  res.json({ snapshots });
});

app.delete('/api/user/chat', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Chưa đăng nhập.' });
    return;
  }
  clearUserChat(session.userId);
  res.json({ ok: true });
});

app.get('/api/user/export', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Chưa đăng nhập.' });
    return;
  }
  const user = getUserById(session.userId);
  const history = getUserHistory(session.userId);
  res.json({
    exportedAt: new Date().toISOString(),
    profile: formatUserResponse(user),
    ...history,
  });
});

app.delete('/api/user/data', (req, res) => {
  const { session } = getRequestContext(req);
  if (!session || session.userId === 'system-admin') {
    res.status(401).json({ error: 'Chưa đăng nhập.' });
    return;
  }
  wipeAllUserData(session.userId);
  res.json({ ok: true });
});

// --- Shared Reports (Private Link without biometric raw photos) ---
app.post('/api/reports/share', (req, res) => {
  const { title, dominantHand, chapters, comparison } = req.body as Partial<PalmAnalysisRecord>;
  if (!chapters || !Array.isArray(chapters) || chapters.length === 0) {
    res.status(400).json({ error: 'Không có nội dung Thiên Thư để chia sẻ.' });
    return;
  }
  const shareToken = createSharedReport({
    title: title || 'Thiên Thư Mệnh Văn',
    dominantHand: dominantHand || 'right',
    chapters,
    comparison,
  });
  res.json({ shareToken });
});

app.get('/api/reports/shared/:token', (req, res) => {
  const report = getSharedReport(req.params.token);
  if (!report) {
    res.status(404).json({ error: 'Không tìm thấy bản Thiên Thư được chia sẻ.' });
    return;
  }
  res.json({ report });
});

// --- Library, FAQs & Feedback ---
app.get('/api/library', (_req, res) => {
  res.json(getLibraryAndFaqs());
});

app.post('/api/feedback', (req, res) => {
  const { authorLabel, category, message } = req.body as {
    authorLabel?: string;
    category?: string;
    message?: string;
  };
  if (!message || !message.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung phản hồi.' });
    return;
  }
  const entry = addFeedback(authorLabel || 'Khách', category || 'Góp ý', message.trim());
  res.json({ entry });
});

// --- Admin & Staff Dashboard Routes ---
app.get('/api/admin/bootstrap-status', (_req, res) => {
  res.json(getAdminBootstrapStatus());
});

app.post('/api/admin/claim', (req, res) => {
  try {
    const { password } = req.body as { password?: string };
    if (!password) {
      res.status(400).json({ error: 'Vui lòng nhập mật khẩu quản trị.' });
      return;
    }
    const token = claimFirstRunAdmin(password);
    res.json({ token });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể thiết lập quản trị.' });
  }
});

app.post('/api/admin/login', (req, res) => {
  try {
    const { passcode } = req.body as { passcode?: string };
    if (!passcode) {
      res.status(400).json({ error: 'Vui lòng nhập mã quản trị.' });
      return;
    }
    const token = verifyAdminPasscode(passcode);
    res.json({ token });
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Xác thực thất bại.' });
  }
});

function requireStaffOrAdmin(req: express.Request, res: express.Response): { role: 'staff' | 'admin' } | null {
  const { session } = getRequestContext(req);
  if (!session || (session.role !== 'admin' && session.role !== 'staff')) {
    res.status(403).json({ error: 'Yêu cầu quyền Quản trị viên hoặc Nhân viên vận hành.' });
    return null;
  }
  return { role: session.role };
}

app.get('/api/admin/overview', (req, res) => {
  const auth = requireStaffOrAdmin(req, res);
  if (!auth) return;
  res.json({ ...getAdminOverview(), currentRole: auth.role });
});

app.put('/api/admin/settings', (req, res) => {
  const auth = requireStaffOrAdmin(req, res);
  if (!auth) return;
  if (auth.role !== 'admin') {
    res.status(403).json({ error: 'Chỉ Admin mới có quyền thay đổi cấu hình hệ thống.' });
    return;
  }
  const settings = updateAdminSettings(req.body);
  res.json({ settings });
});

app.patch('/api/admin/users/:id/role', (req, res) => {
  const auth = requireStaffOrAdmin(req, res);
  if (!auth || auth.role !== 'admin') {
    if (auth) res.status(403).json({ error: 'Chỉ Admin mới có quyền phân quyền tài khoản.' });
    return;
  }
  try {
    const { role } = req.body as { role: 'user' | 'staff' | 'admin' };
    const updated = updateUserRole(req.params.id, role);
    res.json({ user: formatUserResponse(updated) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Lỗi phân quyền.' });
  }
});

app.post('/api/admin/faqs', (req, res) => {
  if (!requireStaffOrAdmin(req, res)) return;
  const { id, question, answer, category } = req.body;
  const faqs = upsertFaq({
    id: id || crypto.randomUUID(),
    question,
    answer,
    category: category || 'Chung',
  });
  res.json({ faqs });
});

app.delete('/api/admin/faqs/:id', (req, res) => {
  if (!requireStaffOrAdmin(req, res)) return;
  res.json({ faqs: deleteFaq(req.params.id) });
});

app.post('/api/admin/library', (req, res) => {
  if (!requireStaffOrAdmin(req, res)) return;
  const article = req.body;
  const library = upsertArticle({
    ...article,
    id: article.id || crypto.randomUUID(),
    slug: article.slug || `bai-viet-${Date.now()}`,
  });
  res.json({ library });
});

app.delete('/api/admin/library/:id', (req, res) => {
  if (!requireStaffOrAdmin(req, res)) return;
  res.json({ library: deleteArticle(req.params.id) });
});

app.patch('/api/admin/feedback/:id', (req, res) => {
  if (!requireStaffOrAdmin(req, res)) return;
  res.json({ feedbacks: updateFeedbackStatus(req.params.id, req.body.status || 'reviewed') });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MỆNH VĂN server listening on http://localhost:${PORT}`);
  });
}

startServer();

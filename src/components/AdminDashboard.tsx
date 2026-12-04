import { Lock, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import type { FaqItem, LibraryArticle } from '../types/palmistry';

interface AdminDashboardProps {
  onKnowledgeUpdated: () => void;
}

export function AdminDashboard({ onKnowledgeUpdated }: AdminDashboardProps) {
  const [bootstrap, setBootstrap] = useState<{
    envConfigured: boolean;
    claimed: boolean;
    needsFirstRunClaim: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof api.adminOverview>> | null>(
    null
  );

  // Settings form
  const [dailyAiLimit, setDailyAiLimit] = useState(15);
  const [dailyAnalysisLimit, setDailyAnalysisLimit] = useState(5);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // FAQ form
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [faqCategory, setFaqCategory] = useState('Chung');

  // Article form
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState('Nhập môn');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artBody, setArtBody] = useState('');

  const loadOverview = async () => {
    try {
      const data = await api.adminOverview();
      setOverview(data);
      setDailyAiLimit(data.settings.dailyAiLimitFree);
      setDailyAnalysisLimit(data.settings.dailyAnalysisLimitFree);
    } catch {
      // Not authenticated as admin/staff yet
    }
  };

  useEffect(() => {
    api.adminBootstrapStatus().then(setBootstrap).catch(() => undefined);
    loadOverview();
  }, []);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = bootstrap?.needsFirstRunClaim
        ? await api.adminClaim(passcode)
        : await api.adminLogin(passcode);
      setAuthToken(res.token);
      setPasscode('');
      await loadOverview();
      const b = await api.adminBootstrapStatus();
      setBootstrap(b);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xác thực quản trị thất bại.');
    }
  };

  const handleSaveSettings = async () => {
    await api.adminUpdateSettings({
      dailyAiLimitFree: dailyAiLimit,
      dailyAnalysisLimitFree: dailyAnalysisLimit,
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
    await loadOverview();
  };

  const handleRoleChange = async (userId: string, role: 'user' | 'staff' | 'admin') => {
    await api.adminUpdateRole(userId, role);
    await loadOverview();
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) return;
    await api.adminUpsertFaq({
      question: faqQuestion.trim(),
      answer: faqAnswer.trim(),
      category: faqCategory.trim() || 'Chung',
    });
    setFaqQuestion('');
    setFaqAnswer('');
    await loadOverview();
    onKnowledgeUpdated();
  };

  const handleDeleteFaq = async (id: string) => {
    await api.adminDeleteFaq(id);
    await loadOverview();
    onKnowledgeUpdated();
  };

  const handleAddArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim() || !artBody.trim()) return;
    await api.adminUpsertArticle({
      title: artTitle.trim(),
      category: artCategory.trim() || 'Nhập môn',
      readTime: '5 phút đọc',
      excerpt: artExcerpt.trim() || artBody.slice(0, 120),
      imageUrl: '/src/assets/images/tang_thu_archive_1796352317780.jpg',
      tableOfContents: [artTitle.trim()],
      sections: [{ heading: 'Nội dung chi tiết', body: artBody.trim() }],
      relatedIds: [],
    });
    setArtTitle('');
    setArtExcerpt('');
    setArtBody('');
    await loadOverview();
    onKnowledgeUpdated();
  };

  const handleDeleteArticle = async (id: string) => {
    await api.adminDeleteArticle(id);
    await loadOverview();
    onKnowledgeUpdated();
  };

  if (!overview) {
    return (
      <div className="mx-auto max-w-[540px] px-4 py-16">
        <div className="rounded-sm border border-[#C9A86A]/35 bg-[#10191E] p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#C9A86A]">
            <Lock className="h-4 w-4" />
            <span>Khu Vực Quản Trị &amp; Vận Hành</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#F4EFE6]">
            {bootstrap?.needsFirstRunClaim
              ? 'Thiết Lập Mật Khẩu Quản Trị Lần Đầu'
              : 'Xác Thực Quyền Quản Trị'}
          </h1>
          <p className="text-xs leading-relaxed text-[#B6AFA3]">
            {bootstrap?.needsFirstRunClaim
              ? 'Chưa phát hiện cấu hình quản trị viên. Hãy đặt mật khẩu quản trị đầu tiên (tối thiểu 8 ký tự) để bảo vệ bảng điều khiển. Biểu mẫu này sẽ tự khóa sau khi thiết lập.'
              : 'Nhập mã quản trị viên (hoặc đăng nhập bằng tài khoản có phân quyền Staff/Admin ở mục Hồ Sơ).'}
          </p>

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            <input
              type="password"
              required
              minLength={bootstrap?.needsFirstRunClaim ? 8 : 4}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={
                bootstrap?.needsFirstRunClaim
                  ? 'Đặt mật khẩu quản trị (≥ 8 ký tự)'
                  : 'Nhập mật khẩu / mã quản trị'
              }
              className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6]"
            />
            {authError && <p className="text-xs text-[#FB7185]">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-sm bg-[#C9A86A] py-2.5 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
            >
              {bootstrap?.needsFirstRunClaim ? 'Xác nhận thiết lập Admin' : 'Mở bảng quản trị'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const isAdmin = overview.currentRole === 'admin';

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 space-y-8">
      {/* Header + Privacy Isolation Notice */}
      <div className="border-b border-[#F4EFE6]/10 pb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Bảng Điều Khiển Vận Hành · Vai trò: {isAdmin ? 'Admin' : 'Nhân viên (Staff)'}
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            Quản Trị Nền Tảng Mệnh Văn
          </h1>
        </div>
        <div className="flex items-center gap-2 rounded-sm border border-[#34D399]/35 bg-[#34D399]/10 px-3.5 py-2 text-xs text-[#34D399]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Ảnh bàn tay riêng tư của người dùng bị ẩn hoàn toàn khỏi quyền nhân viên &amp; quản trị</span>
        </div>
      </div>

      {/* Aggregate Telemetry KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Tài khoản', value: overview.userCount },
          { label: 'Lượt tải ảnh', value: overview.metrics.totalUploads },
          { label: 'Lượt phân tích', value: overview.metrics.totalAnalyses },
          { label: 'Tin nhắn AI', value: overview.metrics.totalAiMessages },
          {
            label: 'Chi phí Gemini ước tính',
            value: `$${overview.metrics.estimatedApiCostUsd.toFixed(4)}`,
          },
          {
            label: 'Gemini API Server',
            value: overview.apiKeyConfigured ? 'Đã kết nối' : 'Chưa cấu hình',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-4">
            <p className="text-xs text-[#B6AFA3]">{kpi.label}</p>
            <p className="mt-1 font-mono-tabular text-xl font-semibold text-[#E5C88B]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* AI Limits & Cost Control (Admin only) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
            Kiểm Soát Hạn Mức AI Miễn Phí
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[#B6AFA3] mb-1">
                Giới hạn câu hỏi Huyền Đàm / ngày
              </label>
              <input
                type="number"
                min={1}
                max={200}
                disabled={!isAdmin}
                value={dailyAiLimit}
                onChange={(e) => setDailyAiLimit(Number(e.target.value))}
                className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-sm text-[#F4EFE6] font-mono-tabular disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-[#B6AFA3] mb-1">
                Giới hạn lượt phân tích bàn tay / ngày
              </label>
              <input
                type="number"
                min={1}
                max={50}
                disabled={!isAdmin}
                value={dailyAnalysisLimit}
                onChange={(e) => setDailyAnalysisLimit(Number(e.target.value))}
                className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-sm text-[#F4EFE6] font-mono-tabular disabled:opacity-60"
              />
            </div>
            {isAdmin && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-[#34D399]">{settingsSaved ? 'Đã lưu cấu hình!' : ''}</span>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="rounded-sm bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#070B0E] cursor-pointer"
                >
                  Cập nhật hạn mức
                </button>
              </div>
            )}
          </div>
        </div>

        {/* User Accounts & RBAC Table */}
        <div className="lg:col-span-7 rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-4 overflow-x-auto">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#C9A86A]" />
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
              Quản Lý Tài Khoản &amp; Phân Quyền
            </h2>
          </div>
          {overview.users.length === 0 ? (
            <p className="text-xs text-[#B6AFA3]">Chưa có người dùng đăng ký tài khoản.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F4EFE6]/10 text-[#B6AFA3]">
                  <th className="py-2 pr-3">Tên / Email</th>
                  <th className="py-2 pr-3">Lượt hôm nay</th>
                  <th className="py-2 pr-3">Hồ sơ lưu</th>
                  <th className="py-2">Vai trò</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE6]/8">
                {overview.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-[#F4EFE6]">{u.displayName}</p>
                      <p className="text-[#B6AFA3]">{u.email}</p>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-tabular text-[#B6AFA3]">
                      {u.analysesUsedToday} ảnh · {u.aiMessagesUsedToday} chat
                    </td>
                    <td className="py-2.5 pr-3 font-mono-tabular text-[#E5C88B]">
                      {u.savedCount}
                    </td>
                    <td className="py-2.5">
                      <select
                        disabled={!isAdmin}
                        value={u.role}
                        onChange={(e) =>
                          handleRoleChange(u.id, e.target.value as 'user' | 'staff' | 'admin')
                        }
                        className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-2 py-1 text-xs text-[#F4EFE6] disabled:opacity-60"
                      >
                        <option value="user">User</option>
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Knowledge Base & FAQ Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Manage Library Articles */}
        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
            Quản Lý Thư Viện Tàng Thư ({overview.library.length})
          </h2>
          <form onSubmit={handleAddArticle} className="space-y-2.5 border-b border-[#F4EFE6]/10 pb-4">
            <input
              type="text"
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              placeholder="Tiêu đề bài viết mới..."
              className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={artCategory}
                onChange={(e) => setArtCategory(e.target.value)}
                placeholder="Chuyên mục"
                className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
              />
              <input
                type="text"
                value={artExcerpt}
                onChange={(e) => setArtExcerpt(e.target.value)}
                placeholder="Tóm tắt ngắn"
                className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
              />
            </div>
            <textarea
              rows={2}
              value={artBody}
              onChange={(e) => setArtBody(e.target.value)}
              placeholder="Nội dung chính bài viết..."
              className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#C9A86A] px-3.5 py-1.5 text-xs font-semibold text-[#070B0E] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm bài viết Tàng Thư</span>
            </button>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {overview.library.map((art: LibraryArticle) => (
              <div
                key={art.id}
                className="flex items-center justify-between gap-2 rounded-sm border border-[#F4EFE6]/8 bg-[#0A1014] px-3 py-2 text-xs"
              >
                <span className="truncate text-[#F4EFE6]">{art.title}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteArticle(art.id)}
                  className="text-[#B6AFA3] hover:text-[#FB7185] shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Manage FAQs */}
        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
            Quản Lý Câu Hỏi Thường Gặp ({overview.faqs.length})
          </h2>
          <form onSubmit={handleAddFaq} className="space-y-2.5 border-b border-[#F4EFE6]/10 pb-4">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
                placeholder="Câu hỏi..."
                className="col-span-2 rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
              />
              <input
                type="text"
                value={faqCategory}
                onChange={(e) => setFaqCategory(e.target.value)}
                placeholder="Nhóm"
                className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
              />
            </div>
            <textarea
              rows={2}
              value={faqAnswer}
              onChange={(e) => setFaqAnswer(e.target.value)}
              placeholder="Câu trả lời minh bạch..."
              className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-xs text-[#F4EFE6]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#C9A86A] px-3.5 py-1.5 text-xs font-semibold text-[#070B0E] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm câu hỏi FAQ</span>
            </button>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {overview.faqs.map((f: FaqItem) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 rounded-sm border border-[#F4EFE6]/8 bg-[#0A1014] px-3 py-2 text-xs"
              >
                <span className="truncate text-[#F4EFE6]">{f.question}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteFaq(f.id)}
                  className="text-[#B6AFA3] hover:text-[#FB7185] shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback & System Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
            Phản Hồi Người Dùng ({overview.feedbacks.length})
          </h2>
          <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
            {overview.feedbacks.length === 0 ? (
              <p className="text-[#B6AFA3]">Chưa có phản hồi nào.</p>
            ) : (
              overview.feedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-sm border border-[#F4EFE6]/8 bg-[#0A1014] p-3 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-[#E5C88B]">
                      {fb.authorLabel} · {fb.category}
                    </p>
                    <p className="mt-1 text-[#F4EFE6]">{fb.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      api
                        .adminReviewFeedback(fb.id, fb.status === 'new' ? 'reviewed' : 'new')
                        .then(loadOverview)
                    }
                    className="text-[11px] text-[#C9A86A] hover:underline shrink-0 cursor-pointer"
                  >
                    {fb.status === 'new' ? 'Đánh dấu đã xem' : 'Đã xem'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
            Nhật Ký Hệ Thống &amp; Theo Dõi Lỗi
          </h2>
          <div className="space-y-1.5 max-h-56 overflow-y-auto font-mono-tabular text-[11px]">
            {overview.logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-2 rounded-sm bg-[#0A1014] px-2.5 py-1.5"
              >
                <span
                  className={
                    log.level === 'error'
                      ? 'text-[#FB7185]'
                      : log.level === 'warn'
                      ? 'text-[#F59E0B]'
                      : 'text-[#34D399]'
                  }
                >
                  [{log.level.toUpperCase()}]
                </span>
                <span className="text-[#B6AFA3] shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString('vi-VN')}
                </span>
                <span className="text-[#F4EFE6]">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

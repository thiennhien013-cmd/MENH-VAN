import { Download, FileText, LogOut, ShieldAlert, Trash2, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import type {
  DominantHand,
  PalmAnalysisRecord,
  QuotaInfo,
  TimelineSnapshot,
  UserProfile,
} from '../types/palmistry';

interface ProfileAccountViewProps {
  user: UserProfile | null;
  quota: QuotaInfo;
  analyses: PalmAnalysisRecord[];
  snapshots: TimelineSnapshot[];
  onAuthSuccess: (user: UserProfile) => void;
  onLogout: () => void;
  onSelectAnalysis: (record: PalmAnalysisRecord) => void;
  onDeleteAnalysis: (id: string) => void;
  onWipeAllData: () => void;
}

export function ProfileAccountView({
  user,
  quota,
  analyses,
  snapshots,
  onAuthSuccess,
  onLogout,
  onSelectAnalysis,
  onDeleteAnalysis,
  onWipeAllData,
}: ProfileAccountViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [dominantHand, setDominantHand] = useState<DominantHand>('right');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmWipe, setConfirmWipe] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res =
        authMode === 'login'
          ? await api.login({ email, password })
          : await api.register({ email, password, displayName, dominantHand });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xác thực thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = async () => {
    const data = await api.exportUserData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `menh-van-du-lieu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMsg.trim()) return;
    await api.submitFeedback({
      authorLabel: user?.displayName || 'Khách phiên',
      category: 'Trải nghiệm',
      message: feedbackMsg.trim(),
    });
    setFeedbackMsg('');
    setFeedbackSent(true);
    setTimeout(() => setFeedbackSent(false), 3000);
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#F4EFE6]/10 pb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Hồ Sơ &amp; Quyền Riêng Tư
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            Quản Lý Dữ Liệu Cá Nhân
          </h1>
        </div>
        {user && (
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-sm border border-[#F4EFE6]/20 px-4 py-2 text-xs text-[#F4EFE6] hover:border-[#FB7185] hover:text-[#FB7185] cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        )}
      </div>

      {!user ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-sm border border-[#C9A86A]/30 bg-[#10191E] p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 border-b border-[#F4EFE6]/10 pb-3">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-[#C9A86A] text-[#070B0E]'
                    : 'text-[#B6AFA3] hover:text-[#F4EFE6]'
                }`}
              >
                Đăng nhập Email
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-[#C9A86A] text-[#070B0E]'
                    : 'text-[#B6AFA3] hover:text-[#F4EFE6]'
                }`}
              >
                Đăng ký tài khoản
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs text-[#B6AFA3] mb-1">Tên hiển thị</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ví dụ: Minh Tâm"
                    className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-[#B6AFA3] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ten@domain.com"
                  className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#B6AFA3] mb-1">Mật khẩu</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6]"
                />
              </div>
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs text-[#B6AFA3] mb-1">Tay thuận mặc định</label>
                  <select
                    value={dominantHand}
                    onChange={(e) => setDominantHand(e.target.value as DominantHand)}
                    className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6]"
                  >
                    <option value="right">Tay phải</option>
                    <option value="left">Tay trái</option>
                    <option value="ambidextrous">Cả hai tay</option>
                  </select>
                </div>
              )}

              {authError && <p className="text-xs text-[#FB7185]">{authError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-sm bg-[#C9A86A] py-2.5 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
              >
                {submitting
                  ? 'Đang xử lý...'
                  : authMode === 'login'
                  ? 'Đăng nhập vào Hồ Sơ'
                  : 'Tạo Hồ Sơ Riêng Tư'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 rounded-sm border border-[#F4EFE6]/10 bg-[#0C1317] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#E5C88B]">
              Trải Nghiệm Theo Phiên &amp; Quyền Riêng Tư
            </h2>
            <p className="text-sm leading-relaxed text-[#B6AFA3]">
              Bạn không bắt buộc phải đăng nhập để sử dụng Khai Chưởng, Huyền Đồ, Thiên Thư và Huyền Đàm AI. Tuy nhiên, tạo tài khoản miễn phí giúp bạn:
            </p>
            <ul className="space-y-2 text-sm text-[#F4EFE6]/90">
              <li>• Lưu giữ lịch sử các cuốn Thiên Thư 12 chương và đối chiếu qua năm tháng.</li>
              <li>• Ghi nhật ký Huyền Ảnh với thanh trượt trước – sau.</li>
              <li>• Tải xuống toàn bộ dữ liệu cá nhân dạng JSON hoặc xóa sạch ảnh sinh trắc bất kỳ lúc nào.</li>
            </ul>
            <div className="border-t border-[#F4EFE6]/10 pt-4 text-xs font-mono-tabular text-[#B6AFA3]">
              Hạn mức phiên hiện tại: Phân tích {quota.analysesUsedToday}/{quota.dailyAnalysisLimit} · AI Chat {quota.aiMessagesUsedToday}/{quota.dailyAiLimit}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Account Info & Privacy Actions */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#C9A86A]">
                <UserCheck className="h-4 w-4" />
                <span>Chủ sở hữu hồ sơ</span>
              </div>
              <p className="font-display text-2xl font-semibold text-[#F4EFE6]">{user.displayName}</p>
              <p className="text-xs text-[#B6AFA3]">{user.email}</p>
              <p className="text-xs font-mono-tabular text-[#E5C88B]">
                Đã lưu: {analyses.length} Thiên Thư · {snapshots.length} mốc Huyền Ảnh
              </p>
            </div>

            <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-5 space-y-3">
              <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                Quyền chủ động dữ liệu
              </p>
              <button
                type="button"
                onClick={handleExport}
                className="w-full inline-flex items-center justify-center gap-2 rounded-sm border border-[#C9A86A]/40 px-3 py-2 text-xs text-[#E5C88B] hover:bg-[#C9A86A]/10 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải toàn bộ dữ liệu cá nhân (.json)</span>
              </button>
              {!confirmWipe ? (
                <button
                  type="button"
                  onClick={() => setConfirmWipe(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-sm border border-[#FB7185]/35 px-3 py-2 text-xs text-[#FB7185] hover:bg-[#FB7185]/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa toàn bộ ảnh &amp; lịch sử</span>
                </button>
              ) : (
                <div className="space-y-2 rounded-sm border border-[#FB7185] bg-[#FB7185]/10 p-3 text-xs">
                  <p className="text-[#FB7185] flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>Xác nhận xóa vĩnh viễn mọi ảnh bàn tay và báo cáo?</span>
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onWipeAllData();
                        setConfirmWipe(false);
                      }}
                      className="rounded-sm bg-[#FB7185] px-3 py-1 text-xs font-semibold text-[#070B0E] cursor-pointer"
                    >
                      Xóa vĩnh viễn
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWipe(false)}
                      className="rounded-sm border border-[#F4EFE6]/20 px-3 py-1 text-xs text-[#F4EFE6] cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Feedback Box */}
            <form
              onSubmit={handleSendFeedback}
              className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-5 space-y-3"
            >
              <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                Gửi phản hồi tới đội ngũ
              </p>
              <textarea
                rows={2}
                value={feedbackMsg}
                onChange={(e) => setFeedbackMsg(e.target.value)}
                placeholder="Góp ý cải thiện độ chính xác hoặc giao diện..."
                className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] p-2.5 text-xs text-[#F4EFE6]"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#34D399]">
                  {feedbackSent ? 'Đã ghi nhận phản hồi!' : ''}
                </span>
                <button
                  type="submit"
                  className="rounded-sm bg-[#C9A86A] px-3 py-1.5 text-xs font-semibold text-[#070B0E] cursor-pointer"
                >
                  Gửi góp ý
                </button>
              </div>
            </form>
          </div>

          {/* Saved Analyses History */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
              Lịch Sử Hồ Sơ &amp; Thiên Thư Đã Lưu
            </h2>
            {analyses.length === 0 ? (
              <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#0C1317] p-8 text-center text-sm text-[#B6AFA3]">
                Chưa có hồ sơ phân tích nào được lưu trong tài khoản.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {analyses.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-sm border border-[#F4EFE6]/12 bg-[#10191E] p-5 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#C9A86A]">
                        <FileText className="h-3.5 w-3.5" />
                        <span>{new Date(rec.createdAt).toLocaleString('vi-VN')}</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#F4EFE6]">
                        {rec.title}
                      </h3>
                      <p className="text-xs text-[#B6AFA3]">
                        Tay trái: {rec.leftHand ? 'Có' : 'Không'} · Tay phải:{' '}
                        {rec.rightHand ? 'Có' : 'Không'} · Lưu trữ: {rec.retentionPolicy}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectAnalysis(rec)}
                        className="mt-2 inline-block text-xs font-medium text-[#E5C88B] hover:underline cursor-pointer"
                      >
                        Mở trong Huyền Đồ &amp; Thiên Thư →
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAnalysis(rec.id)}
                      aria-label="Xóa hồ sơ"
                      className="text-[#B6AFA3] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

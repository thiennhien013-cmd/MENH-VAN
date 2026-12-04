import { Clock, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import type { PalmAnalysisRecord, TimelineSnapshot } from '../types/palmistry';

interface TimelineCompareViewProps {
  snapshots: TimelineSnapshot[];
  isLoggedIn: boolean;
  currentRecord: PalmAnalysisRecord | null;
  onSnapshotsChange: (next: TimelineSnapshot[]) => void;
}

type CompareMode = 'side_by_side' | 'slider' | 'overlay';

export function TimelineCompareView({
  snapshots,
  isLoggedIn,
  currentRecord,
  onSnapshotsChange,
}: TimelineCompareViewProps) {
  const [mode, setMode] = useState<CompareMode>('side_by_side');
  const [sliderPos, setSliderPos] = useState(50);
  const [overlayOpacity, setOverlayOpacity] = useState(50);

  const [olderId, setOlderId] = useState<string>(snapshots[1]?.id || snapshots[0]?.id || '');
  const [newerId, setNewerId] = useState<string>(snapshots[0]?.id || '');

  const [newLabel, setNewLabel] = useState('');
  const [newSide, setNewSide] = useState<'left' | 'right'>('right');
  const [newNote, setNewNote] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [comparing, setComparing] = useState(false);
  const [compareResult, setCompareResult] = useState<{
    visualChanges: string[];
    stableFeatures: string[];
    lightingOrAngleNote: string;
    summary: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const olderSnap = snapshots.find((s) => s.id === olderId) || snapshots[1] || snapshots[0];
  const newerSnap = snapshots.find((s) => s.id === newerId) || snapshots[0];

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setNewImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSnapshot = async () => {
    setError(null);
    const imgToSave =
      newImage ||
      (newSide === 'right'
        ? currentRecord?.rightHand?.imageDataUrl
        : currentRecord?.leftHand?.imageDataUrl);
    if (!imgToSave) {
      setError('Vui lòng chọn ảnh hoặc hoàn thành Khai Chưởng để lưu mốc thời gian.');
      return;
    }

    const ordinal =
      snapshots.length === 0
        ? 'Lần đầu'
        : snapshots.length === 1
        ? 'Lần thứ hai'
        : snapshots.length === 2
        ? 'Lần thứ ba'
        : `Lần thứ ${snapshots.length + 1}`;
    const label = newLabel.trim() || `${ordinal} · ${new Date().toLocaleDateString('vi-VN')}`;

    if (!isLoggedIn) {
      const localSnap: TimelineSnapshot = {
        id: `local-${Date.now()}`,
        createdAt: new Date().toISOString(),
        label,
        side: newSide,
        imageDataUrl: imgToSave,
        note: newNote.trim(),
      };
      const next = [localSnap, ...snapshots];
      onSnapshotsChange(next);
      setNewerId(localSnap.id);
      if (next[1]) setOlderId(next[1].id);
      setNewLabel('');
      setNewNote('');
      setNewImage(null);
      return;
    }

    setSaving(true);
    try {
      const { snapshots: updated } = await api.addSnapshot({
        label,
        side: newSide,
        imageDataUrl: imgToSave,
        note: newNote.trim(),
        analysisId: currentRecord?.id,
      });
      onSnapshotsChange(updated);
      if (updated[0]) setNewerId(updated[0].id);
      if (updated[1]) setOlderId(updated[1].id);
      setNewLabel('');
      setNewNote('');
      setNewImage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu mốc ảnh.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    if (!isLoggedIn) {
      onSnapshotsChange(snapshots.filter((s) => s.id !== id));
      return;
    }
    const { snapshots: updated } = await api.deleteSnapshot(id);
    onSnapshotsChange(updated);
  };

  const handleRunAiDiff = async () => {
    if (!olderSnap || !newerSnap || olderSnap.id === newerSnap.id) {
      setError('Cần chọn 2 mốc thời gian khác nhau để AI đối chiếu.');
      return;
    }
    setError(null);
    setComparing(true);
    try {
      const { result } = await api.compareSnapshots({
        olderImageDataUrl: olderSnap.imageDataUrl,
        newerImageDataUrl: newerSnap.imageDataUrl,
        olderLabel: olderSnap.label,
        newerLabel: newerSnap.label,
      });
      setCompareResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi đối chiếu qua AI.');
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#F4EFE6]/10 pb-6">
        <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
          Huyền Ảnh · Nhật Ký Bàn Tay Qua Thời Gian
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
          Theo Dõi &amp; Đối Chiếu Ảnh Theo Thời Gian
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#B6AFA3]">
          Lưu trữ ảnh lòng bàn tay qua từng giai đoạn để quan sát thay đổi hình thái bề mặt và ghi chú nhật ký. AI chỉ mô tả những thay đổi quan sát được, không suy diễn thay đổi vận mệnh.
        </p>
      </div>

      {/* Add New Snapshot Form */}
      <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
          Lưu Mốc Huyền Ảnh Mới
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Nhãn thời điểm (vd: Lần thứ hai)"
            className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-sm text-[#F4EFE6]"
          />
          <select
            value={newSide}
            onChange={(e) => setNewSide(e.target.value as 'left' | 'right')}
            className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-sm text-[#F4EFE6]"
          >
            <option value="right">Bàn tay Phải</option>
            <option value="left">Bàn tay Trái</option>
          </select>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Nhật ký cá nhân cho mốc này..."
            className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2 text-sm text-[#F4EFE6] md:col-span-2"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="rounded-sm border border-[#F4EFE6]/20 bg-[#0A1014] px-3.5 py-2 text-xs text-[#F4EFE6] hover:border-[#C9A86A] cursor-pointer">
              <span>{newImage ? 'Đã chọn ảnh từ máy' : 'Tải ảnh mới từ thiết bị'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
            </label>
            {currentRecord && (
              <span className="text-xs text-[#B6AFA3]">
                Hoặc dùng ngay ảnh vừa phân tích ở Khai Chưởng
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu vào dòng thời gian'}</span>
          </button>
        </div>

        {error && <p className="text-xs text-[#FB7185]">{error}</p>}
      </div>

      {/* Timeline Strip */}
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
          Dòng thời gian đã lưu ({snapshots.length} mốc)
        </p>
        {snapshots.length === 0 ? (
          <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#0C1317] p-8 text-center text-sm text-[#B6AFA3]">
            <Clock className="mx-auto h-7 w-7 text-[#C9A86A] mb-2" />
            Chưa có mốc ảnh nào. Hãy lưu ít nhất 2 mốc ảnh để sử dụng thanh trượt trước/sau và lớp chồng hình ảnh.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {snapshots.map((snap, idx) => (
              <div
                key={snap.id}
                className="rounded-sm border border-[#F4EFE6]/12 bg-[#10191E] p-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#B6AFA3] mb-2">
                    <span className="text-[#C9A86A] font-medium">
                      {idx === snapshots.length - 1 ? 'Lần đầu' : snap.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(snap.id)}
                      aria-label="Xóa mốc ảnh"
                      className="text-[#B6AFA3] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <img
                    src={snap.imageDataUrl}
                    alt={snap.label}
                    className="h-36 w-full rounded-sm bg-[#070B0E] object-contain"
                  />
                  <p className="mt-2 text-xs font-medium text-[#F4EFE6]">{snap.label}</p>
                  <p className="text-[11px] text-[#B6AFA3]">
                    {snap.side === 'left' ? 'Tay trái' : 'Tay phải'} ·{' '}
                    {new Date(snap.createdAt).toLocaleDateString('vi-VN')}
                  </p>
                  {snap.note && (
                    <p className="mt-1.5 text-xs italic text-[#B6AFA3]">“{snap.note}”</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Visual Comparison Modes */}
      {snapshots.length >= 2 && olderSnap && newerSnap && (
        <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={olderSnap.id}
                onChange={(e) => setOlderId(e.target.value)}
                className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-1.5 text-xs text-[#F4EFE6]"
              >
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    Ảnh trước: {s.label}
                  </option>
                ))}
              </select>
              <select
                value={newerSnap.id}
                onChange={(e) => setNewerId(e.target.value)}
                className="rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-1.5 text-xs text-[#F4EFE6]"
              >
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    Ảnh sau: {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 rounded-sm bg-[#070B0E] p-1 border border-[#F4EFE6]/10">
              {(
                [
                  { id: 'side_by_side', label: 'Ảnh cạnh nhau' },
                  { id: 'slider', label: 'Thanh trượt trước & sau' },
                  { id: 'overlay', label: 'Lớp chồng hình ảnh' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-3 py-1.5 text-xs rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                    mode === m.id
                      ? 'bg-[#C9A86A] text-[#070B0E] font-semibold'
                      : 'text-[#B6AFA3] hover:text-[#F4EFE6]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'side_by_side' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#070B0E] p-3">
                <p className="text-xs text-[#B6AFA3] mb-2">{olderSnap.label}</p>
                <img src={olderSnap.imageDataUrl} alt={olderSnap.label} className="h-72 w-full object-contain" />
              </div>
              <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#070B0E] p-3">
                <p className="text-xs text-[#E5C88B] mb-2">{newerSnap.label}</p>
                <img src={newerSnap.imageDataUrl} alt={newerSnap.label} className="h-72 w-full object-contain" />
              </div>
            </div>
          )}

          {mode === 'slider' && (
            <div className="space-y-3">
              <div className="relative mx-auto max-w-xl h-80 overflow-hidden rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E]">
                <img
                  src={newerSnap.imageDataUrl}
                  alt={newerSnap.label}
                  className="absolute inset-0 h-full w-full object-contain"
                />
                <div
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${sliderPos}%` }}
                >
                  <img
                    src={olderSnap.imageDataUrl}
                    alt={olderSnap.label}
                    className="h-full w-full max-w-none object-contain"
                    style={{ width: '100%' }}
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#C9A86A]"
                  style={{ left: `${sliderPos}%` }}
                />
              </div>
              <div className="mx-auto max-w-xl flex items-center gap-3 text-xs text-[#B6AFA3]">
                <span>{olderSnap.label}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="flex-1 accent-[#C9A86A]"
                />
                <span>{newerSnap.label}</span>
              </div>
            </div>
          )}

          {mode === 'overlay' && (
            <div className="space-y-3">
              <div className="relative mx-auto max-w-xl h-80 overflow-hidden rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E]">
                <img
                  src={olderSnap.imageDataUrl}
                  alt={olderSnap.label}
                  className="absolute inset-0 h-full w-full object-contain"
                />
                <img
                  src={newerSnap.imageDataUrl}
                  alt={newerSnap.label}
                  className="absolute inset-0 h-full w-full object-contain"
                  style={{ opacity: overlayOpacity / 100 }}
                />
              </div>
              <div className="mx-auto max-w-xl flex items-center gap-3 text-xs text-[#B6AFA3]">
                <span>Độ mờ ảnh sau:</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  className="flex-1 accent-[#C9A86A]"
                />
                <span className="font-mono-tabular">{overlayOpacity}%</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#F4EFE6]/10 pt-4">
            <span className="text-xs text-[#B6AFA3]">
              Đối chiếu bằng thị giác AI các khác biệt quan sát được giữa hai thời điểm
            </span>
            <button
              type="button"
              disabled={comparing}
              onClick={handleRunAiDiff}
              className="inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
            >
              {comparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{comparing ? 'Đang đối chiếu...' : 'Tạo báo cáo khác biệt'}</span>
            </button>
          </div>

          {compareResult && (
            <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-5 space-y-3 text-sm">
              <p className="font-medium text-[#E5C88B]">{compareResult.summary}</p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div>
                  <p className="text-[#C9A86A] uppercase tracking-wider mb-1">Điểm thay đổi quan sát được</p>
                  <ul className="space-y-1 text-[#F4EFE6]">
                    {compareResult.visualChanges.map((v, i) => (
                      <li key={i}>• {v}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[#34D399] uppercase tracking-wider mb-1">Đặc điểm giữ nguyên ổn định</p>
                  <ul className="space-y-1 text-[#B6AFA3]">
                    {compareResult.stableFeatures.map((v, i) => (
                      <li key={i}>• {v}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="text-xs text-[#B6AFA3]">
                Ghi chú ánh sáng &amp; góc chụp: {compareResult.lightingOrAngleNote}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

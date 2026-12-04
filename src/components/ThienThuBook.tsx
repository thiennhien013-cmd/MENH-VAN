import { BookOpen, Check, Copy, Printer, Share2, Upload } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import type { PalmAnalysisRecord } from '../types/palmistry';

interface ThienThuBookProps {
  record: PalmAnalysisRecord | null;
  onGoUpload: () => void;
  onAskAiChapter: (chapterTitle: string) => void;
}

export function ThienThuBook({ record, onGoUpload, onAskAiChapter }: ThienThuBookProps) {
  const [activeChapterNum, setActiveChapterNum] = useState<number>(1);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!record) {
    return (
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 py-16 text-center">
        <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-10">
          <BookOpen className="mx-auto h-10 w-10 text-[#C9A86A]" />
          <h2 className="mt-4 font-display text-3xl font-semibold text-[#F4EFE6]">
            Chưa Khởi Tạo Thiên Thư Cá Nhân
          </h2>
          <p className="mt-2 mx-auto max-w-lg text-sm text-[#B6AFA3]">
            Sau khi hoàn thành phân tích tại Khai Chưởng, hệ thống sẽ tự động biên soạn cuốn sách điện tử 12 chương “THIÊN THƯ MỆNH VĂN” dành riêng cho bàn tay của bạn.
          </p>
          <button
            type="button"
            onClick={onGoUpload}
            className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-5 py-2.5 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Khai Chưởng ngay</span>
          </button>
        </div>
      </div>
    );
  }

  const activeChapter =
    record.chapters.find((c) => c.number === activeChapterNum) || record.chapters[0];

  const handlePrintPdf = () => {
    window.print();
  };

  const handleShare = async () => {
    setSharing(true);
    try {
      const { shareToken } = await api.shareReport(record);
      const url = `${window.location.origin}/?shared=${shareToken}`;
      setShareUrl(url);
    } catch {
      // handled silently
    } finally {
      setSharing(false);
    }
  };

  const handleCopyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      {/* Book Cover & Actions Header */}
      <div className="no-print flex flex-col gap-6 border-b border-[#F4EFE6]/10 pb-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-5">
          <img
            src="/src/assets/images/thien_thu_manuscript_1796352316454.jpg"
            alt="Bìa Thiên Thư Mệnh Văn"
            referrerPolicy="no-referrer"
            className="hidden sm:block h-28 w-20 rounded-sm border border-[#C9A86A]/40 object-cover shrink-0"
          />
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
              Thư tịch cá nhân hóa · 12 Chương
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
              THIÊN THƯ MỆNH VĂN
            </h1>
            <p className="mt-1 text-sm text-[#B6AFA3]">
              Hồ sơ luận giải bàn tay · {record.title} ·{' '}
              {new Date(record.createdAt).toLocaleDateString('vi-VN')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-4 py-2.5 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>In / Tải PDF (12 chương)</span>
          </button>
          <button
            type="button"
            disabled={sharing}
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-sm border border-[#C9A86A]/40 px-4 py-2.5 text-xs font-medium text-[#E5C88B] hover:bg-[#C9A86A]/10 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="h-4 w-4" />
            <span>{sharing ? 'Đang tạo liên kết...' : 'Chia sẻ liên kết riêng tư'}</span>
          </button>
        </div>
      </div>

      {shareUrl && (
        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#34D399]/35 bg-[#34D399]/10 px-4 py-3 text-xs">
          <div className="truncate text-[#F4EFE6]">
            <span className="text-[#34D399] font-medium">Liên kết riêng tư (không kèm ảnh sinh trắc gốc): </span>
            <span className="font-mono-tabular">{shareUrl}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#10191E] px-3 py-1.5 text-xs text-[#E5C88B] border border-[#C9A86A]/30 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
          </button>
        </div>
      )}

      {/* Interactive Online Reader (Screen View) */}
      <div className="no-print mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Table of Contents Rail */}
        <aside className="lg:col-span-4 space-y-1.5">
          <p className="text-xs uppercase tracking-[0.16em] text-[#C9A86A] mb-3">
            Mục lục Thập Nhị Chương
          </p>
          {record.chapters.map((ch) => {
            const active = ch.number === activeChapter?.number;
            return (
              <button
                key={ch.number}
                type="button"
                onClick={() => setActiveChapterNum(ch.number)}
                className={`w-full rounded-sm border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C9A86A] bg-[#152128] text-[#E5C88B]'
                    : 'border-[#F4EFE6]/10 bg-[#0C1317] text-[#B6AFA3] hover:text-[#F4EFE6]'
                }`}
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-tabular text-xs text-[#C9A86A]">
                    {String(ch.number).padStart(2, '0')}
                  </span>
                  <span className="text-sm font-medium">{ch.title}</span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Chapter Manuscript Page */}
        {activeChapter && (
          <article className="lg:col-span-8 rounded-sm border border-[#C9A86A]/30 bg-[#10191E] p-6 sm:p-10 space-y-6">
            <div className="border-b border-[#F4EFE6]/10 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C9A86A]">
                <span className="uppercase tracking-[0.16em]">
                  Chương {activeChapter.number} / 12 · {activeChapter.subtitle}
                </span>
                <span>{activeChapter.confidenceLabel}</span>
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                {activeChapter.title}
              </h2>
            </div>

            {/* Hand Images Reference */}
            {(record.leftHand || record.rightHand) && activeChapter.number <= 2 && (
              <div className="grid grid-cols-2 gap-4">
                {record.leftHand && (
                  <figure className="rounded-sm border border-[#F4EFE6]/10 bg-[#070B0E] p-2">
                    <img
                      src={record.leftHand.imageDataUrl}
                      alt="Lòng bàn tay trái"
                      className="h-44 w-full object-contain"
                    />
                    <figcaption className="mt-1.5 text-center text-xs text-[#B6AFA3]">
                      Hình 1A · Tả chưởng (Tay trái)
                    </figcaption>
                  </figure>
                )}
                {record.rightHand && (
                  <figure className="rounded-sm border border-[#F4EFE6]/10 bg-[#070B0E] p-2">
                    <img
                      src={record.rightHand.imageDataUrl}
                      alt="Lòng bàn tay phải"
                      className="h-44 w-full object-contain"
                    />
                    <figcaption className="mt-1.5 text-center text-xs text-[#B6AFA3]">
                      Hình 1B · Hữu chưởng (Tay phải)
                    </figcaption>
                  </figure>
                )}
              </div>
            )}

            <div className="space-y-5 max-w-prose">
              <div>
                <h3 className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                  1. Đặc điểm nhận diện thực tế
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#F4EFE6]">
                  {activeChapter.observedDetails}
                </p>
              </div>

              <div>
                <h3 className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                  2. Phân tích chi tiết
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#F4EFE6]/90">
                  {activeChapter.detailedAnalysis}
                </p>
              </div>

              <div>
                <h3 className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                  3. Diễn giải theo cổ thư &amp; trường phái truyền thống
                </h3>
                <p className="mt-2 text-base leading-relaxed text-[#B6AFA3]">
                  {activeChapter.traditionalInterpretation}
                </p>
              </div>

              {activeChapter.insufficientDataNotes && (
                <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-4">
                  <p className="text-xs uppercase tracking-[0.12em] text-[#F59E0B]">
                    Giới hạn dữ liệu quan sát
                  </p>
                  <p className="mt-1 text-sm text-[#B6AFA3]">
                    {activeChapter.insufficientDataNotes}
                  </p>
                </div>
              )}

              <div className="border-t border-[#F4EFE6]/10 pt-5">
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                  Câu hỏi gợi mở tự chiêm nghiệm
                </p>
                <p className="mt-2 font-display text-2xl italic text-[#E5C88B]">
                  “{activeChapter.reflectionQuestion}”
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4EFE6]/10 pt-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeChapter.number <= 1}
                  onClick={() => setActiveChapterNum((n) => Math.max(1, n - 1))}
                  className="rounded-sm border border-[#F4EFE6]/15 px-3 py-1.5 text-xs text-[#F4EFE6] disabled:opacity-40 cursor-pointer"
                >
                  ← Chương trước
                </button>
                <button
                  type="button"
                  disabled={activeChapter.number >= record.chapters.length}
                  onClick={() =>
                    setActiveChapterNum((n) => Math.min(record.chapters.length, n + 1))
                  }
                  className="rounded-sm border border-[#F4EFE6]/15 px-3 py-1.5 text-xs text-[#F4EFE6] disabled:opacity-40 cursor-pointer"
                >
                  Chương tiếp →
                </button>
              </div>
              <button
                type="button"
                onClick={() => onAskAiChapter(activeChapter.title)}
                className="text-xs font-medium text-[#E5C88B] hover:underline cursor-pointer"
              >
                Đàm đạo cùng AI về chương này →
              </button>
            </div>
          </article>
        )}
      </div>

      {/* Full 12-Chapter Print Book Layout (Visible only when Printing / Exporting PDF) */}
      <div className="hidden print:block print-book space-y-8 p-6">
        <div className="text-center border-b border-stone-300 pb-8">
          <p className="text-xs uppercase tracking-[0.2em]">MỆNH VĂN – 玄掌</p>
          <h1 className="mt-2 font-display text-4xl font-bold">
            THIÊN THƯ MỆNH VĂN – HỒ SƠ LUẬN GIẢI BÀN TAY
          </h1>
          <p className="mt-2 text-sm">
            {record.title} · Ngày lập: {new Date(record.createdAt).toLocaleDateString('vi-VN')}
          </p>
        </div>

        {record.chapters.map((ch) => (
          <section key={ch.number} className="print-page-break py-4 space-y-3 border-b border-stone-200">
            <p className="text-xs uppercase tracking-widest">
              Chương {ch.number} · {ch.confidenceLabel}
            </p>
            <h2 className="font-display text-2xl font-bold">{ch.title}</h2>
            <p className="text-sm"><strong>Nhận diện thực tế:</strong> {ch.observedDetails}</p>
            <p className="text-sm"><strong>Phân tích chi tiết:</strong> {ch.detailedAnalysis}</p>
            <p className="text-sm"><strong>Diễn giải truyền thống:</strong> {ch.traditionalInterpretation}</p>
            {ch.insufficientDataNotes && (
              <p className="text-xs"><strong>Điểm chưa đủ dữ liệu:</strong> {ch.insufficientDataNotes}</p>
            )}
            <p className="text-sm italic">Gợi mở chiêm nghiệm: “{ch.reflectionQuestion}”</p>
          </section>
        ))}
      </div>
    </div>
  );
}

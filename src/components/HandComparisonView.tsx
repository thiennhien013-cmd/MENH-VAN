import { ArrowLeftRight, Upload } from 'lucide-react';
import { useState } from 'react';
import type { DominantHand, PalmAnalysisRecord } from '../types/palmistry';

interface HandComparisonViewProps {
  record: PalmAnalysisRecord | null;
  onGoUpload: () => void;
}

export function HandComparisonView({ record, onGoUpload }: HandComparisonViewProps) {
  const [selectedDominant, setSelectedDominant] = useState<DominantHand>(
    record?.dominantHand || 'right'
  );

  if (!record || !record.leftHand || !record.rightHand || !record.comparison) {
    return (
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 py-16 text-center">
        <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-10">
          <ArrowLeftRight className="mx-auto h-10 w-10 text-[#C9A86A]" />
          <h2 className="mt-4 font-display text-3xl font-semibold text-[#F4EFE6]">
            Cần Đủ Hai Bàn Tay Để Đối Chiếu
          </h2>
          <p className="mt-2 mx-auto max-w-lg text-sm text-[#B6AFA3]">
            Tính năng Đối Chiếu hiển thị song song bàn tay Trái và bàn tay Phải, phân tích khác biệt hình thái và diễn giải đa trường phái theo tay thuận của riêng bạn. Hãy tải lên cả hai lòng bàn tay tại Khai Chưởng.
          </p>
          <button
            type="button"
            onClick={onGoUpload}
            className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-5 py-2.5 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Tải đủ hai bàn tay</span>
          </button>
        </div>
      </div>
    );
  }

  const { leftHand, rightHand, comparison } = record;

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#F4EFE6]/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Đối Chiếu · Tả Hữu Song Chưởng
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            So Sánh Bàn Tay Trái Và Bàn Tay Phải
          </h1>
          <p className="mt-2 text-sm text-[#B6AFA3]">
            Không mặc định cùng một khuôn mẫu cho mọi người — đối chiếu dựa trên tay thuận thực tế và dữ liệu AI quan sát được.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#B6AFA3]">Tay thuận khai báo:</span>
          <select
            value={selectedDominant}
            onChange={(e) => setSelectedDominant(e.target.value as DominantHand)}
            className="rounded-sm border border-[#C9A86A]/40 bg-[#0C1317] px-3 py-1.5 text-xs text-[#E5C88B]"
          >
            <option value="right">Tay phải thuận</option>
            <option value="left">Tay trái thuận</option>
            <option value="ambidextrous">Thuận cả hai tay</option>
          </select>
        </div>
      </div>

      {/* Side by Side Visual Comparison */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-sm border border-[#F4EFE6]/12 bg-[#10191E] p-5">
          <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
              Bàn Tay Trái (Tả Chưởng)
            </h2>
            <span className="text-xs text-[#C9A86A]">
              {selectedDominant === 'left' ? 'Tay thuận' : 'Tay phụ trợ'} · Hành{' '}
              {leftHand.fiveElements.dominantElement}
            </span>
          </div>
          <div className="mt-4 rounded-sm bg-[#070B0E] p-2">
            <img
              src={leftHand.imageDataUrl}
              alt="Bàn tay trái"
              className="mx-auto h-72 w-full object-contain"
            />
          </div>
          <p className="mt-4 text-sm text-[#B6AFA3] leading-relaxed">
            {leftHand.summaryObservation}
          </p>
        </div>

        <div className="rounded-sm border border-[#F4EFE6]/12 bg-[#10191E] p-5">
          <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE6]">
              Bàn Tay Phải (Hữu Chưởng)
            </h2>
            <span className="text-xs text-[#C9A86A]">
              {selectedDominant === 'right' ? 'Tay thuận' : 'Tay phụ trợ'} · Hành{' '}
              {rightHand.fiveElements.dominantElement}
            </span>
          </div>
          <div className="mt-4 rounded-sm bg-[#070B0E] p-2">
            <img
              src={rightHand.imageDataUrl}
              alt="Bàn tay phải"
              className="mx-auto h-72 w-full object-contain"
            />
          </div>
          <p className="mt-4 text-sm text-[#B6AFA3] leading-relaxed">
            {rightHand.summaryObservation}
          </p>
        </div>
      </div>

      {/* Structural & Line Differences */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#E5C88B]">
            Khác Biệt Hình Thái &amp; Đường Vân Quan Sát
          </h3>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">Hình dáng tổng thể</p>
              <p className="mt-1 text-[#F4EFE6]">{comparison.shapeDifferences}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">Tỷ lệ lòng bàn tay &amp; ngón</p>
              <p className="mt-1 text-[#F4EFE6]">{comparison.proportionDifferences}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#34D399]">Điểm tương đồng</p>
              <ul className="mt-1 space-y-1 text-[#B6AFA3]">
                {comparison.similarLines.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#F59E0B]">Điểm khác biệt</p>
              <ul className="mt-1 space-y-1 text-[#B6AFA3]">
                {comparison.differentLines.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-6 space-y-4">
          <h3 className="font-display text-2xl font-semibold text-[#E5C88B]">
            Luận Giải Đa Trường Phái (Đông &amp; Tây)
          </h3>
          <div className="space-y-4 text-sm leading-relaxed">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                Trường phái Nhân tướng học Phương Đông
              </p>
              <p className="mt-1 text-[#F4EFE6]/90">{comparison.easternSchoolNote}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                Trường phái Chirology Phương Tây
              </p>
              <p className="mt-1 text-[#F4EFE6]/90">{comparison.westernSchoolNote}</p>
            </div>
            <div className="border-t border-[#F4EFE6]/10 pt-3">
              <p className="text-xs uppercase tracking-[0.12em] text-[#E5C88B]">
                Tổng hợp riêng cho tay thuận ({selectedDominant === 'left' ? 'Tay trái' : selectedDominant === 'right' ? 'Tay phải' : 'Cả hai tay'})
              </p>
              <p className="mt-1 text-[#B6AFA3]">{comparison.synthesis}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

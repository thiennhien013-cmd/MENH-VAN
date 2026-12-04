import { Compass, Info } from 'lucide-react';
import { useState } from 'react';
import { WUXING_ELEMENTS_REF } from '../data/staticReference';
import type { ElementType, PalmAnalysisRecord } from '../types/palmistry';

interface WuxingExplorerProps {
  record: PalmAnalysisRecord | null;
  onGoUpload: () => void;
}

export function WuxingExplorer({ record, onGoUpload }: WuxingExplorerProps) {
  const hand = record?.rightHand || record?.leftHand;
  const userProfile = hand?.fiveElements;
  const [selected, setSelected] = useState<ElementType>(
    userProfile?.dominantElement || 'Kim'
  );

  const activeRef =
    WUXING_ELEMENTS_REF.find((w) => w.element === selected) || WUXING_ELEMENTS_REF[0];

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#F4EFE6]/10 pb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Ngũ Hành · Hình Thái Bàn Tay
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            Khám Phá Hình Thái Ngũ Hành
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#B6AFA3]">
            Đối chiếu tỷ lệ lòng bàn tay và ngón tay theo năm nhóm hình thái Kim, Mộc, Thủy, Hỏa, Thổ trong triết học phương Đông.
          </p>
        </div>
        {!userProfile && (
          <button
            type="button"
            onClick={onGoUpload}
            className="rounded-sm bg-[#C9A86A] px-4 py-2.5 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Phân tích bàn tay của bạn
          </button>
        )}
      </div>

      {/* User's Actual AI Morphology Profile if analyzed */}
      {userProfile && (
        <div className="rounded-sm border border-[#C9A86A]/35 bg-[#10191E] p-6 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#F4EFE6]/10 pb-4">
            <div>
              <span className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                Kết quả quan sát từ ảnh bàn tay của bạn
              </span>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#F4EFE6]">
                Thiên hướng nổi trội: Hành {userProfile.dominantElement} · Bổ trợ: Hành {userProfile.secondaryElement}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">
                Mức độ tương đồng hình thái (%)
              </p>
              {WUXING_ELEMENTS_REF.map((w) => {
                const score = userProfile.scores[w.element] ?? 0;
                return (
                  <div key={w.element} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F4EFE6]">
                        {w.han} · {w.label}
                      </span>
                      <span className="font-mono-tabular text-[#E5C88B]">{score}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#070B0E]">
                      <div
                        className="h-full transition-all duration-500"
                        style={{ width: `${score}%`, backgroundColor: w.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-7 space-y-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                  A. Đặc điểm hình thái quan sát
                </p>
                <p className="mt-1 text-[#F4EFE6] leading-relaxed">
                  {userProfile.palmShapeObservation} {userProfile.fingerProportionObservation}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                  B. Diễn giải văn hóa &amp; triết học Ngũ Hành
                </p>
                <p className="mt-1 text-[#B6AFA3] leading-relaxed">
                  {userProfile.culturalInterpretation}
                </p>
              </div>
              <div className="flex items-start gap-2 rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-3 text-xs text-[#B6AFA3]">
                <Info className="h-4 w-4 text-[#C9A86A] shrink-0 mt-0.5" />
                <span>{userProfile.philosophicalNote}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive 5 Elements Reference Explorer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 overflow-hidden rounded-sm border border-[#F4EFE6]/12 bg-[#0C1317]">
          <img
            src="/src/assets/images/wuxing_elements_scroll_1796352316472.jpg"
            alt="Minh họa Ngũ Hành Kim Mộc Thủy Hỏa Thổ"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover min-h-[260px]"
          />
        </div>

        <div className="lg:col-span-7 rounded-sm border border-[#F4EFE6]/12 bg-[#10191E] p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap gap-2">
              {WUXING_ELEMENTS_REF.map((w) => (
                <button
                  key={w.element}
                  type="button"
                  onClick={() => setSelected(w.element)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected === w.element
                      ? 'border-[#C9A86A] bg-[#152128] text-[#E5C88B]'
                      : 'border-[#F4EFE6]/10 bg-[#070B0E] text-[#B6AFA3] hover:text-[#F4EFE6]'
                  }`}
                >
                  {w.han} · {w.label}
                </button>
              ))}
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-3">
                <div className="flex items-center gap-2">
                  <Compass className="h-5 w-5" style={{ color: activeRef.color }} />
                  <h3 className="font-display text-3xl font-semibold text-[#F4EFE6]">
                    {activeRef.label}
                  </h3>
                </div>
                <span className="font-display text-4xl" style={{ color: activeRef.color }}>
                  {activeRef.han}
                </span>
              </div>

              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                  Dấu hiệu hình thái nhận diện
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#F4EFE6]">{activeRef.morphology}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                  Khí chất biểu tượng
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#B6AFA3]">{activeRef.traits}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#C9A86A]">
                  Triết lý Đông phương
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#B6AFA3]">{activeRef.philosophy}</p>
              </div>
            </div>
          </div>

          <p className="mt-6 border-t border-[#F4EFE6]/10 pt-4 text-xs text-[#B6AFA3]">
            Lưu ý học thuật: Phân loại Ngũ Hành bàn tay là lăng kính văn hóa – thẩm mỹ truyền thống, không phải phương pháp xác định bản mệnh hay trắc nghiệm tâm lý khoa học.
          </p>
        </div>
      </div>
    </div>
  );
}

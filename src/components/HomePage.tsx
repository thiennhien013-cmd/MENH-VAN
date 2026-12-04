import { ArrowRight, BookOpen, ChevronDown, Compass, Eye, Layers, MessageSquare, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { EIGHT_PALM_LINES_REF, NINE_MOUNTS_REF, WUXING_ELEMENTS_REF } from '../data/staticReference';
import type { FaqItem, LibraryArticle } from '../types/palmistry';
import type { AppSection } from './HeaderNav';

interface HomePageProps {
  onNavigate: (section: AppSection) => void;
  articles: LibraryArticle[];
  faqs: FaqItem[];
  onOpenArticle: (article: LibraryArticle) => void;
}

const ANALYSIS_PIPELINE = [
  {
    step: '01',
    title: 'Tiếp nhận & Kiểm tra chất lượng',
    desc: 'Hệ thống kiểm tra độ nét, ánh sáng, độ tương phản và xác nhận đúng ảnh lòng bàn tay mở trước khi phân tích.',
  },
  {
    step: '02',
    title: 'Nhận diện cấu trúc & Gò bàn tay',
    desc: 'Xác định tọa độ 9 vùng gò và tỷ lệ khung bàn tay theo chuẩn hình thái học Đông – Tây.',
  },
  {
    step: '03',
    title: 'Trích xuất Huyền Đồ 8 đường vân',
    desc: 'Chỉ vẽ tọa độ cho những đường chỉ tay thực sự quan sát được từ ảnh, đánh dấu rõ mức độ tin cậy.',
  },
  {
    step: '04',
    title: 'Biên soạn Thiên Thư 12 chương',
    desc: 'Tách bạch giữa quan sát thị giác trực tiếp và diễn giải triết học nhân tướng truyền thống.',
  },
  {
    step: '05',
    title: 'Đàm đạo chuyên sâu cùng Huyền Đàm AI',
    desc: 'Hỏi đáp trực tiếp trên chính dữ liệu bàn tay vừa trích xuất và lưu giữ qua từng giai đoạn.',
  },
];

const SPECIAL_SIGNS_REF = [
  {
    name: 'Đường Chữ Nhất (Đoạn Chưởng)',
    detail: 'Đường Trí Đạo và Tâm Đạo hợp thành một nét thẳng liên tục. Trong cổ thư tượng trưng cho sự tập trung cao độ và nhất quán hành động.',
  },
  {
    name: 'Tam Giác Trung Tâm',
    detail: 'Hình thành từ giao điểm của Sinh Đạo, Trí Đạo và đường phụ hướng lên. Thường được liên hệ với khả năng tích lũy tri thức và giữ nhịp sống cân bằng.',
  },
  {
    name: 'Chữ Thập Huyền Bí',
    detail: 'Dấu chữ thập nhỏ nằm tại Đồng Bằng Hỏa Tinh giữa Tâm Đạo và Trí Đạo, gắn với trực giác nhạy bén và xu hướng chiêm nghiệm nội tâm.',
  },
  {
    name: 'Vòng Mộc Tinh',
    detail: 'Đường cung nhỏ ôm dưới gốc ngón trỏ, biểu trưng cho khát vọng tự học và tố chất đồng cảm khi hướng dẫn người khác.',
  },
];

export function HomePage({ onNavigate, articles, faqs, onOpenArticle }: HomePageProps) {
  const [selectedLineId, setSelectedLineId] = useState(EIGHT_PALM_LINES_REF[0].id);
  const [selectedElement, setSelectedElement] = useState(WUXING_ELEMENTS_REF[0].element);
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id || null);

  const activeLine =
    EIGHT_PALM_LINES_REF.find((l) => l.id === selectedLineId) || EIGHT_PALM_LINES_REF[0];
  const activeElement =
    WUXING_ELEMENTS_REF.find((w) => w.element === selectedElement) || WUXING_ELEMENTS_REF[0];

  return (
    <div className="bg-[#070B0E] text-[#F4EFE6]">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#C9A86A]/15">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-8 px-4 sm:px-6 py-12 lg:grid-cols-12 lg:py-20">
          {/* Left Copy Column */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="mb-4 flex items-center gap-3 text-xs tracking-[0.2em] uppercase text-[#C9A86A]">
              <span>玄掌 · NHÂN TƯỚNG HỌC & THỊ GIÁC AI</span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-[0.04em] text-[#F4EFE6] leading-[1.05]">
              MỆNH VĂN
            </h1>

            <p className="mt-3 font-display text-2xl sm:text-3xl italic text-[#E5C88B]">
              Một Chưởng Khai Huyền Cơ
            </p>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#B6AFA3]">
              Khám phá những đường vân, hình thái và dấu ấn trên lòng bàn tay. Công nghệ AI kết hợp tri thức nhân tướng học Đông phương giúp bạn tìm hiểu những biểu tượng ẩn tàng trong chính bàn tay mình.
            </p>

            <p className="mt-4 max-w-xl text-sm italic text-[#B6AFA3]/85">
              “Mỗi đường vân là một dấu ấn, mỗi lòng bàn tay là một bản đồ. Khám phá những điều ẩn tàng qua trí tuệ nhân tạo và tinh hoa nhân tướng học phương Đông.”
            </p>

            {/* Primary CTA + Secondary Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-6 py-3 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Khai Mở Huyền Cơ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('wuxing')}
                className="inline-flex items-center gap-2 rounded-sm border border-[#C9A86A]/40 bg-[#0C1317] px-5 py-3 text-sm font-medium text-[#F4EFE6] hover:border-[#C9A86A] hover:text-[#E5C88B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="h-4 w-4 text-[#C9A86A]" />
                <span>Khám Phá Nhân Tướng</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="inline-flex items-center gap-2 rounded-sm border border-[#F4EFE6]/15 px-5 py-3 text-sm font-medium text-[#B6AFA3] hover:text-[#F4EFE6] hover:border-[#F4EFE6]/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-[#C9A86A]" />
                <span>Đàm Đạo Cùng AI</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#F4EFE6]/10 pt-6 text-xs text-[#B6AFA3]">
              <span>Trải nghiệm miễn phí không cần thẻ</span>
              <span aria-hidden="true">·</span>
              <span>Không tạo đường chỉ tay giả</span>
              <span aria-hidden="true">·</span>
              <span>Bảo mật dữ liệu sinh trắc</span>
            </div>
          </div>

          {/* Right Hero Visual Column */}
          <div className="relative lg:col-span-6 flex items-stretch">
            <div className="relative w-full overflow-hidden rounded-sm border border-[#C9A86A]/25 bg-[#0C1317] min-h-[320px] lg:min-h-[460px]">
              <img
                src="/src/assets/images/hero_mystic_palm_1796352315951.jpg"
                alt="Bản đồ bàn tay Mệnh Văn kết hợp thiên văn cổ phương Đông và phân tích AI"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B0E]/85 via-transparent to-[#070B0E]/20" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs tracking-[0.16em] uppercase text-[#E5C88B]">
                    Bản đồ huyền cơ cá nhân
                  </p>
                  <p className="mt-1 text-sm text-[#F4EFE6]/90">
                    Nhận diện thực tế 8 đường chỉ tay, 9 gò bàn tay &amp; hình thái Ngũ Hành
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. GIỚI THIỆU HUYỀN CHƯỞNG & QUY TRÌNH AI PHÂN TÍCH */}
      <section className="border-b border-[#F4EFE6]/8 bg-[#0A1014] py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
                Triết lý &amp; Phương pháp
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                Khi Cổ Học Gặp Thị Giác Máy Tính
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#B6AFA3]">
                Mệnh Văn không thay thế tư duy tự chủ bằng lời phán đoán mơ hồ. Nền tảng kết hợp Google Gemini Vision để quan sát cấu trúc bàn tay thực tế, đối chiếu cùng hệ thống Nhân tướng học phương Đông, Chirology phương Tây và triết học Ngũ Hành.
              </p>
              <div className="mt-6 flex items-center gap-2 text-xs text-[#E5C88B]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Tách bạch rõ Quan sát AI và Diễn giải truyền thống</span>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {ANALYSIS_PIPELINE.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-5 transition-colors hover:border-[#C9A86A]/35"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono-tabular text-xs text-[#C9A86A]">{item.step}</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold text-[#F4EFE6]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#B6AFA3]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. KHÁM PHÁ TÁM ĐƯỜNG CHỈ TAY */}
      <section className="border-b border-[#F4EFE6]/8 py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
                Bát Đại Chỉ Đạo
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                Khám Phá Tám Đường Chỉ Tay
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#E5C88B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Mở Bản Đồ Huyền Đồ</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Selector list */}
            <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
              {EIGHT_PALM_LINES_REF.map((line) => {
                const active = line.id === activeLine.id;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => setSelectedLineId(line.id)}
                    className={`rounded-sm border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C9A86A] bg-[#152128]'
                        : 'border-[#F4EFE6]/10 bg-[#0C1317] hover:border-[#C9A86A]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: line.color }}
                      />
                      <span className="font-display text-sm text-[#B6AFA3]">{line.hanNom}</span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-[#F4EFE6]">{line.name}</p>
                  </button>
                );
              })}
            </div>

            {/* Detail Viewer */}
            <div className="lg:col-span-7 rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[#F4EFE6]/10 pb-4">
                  <div>
                    <span className="text-xs tracking-[0.14em] uppercase text-[#C9A86A]">
                      {activeLine.hanNom} · Giải phẫu chỉ tay
                    </span>
                    <h3 className="mt-1 font-display text-3xl font-semibold text-[#F4EFE6]">
                      {activeLine.name}
                    </h3>
                  </div>
                  <span
                    className="h-4 w-10 rounded-sm"
                    style={{ backgroundColor: activeLine.color }}
                  />
                </div>

                <div className="mt-6 space-y-5">
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#B6AFA3]">
                      Vị trí quan sát trên lòng bàn tay
                    </p>
                    <p className="mt-1.5 text-base leading-relaxed text-[#F4EFE6]">
                      {activeLine.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#B6AFA3]">
                      Ý nghĩa trong nhân tướng học truyền thống
                    </p>
                    <p className="mt-1.5 text-base leading-relaxed text-[#B6AFA3]">
                      {activeLine.meaning}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#F4EFE6]/10 pt-5">
                <span className="text-xs text-[#B6AFA3]">
                  Tải ảnh lòng bàn tay để AI định vị đường vân thật của riêng bạn
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="rounded-sm bg-[#C9A86A] px-4 py-2 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Định vị đường này
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CHÍN GÒ BÀN TAY */}
      <section className="border-b border-[#F4EFE6]/8 bg-[#0A1014] py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
              Cửu Cung Khí Sắc
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
              Chín Gò Bàn Tay
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B6AFA3]">
              Bên cạnh các đường chỉ tay, chín vùng gò nổi và vùng trũng trung tâm phản ánh cấu trúc mô cơ, sắc diện và trường năng lượng biểu tượng theo thiên văn cổ phương Đông – Tây.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {NINE_MOUNTS_REF.map((mount, idx) => (
              <div
                key={mount.id}
                className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-5"
              >
                <div className="flex items-center justify-between text-xs text-[#C9A86A]">
                  <span className="font-mono-tabular">0{idx + 1}</span>
                  <span>{mount.planet}</span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-semibold text-[#F4EFE6]">
                  {mount.name}
                </h3>
                <p className="mt-1 text-xs text-[#B6AFA3]">{mount.position}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#F4EFE6]/85">{mount.meaning}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. NGŨ HÀNH BÀN TAY */}
      <section className="border-b border-[#F4EFE6]/8 py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 overflow-hidden rounded-sm border border-[#C9A86A]/25 bg-[#0C1317]">
              <img
                src="/src/assets/images/wuxing_elements_scroll_1796352316472.jpg"
                alt="Minh họa Ngũ Hành Kim Mộc Thủy Hỏa Thổ phương Đông"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover min-h-[280px]"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
                  Triết học Ngũ Hành
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                  Hình Thái Bàn Tay Theo Ngũ Hành
                </h2>

                {/* Interactive Five Elements Switcher */}
                <div className="mt-6 flex flex-wrap gap-2">
                  {WUXING_ELEMENTS_REF.map((w) => {
                    const active = w.element === activeElement.element;
                    return (
                      <button
                        key={w.element}
                        type="button"
                        onClick={() => setSelectedElement(w.element)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#C9A86A] bg-[#152128] text-[#E5C88B]'
                            : 'border-[#F4EFE6]/12 bg-[#0C1317] text-[#B6AFA3] hover:text-[#F4EFE6]'
                        }`}
                      >
                        {w.han} · {w.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-6 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">
                      {activeElement.label}
                    </h3>
                    <span className="font-display text-3xl" style={{ color: activeElement.color }}>
                      {activeElement.han}
                    </span>
                  </div>
                  <p className="text-sm text-[#F4EFE6]/90">
                    <span className="text-[#C9A86A] font-medium">Đặc điểm hình thái: </span>
                    {activeElement.morphology}
                  </p>
                  <p className="text-sm text-[#B6AFA3]">
                    <span className="text-[#F4EFE6] font-medium">Diễn giải văn hóa: </span>
                    {activeElement.traits} {activeElement.philosophy}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4">
                <span className="text-xs text-[#B6AFA3]">
                  Không mang tính khẳng định bản mệnh khoa học
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('wuxing')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#E5C88B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Khám phá Ngũ Hành</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BẢN ĐỒ HUYỀN CHƯỞNG & NHỮNG DẤU HIỆU ĐẶC BIỆT */}
      <section className="border-b border-[#F4EFE6]/8 bg-[#0A1014] py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#C9A86A]">
                  <Layers className="h-4 w-4" />
                  <span>Huyền Đồ Tương Tác</span>
                </div>
                <h3 className="mt-3 font-display text-3xl font-semibold text-[#F4EFE6]">
                  Bản Đồ Chỉ Tay Thực Tế Trên Ảnh Gốc
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#B6AFA3]">
                  Sau khi AI nhận diện, từng đường chỉ tay hiện hữu được vẽ trực tiếp lên ảnh gốc với màu sắc riêng biệt. Bạn có thể bật tắt từng lớp, chạm vào từng đường để xem đặc điểm quan sát hoặc tự điều chỉnh điểm neo nếu ảnh chưa đủ rõ.
                </p>
              </div>
              <div className="mt-6 overflow-hidden rounded-sm border border-[#F4EFE6]/10">
                <img
                  src="/src/assets/images/palm_scan_guide_1796352317026.jpg"
                  alt="Ảnh mẫu hướng dẫn chụp lòng bàn tay cho bản đồ Huyền Đồ"
                  referrerPolicy="no-referrer"
                  className="h-48 w-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-sm border border-[#C9A86A]/45 px-4 py-2.5 text-sm font-medium text-[#E5C88B] hover:bg-[#C9A86A]/10 transition-colors cursor-pointer"
              >
                <Eye className="h-4 w-4" />
                <span>Xem không gian Huyền Đồ</span>
              </button>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
                  Ấn Ký Hiếm Gặp
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                  Những Dấu Hiệu Đặc Biệt Trên Bàn Tay
                </h2>
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SPECIAL_SIGNS_REF.map((sign) => (
                    <div
                      key={sign.name}
                      className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-5"
                    >
                      <h3 className="font-display text-xl font-semibold text-[#E5C88B]">
                        {sign.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#B6AFA3]">{sign.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-sm border border-[#C9A86A]/20 bg-[#10191E] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="font-display text-xl font-semibold text-[#F4EFE6]">
                    Huyền Đàm — Trợ Lý AI Luận Giải
                  </p>
                  <p className="mt-1 text-xs text-[#B6AFA3]">
                    Đặt câu hỏi trực tiếp về từng đường chỉ tay, đối chiếu hai tay và giải thích thuật ngữ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-4 py-2.5 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Mở Huyền Đàm AI</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. THƯ VIỆN KIẾN THỨC TÀNG THƯ & THIÊN THƯ */}
      <section className="border-b border-[#F4EFE6]/8 py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
                Tàng Thư Các
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                Thư Viện Kiến Thức Nhân Tướng
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#E5C88B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              <span>Xem toàn bộ Tàng Thư</span>
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {articles.slice(0, 4).map((art) => (
              <article
                key={art.id}
                onClick={() => onOpenArticle(art)}
                className="group cursor-pointer rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] overflow-hidden transition-colors hover:border-[#C9A86A]/45 flex flex-col justify-between"
              >
                <div>
                  <div className="h-40 overflow-hidden bg-[#0C1317]">
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-[#B6AFA3]">
                      <span className="text-[#C9A86A]">{art.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{art.readTime}</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold text-[#F4EFE6] group-hover:text-[#E5C88B] transition-colors">
                      {art.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#B6AFA3] line-clamp-3">
                      {art.excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-4 text-xs font-medium text-[#C9A86A]">
                  Đọc chi tiết →
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CÂU HỎI THƯỜNG GẶP */}
      <section className="border-b border-[#F4EFE6]/8 bg-[#0A1014] py-16">
        <div className="mx-auto max-w-[900px] px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
              Giải Đáp Minh Bạch
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
              Câu Hỏi Thường Gặp
            </h2>
          </div>

          <div className="mt-8 divide-y divide-[#F4EFE6]/10 border-y border-[#F4EFE6]/10">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div>
                      <span className="text-xs text-[#C9A86A]">{faq.category}</span>
                      <p className="mt-0.5 text-base font-medium text-[#F4EFE6]">{faq.question}</p>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 text-[#B6AFA3] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#C9A86A]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-[#B6AFA3]">{faq.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="bg-[#070B0E] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <p className="font-display text-lg font-semibold tracking-[0.08em] text-[#F4EFE6]">
              MỆNH VĂN – 玄掌
            </p>
            <p className="mt-1 text-xs text-[#B6AFA3]">
              Nền tảng tự khám phá bản thân qua thị giác AI và nhân tướng học phương Đông. Không thay thế tư vấn y tế hay pháp lý.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#B6AFA3]">
            <button type="button" onClick={() => onNavigate('upload')} className="hover:text-[#F4EFE6] cursor-pointer">
              Khai Chưởng
            </button>
            <button type="button" onClick={() => onNavigate('library')} className="hover:text-[#F4EFE6] cursor-pointer">
              Tàng Thư
            </button>
            <button type="button" onClick={() => onNavigate('profile')} className="hover:text-[#F4EFE6] cursor-pointer">
              Quyền Riêng Tư
            </button>
            <button type="button" onClick={() => onNavigate('admin')} className="hover:text-[#F4EFE6] cursor-pointer">
              Quản Trị
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type AppSection =
  | 'home'
  | 'upload'
  | 'map'
  | 'report'
  | 'compare'
  | 'wuxing'
  | 'timeline'
  | 'chat'
  | 'library'
  | 'profile'
  | 'admin';

interface HeaderNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  hasAnalysis: boolean;
}

const TOP_NAV_LINKS: Array<{ id: AppSection; label: string }> = [
  { id: 'home', label: 'Trang Chủ' },
  { id: 'map', label: 'Huyền Đồ' },
  { id: 'report', label: 'Luận Giải' },
  { id: 'compare', label: 'Đối Chiếu' },
  { id: 'library', label: 'Tàng Thư' },
];

const WORKSPACE_TABS: Array<{ id: AppSection; label: string }> = [
  { id: 'upload', label: 'Khai Chưởng' },
  { id: 'map', label: 'Huyền Đồ' },
  { id: 'report', label: 'Thiên Thư' },
  { id: 'compare', label: 'Đối Chiếu' },
  { id: 'wuxing', label: 'Ngũ Hành' },
  { id: 'timeline', label: 'Huyền Ảnh' },
  { id: 'chat', label: 'Huyền Đàm' },
  { id: 'library', label: 'Tàng Thư' },
  { id: 'profile', label: 'Hồ Sơ' },
  { id: 'admin', label: 'Quản Trị' },
];

export function HeaderNav({ activeSection, onNavigate, hasAnalysis }: HeaderNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="no-print">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#C9A86A]/15 bg-[#070B0E]/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="font-display text-xl sm:text-2xl font-semibold tracking-[0.08em] text-[#F4EFE6] hover:text-[#E5C88B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            MỆNH VĂN
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Điều hướng chính">
            {TOP_NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#E5C88B]'
                      : 'text-[#B6AFA3] hover:text-[#F4EFE6]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[2px] h-[1.5px] bg-[#C9A86A]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA (+ mobile menu button on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('upload')}
              className="rounded-sm bg-[#C9A86A] px-4 py-2 text-xs sm:text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Khai Chưởng
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Mở trình đơn điều hướng"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#C9A86A]/25 text-[#F4EFE6] hover:bg-[#10191E]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 z-30 border-b border-[#C9A86A]/20 bg-[#0C1317] px-4 py-4 shadow-2xl">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelect('home')}
              className={`px-3 py-2.5 text-left text-sm rounded-sm border transition-colors ${
                activeSection === 'home'
                  ? 'border-[#C9A86A] bg-[#C9A86A]/10 text-[#E5C88B]'
                  : 'border-[#F4EFE6]/10 text-[#F4EFE6]/85'
              }`}
            >
              Trang Chủ
            </button>
            {WORKSPACE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelect(tab.id)}
                className={`px-3 py-2.5 text-left text-sm rounded-sm border transition-colors ${
                  activeSection === tab.id
                    ? 'border-[#C9A86A] bg-[#C9A86A]/10 text-[#E5C88B]'
                    : 'border-[#F4EFE6]/10 text-[#F4EFE6]/85'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Workspace Sub-Navigation Ribbon (Desktop/Tablet) */}
      <div className="border-b border-[#F4EFE6]/8 bg-[#0A1014]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6 py-2">
          <div className="flex items-center gap-1 sm:gap-2">
            {WORKSPACE_TABS.map((tab) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelect(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#152128] text-[#E5C88B] border border-[#C9A86A]/35'
                      : 'text-[#B6AFA3] hover:text-[#F4EFE6] hover:bg-[#10191E]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="hidden lg:block text-xs text-[#B6AFA3] whitespace-nowrap shrink-0">
            {hasAnalysis ? 'Đã có hồ sơ phân tích trong phiên' : 'Chưa tải ảnh lòng bàn tay'}
          </div>
        </div>
      </div>
    </div>
  );
}

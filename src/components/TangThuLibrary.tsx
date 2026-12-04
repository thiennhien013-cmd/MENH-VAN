import { ArrowLeft, BookOpen, MessageSquare, Search, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { LibraryArticle } from '../types/palmistry';

interface TangThuLibraryProps {
  articles: LibraryArticle[];
  selectedArticle: LibraryArticle | null;
  onSelectArticle: (article: LibraryArticle | null) => void;
  onAskAiArticle: (articleTitle: string) => void;
}

export function TangThuLibrary({
  articles,
  selectedArticle,
  onSelectArticle,
  onAskAiArticle,
}: TangThuLibraryProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const categories = ['Tất cả', ...Array.from(new Set(articles.map((a) => a.category)))];

  const filtered = articles.filter((a) => {
    const matchCat = category === 'Tất cả' || a.category === category;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.excerpt.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (selectedArticle) {
    const related = articles.filter((a) => selectedArticle.relatedIds?.includes(a.id));
    return (
      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10 space-y-8">
        <button
          type="button"
          onClick={() => onSelectArticle(null)}
          className="inline-flex items-center gap-2 text-xs text-[#C9A86A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại Tàng Thư</span>
        </button>

        <article className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] overflow-hidden">
          <div className="h-64 w-full bg-[#070B0E]">
            <img
              src={selectedArticle.imageUrl}
              alt={selectedArticle.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4EFE6]/10 pb-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#C9A86A]">
                  <span>{selectedArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedArticle.readTime}</span>
                </div>
                <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
                  {selectedArticle.title}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    setCopiedMsg(true);
                    setTimeout(() => setCopiedMsg(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#F4EFE6]/15 px-3 py-2 text-xs text-[#F4EFE6] hover:border-[#C9A86A] cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{copiedMsg ? 'Đã chép link' : 'Chia sẻ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAskAiArticle(selectedArticle.title)}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-[#C9A86A] px-3.5 py-2 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Hỏi AI về bài này</span>
                </button>
              </div>
            </div>

            {selectedArticle.tableOfContents.length > 0 && (
              <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-4">
                <p className="text-xs uppercase tracking-[0.14em] text-[#C9A86A] mb-2">Mục lục bài viết</p>
                <ul className="space-y-1 text-xs text-[#B6AFA3]">
                  {selectedArticle.tableOfContents.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-6 max-w-prose">
              {selectedArticle.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2">
                  <h2 className="font-display text-2xl font-semibold text-[#E5C88B]">
                    {sec.heading}
                  </h2>
                  <p className="text-base leading-relaxed text-[#F4EFE6]/90">{sec.body}</p>
                </section>
              ))}
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <div className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">Bài viết liên quan</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectArticle(rel)}
                  className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-4 text-left hover:border-[#C9A86A]/45 cursor-pointer"
                >
                  <span className="text-xs text-[#C9A86A]">{rel.category}</span>
                  <p className="mt-1 font-display text-xl font-semibold text-[#F4EFE6]">
                    {rel.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#F4EFE6]/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Tàng Thư Các · Kho Tri Thức
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            Thư Viện Kiến Thức Nhân Tướng Học
          </h1>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B6AFA3]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm bài viết, thuật ngữ..."
            className="w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] pl-9 pr-3 py-2 text-sm text-[#F4EFE6] placeholder:text-[#B6AFA3]/50 focus:border-[#C9A86A] focus:outline-none"
          />
        </div>
      </div>

      {/* Filter Categories */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              category === cat
                ? 'border-[#C9A86A] bg-[#152128] text-[#E5C88B]'
                : 'border-[#F4EFE6]/10 bg-[#0C1317] text-[#B6AFA3] hover:text-[#F4EFE6]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-10 text-center text-sm text-[#B6AFA3]">
          <BookOpen className="mx-auto h-8 w-8 text-[#C9A86A] mb-2" />
          Không tìm thấy bài viết phù hợp với từ khóa “{query}”.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((art) => (
            <article
              key={art.id}
              onClick={() => onSelectArticle(art)}
              className="group cursor-pointer rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] overflow-hidden hover:border-[#C9A86A]/45 flex flex-col justify-between"
            >
              <div>
                <div className="h-44 overflow-hidden bg-[#070B0E]">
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
                  <h2 className="mt-2 font-display text-2xl font-semibold text-[#F4EFE6] group-hover:text-[#E5C88B] transition-colors">
                    {art.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#B6AFA3]">{art.excerpt}</p>
                </div>
              </div>
              <div className="px-5 pb-4 text-xs font-medium text-[#C9A86A]">
                Mở đọc bài viết →
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

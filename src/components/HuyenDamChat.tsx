import { Check, Copy, ImagePlus, Loader2, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { ChatMessage, PalmAnalysisRecord, QuotaInfo } from '../types/palmistry';

interface HuyenDamChatProps {
  messages: ChatMessage[];
  onMessagesChange: (next: ChatMessage[]) => void;
  analysisContext: PalmAnalysisRecord | null;
  quota: QuotaInfo;
  onQuotaUpdate: (q: QuotaInfo) => void;
  prefillPrompt?: string | null;
  onConsumePrefill?: () => void;
  isFloating?: boolean;
  onCloseFloating?: () => void;
}

const SUGGESTED_QUESTIONS = [
  'Đường sinh đạo của tôi có ý nghĩa gì dựa trên dữ liệu đã quét?',
  'Tại sao tay trái và tay phải của tôi lại khác nhau?',
  'Hãy phân tích sâu hơn đường tâm đạo và các nhánh phụ quan sát được.',
  'Hình thái Ngũ Hành bàn tay tôi gợi mở điều gì về nhịp sống?',
];

export function HuyenDamChat({
  messages,
  onMessagesChange,
  analysisContext,
  quota,
  onQuotaUpdate,
  prefillPrompt,
  onConsumePrefill,
  isFloating = false,
  onCloseFloating,
}: HuyenDamChatProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onConsumePrefill?.();
    }
  }, [prefillPrompt, onConsumePrefill]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;
    setError(null);

    const optimisticUser: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
      attachedImage: attachedImage || undefined,
    };

    const nextList = [...messages, optimisticUser];
    onMessagesChange(nextList);
    if (!customText) setInput('');
    const imgToSend = attachedImage || undefined;
    setAttachedImage(null);
    setSending(true);

    try {
      const res = await api.chat({
        message: text,
        history: messages,
        analysisContext,
        attachedImageDataUrl: imgToSend,
      });
      onMessagesChange([...messages, res.userMsg, res.assistantMsg]);
      onQuotaUpdate(res.quota);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể kết nối Huyền Đàm AI.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    onMessagesChange([]);
    await api.clearChat().catch(() => undefined);
  };

  const handleAttachFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachedImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard?.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const remaining = Math.max(0, quota.dailyAiLimit - quota.aiMessagesUsedToday);

  return (
    <div
      className={
        isFloating
          ? 'flex h-[520px] w-[360px] sm:w-[400px] flex-col rounded-sm border border-[#C9A86A]/45 bg-[#0C1317] shadow-2xl'
          : 'mx-auto max-w-[1000px] px-4 sm:px-6 py-8'
      }
    >
      <div
        className={
          isFloating
            ? 'flex items-center justify-between border-b border-[#F4EFE6]/10 px-4 py-3'
            : 'flex flex-col gap-3 border-b border-[#F4EFE6]/10 pb-5 sm:flex-row sm:items-end sm:justify-between'
        }
      >
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#C9A86A]">
            Huyền Đàm · AI Luận Giải
          </p>
          <h2 className={isFloating ? 'font-display text-xl font-semibold text-[#F4EFE6]' : 'mt-1 font-display text-3xl font-semibold text-[#F4EFE6]'}>
            Đàm Đạo Nhân Tướng Học
          </h2>
          {!isFloating && (
            <p className="mt-1 text-xs text-[#B6AFA3]">
              {analysisContext
                ? `Đang kết nối dữ liệu: ${analysisContext.title}`
                : 'Chưa có hồ sơ bàn tay trong phiên — AI vẫn sẵn sàng giải thích kiến thức tổng quát.'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono-tabular text-[#B6AFA3]">
            Còn <strong className="text-[#E5C88B]">{remaining}/{quota.dailyAiLimit}</strong> câu hôm nay
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Xóa hội thoại"
              className="text-[#B6AFA3] hover:text-[#FB7185] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {isFloating && onCloseFloating && (
            <button
              type="button"
              onClick={onCloseFloating}
              aria-label="Đóng cửa sổ chat"
              className="text-[#B6AFA3] hover:text-[#F4EFE6] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div
        className={`flex-1 overflow-y-auto space-y-4 ${
          isFloating
            ? 'p-4'
            : 'mt-6 h-[480px] rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-5'
        }`}
      >
        {messages.length === 0 ? (
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-2 text-xs text-[#C9A86A]">
              <MessageSquare className="h-4 w-4" />
              <span>Gợi ý câu hỏi theo dữ liệu bàn tay thực tế:</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="rounded-sm border border-[#F4EFE6]/12 bg-[#10191E] px-3.5 py-2.5 text-left text-xs text-[#F4EFE6] hover:border-[#C9A86A]/60 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-sm px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#1B5E54]/45 border border-[#2DD4BF]/30 text-[#F4EFE6]'
                    : 'bg-[#10191E] border border-[#C9A86A]/25 text-[#F4EFE6]'
                }`}
              >
                {m.attachedImage && (
                  <img
                    src={m.attachedImage}
                    alt="Ảnh đính kèm trong hội thoại"
                    className="mb-2 max-h-36 rounded-sm object-contain"
                  />
                )}
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
              {m.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => handleCopy(m.id, m.content)}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#B6AFA3] hover:text-[#E5C88B] cursor-pointer"
                >
                  {copiedId === m.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedId === m.id ? 'Đã sao chép' : 'Sao chép'}</span>
                </button>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-[#C9A86A]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Huyền Đàm đang tra cứu hồ sơ &amp; biên soạn luận giải...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && <p className="mt-2 px-4 text-xs text-[#FB7185]">{error}</p>}

      {attachedImage && (
        <div className="mt-2 mx-4 flex items-center justify-between rounded-sm border border-[#C9A86A]/30 bg-[#10191E] px-3 py-1.5 text-xs">
          <span className="text-[#E5C88B]">Đã đính kèm ảnh bàn tay mới</span>
          <button type="button" onClick={() => setAttachedImage(null)} className="text-[#B6AFA3] hover:text-[#F4EFE6]">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className={isFloating ? 'border-t border-[#F4EFE6]/10 p-3 flex items-center gap-2' : 'mt-4 flex items-center gap-2'}
      >
        <label
          title="Tải ảnh bàn tay trong khung chat"
          className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#F4EFE6]/15 bg-[#10191E] text-[#B6AFA3] hover:text-[#E5C88B] hover:border-[#C9A86A] shrink-0 cursor-pointer"
        >
          <ImagePlus className="h-4 w-4" />
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleAttachFile(e.target.files?.[0])}
          />
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Đặt câu hỏi về đường chỉ tay, gò, Ngũ Hành..."
          className="h-10 flex-1 rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 text-sm text-[#F4EFE6] placeholder:text-[#B6AFA3]/50 focus:border-[#C9A86A] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Gửi câu hỏi"
          className="inline-flex h-10 items-center gap-1.5 rounded-sm bg-[#C9A86A] px-4 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] disabled:opacity-50 shrink-0 cursor-pointer"
        >
          <Send className="h-4 w-4" />
          {!isFloating && <span>Gửi</span>}
        </button>
      </form>
    </div>
  );
}

import { MessageSquare } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { HandComparisonView } from './components/HandComparisonView';
import { HeaderNav, type AppSection } from './components/HeaderNav';
import { HomePage } from './components/HomePage';
import { HuyenDamChat } from './components/HuyenDamChat';
import { InteractivePalmMap } from './components/InteractivePalmMap';
import { PalmUploadStudio } from './components/PalmUploadStudio';
import { ProfileAccountView } from './components/ProfileAccountView';
import { TangThuLibrary } from './components/TangThuLibrary';
import { ThienThuBook } from './components/ThienThuBook';
import { TimelineCompareView } from './components/TimelineCompareView';
import { WuxingExplorer } from './components/WuxingExplorer';
import { api, setAuthToken } from './lib/api';
import type {
  ChatMessage,
  FaqItem,
  LibraryArticle,
  PalmAnalysisRecord,
  QuotaInfo,
  SingleHandAnalysis,
  TimelineSnapshot,
  UserProfile,
} from './types/palmistry';

const DEFAULT_QUOTA: QuotaInfo = {
  dailyAiLimit: 15,
  dailyAnalysisLimit: 5,
  aiMessagesUsedToday: 0,
  analysesUsedToday: 0,
};

export default function App() {
  const [section, setSection] = useState<AppSection>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [quota, setQuota] = useState<QuotaInfo>(DEFAULT_QUOTA);

  const [currentRecord, setCurrentRecord] = useState<PalmAnalysisRecord | null>(null);
  const [savedAnalyses, setSavedAnalyses] = useState<PalmAnalysisRecord[]>([]);
  const [snapshots, setSnapshots] = useState<TimelineSnapshot[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [articles, setArticles] = useState<LibraryArticle[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<LibraryArticle | null>(null);

  const [floatingChatOpen, setFloatingChatOpen] = useState(false);
  const [chatPrefill, setChatPrefill] = useState<string | null>(null);

  // Shared report route (?shared=token)
  const [sharedReportBanner, setSharedReportBanner] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    try {
      const data = await api.getLibrary();
      setArticles(data.library);
      setFaqs(data.faqs);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    loadLibrary();
    api
      .getHealth()
      .then((res) => setQuota(res.quota))
      .catch(() => undefined);

    const params = new URLSearchParams(window.location.search);
    const sharedToken = params.get('shared');
    if (sharedToken) {
      api
        .getSharedReport(sharedToken)
        .then(({ report }) => {
          setCurrentRecord({
            id: `shared-${report.token}`,
            createdAt: report.createdAt,
            title: report.title,
            dominantHand: report.dominantHand,
            chapters: report.chapters,
            comparison: report.comparison,
            retentionPolicy: 'session_only',
          });
          setSharedReportBanner(`Đang xem Thiên Thư được chia sẻ riêng tư: ${report.title}`);
          setSection('report');
        })
        .catch(() => undefined);
    }
  }, [loadLibrary]);

  const loadUserHistory = async () => {
    try {
      const h = await api.getHistory();
      setSavedAnalyses(h.analyses);
      setSnapshots(h.snapshots);
      setChatMessages(h.chats);
      if (h.analyses[0] && !currentRecord) {
        setCurrentRecord(h.analyses[0]);
      }
    } catch {
      // ignore
    }
  };

  const handleAuthSuccess = async (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    const me = await api.me().catch(() => null);
    if (me) setQuota(me.quota);
    await loadUserHistory();
  };

  const handleLogout = async () => {
    await api.logout().catch(() => undefined);
    setAuthToken(null);
    setUser(null);
    setSavedAnalyses([]);
    setSnapshots([]);
    setChatMessages([]);
  };

  const handleAnalysisComplete = async (record: PalmAnalysisRecord, nextQuota: QuotaInfo) => {
    setCurrentRecord(record);
    setQuota(nextQuota);
    if (user && record.retentionPolicy !== 'session_only') {
      setSavedAnalyses((prev) => [record, ...prev]);
    }
    setSection('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateHandData = async (side: 'left' | 'right', updatedHand: SingleHandAnalysis) => {
    if (!currentRecord) return;
    const nextRecord: PalmAnalysisRecord = {
      ...currentRecord,
      leftHand: side === 'left' ? updatedHand : currentRecord.leftHand,
      rightHand: side === 'right' ? updatedHand : currentRecord.rightHand,
    };
    setCurrentRecord(nextRecord);
    if (user && !currentRecord.id.startsWith('shared-')) {
      await api
        .updateAnalysis(currentRecord.id, {
          leftHand: nextRecord.leftHand,
          rightHand: nextRecord.rightHand,
        })
        .catch(() => undefined);
    }
  };

  const handleAskAiPrompt = (promptText: string) => {
    setChatPrefill(promptText);
    setSection('chat');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteAnalysis = async (id: string) => {
    await api.deleteAnalysis(id);
    setSavedAnalyses((prev) => prev.filter((a) => a.id !== id));
    if (currentRecord?.id === id) setCurrentRecord(null);
  };

  const handleWipeAllData = async () => {
    await api.wipeUserData();
    setSavedAnalyses([]);
    setSnapshots([]);
    setChatMessages([]);
    setCurrentRecord(null);
  };

  const navigate = (next: AppSection) => {
    setSection(next);
    if (next !== 'library') setSelectedArticle(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#070B0E] text-[#F4EFE6] flex flex-col">
      <HeaderNav
        activeSection={section}
        onNavigate={navigate}
        hasAnalysis={Boolean(currentRecord)}
      />

      {sharedReportBanner && (
        <div className="no-print border-b border-[#C9A86A]/30 bg-[#10191E] px-4 py-2 text-center text-xs text-[#E5C88B]">
          {sharedReportBanner}
        </div>
      )}

      <main className="flex-1">
        {section === 'home' && (
          <HomePage
            onNavigate={navigate}
            articles={articles}
            faqs={faqs}
            onOpenArticle={(art) => {
              setSelectedArticle(art);
              navigate('library');
            }}
          />
        )}

        {section === 'upload' && (
          <PalmUploadStudio
            quota={quota}
            isLoggedIn={Boolean(user)}
            onAnalysisComplete={handleAnalysisComplete}
          />
        )}

        {section === 'map' && (
          <InteractivePalmMap
            record={currentRecord}
            onGoUpload={() => navigate('upload')}
            onAskAiAboutLine={(lineName, sideLabel) =>
              handleAskAiPrompt(
                `Hãy phân tích chuyên sâu ${lineName} trên ${sideLabel} của tôi dựa trên các đặc điểm thực tế vừa quan sát được.`
              )
            }
            onUpdateHandData={handleUpdateHandData}
          />
        )}

        {section === 'report' && (
          <ThienThuBook
            record={currentRecord}
            onGoUpload={() => navigate('upload')}
            onAskAiChapter={(chapterTitle) =>
              handleAskAiPrompt(
                `Hãy giải thích sâu hơn nội dung trong "${chapterTitle}" của Thiên Thư vừa lập cho tôi.`
              )
            }
          />
        )}

        {section === 'compare' && (
          <HandComparisonView record={currentRecord} onGoUpload={() => navigate('upload')} />
        )}

        {section === 'wuxing' && (
          <WuxingExplorer record={currentRecord} onGoUpload={() => navigate('upload')} />
        )}

        {section === 'timeline' && (
          <TimelineCompareView
            snapshots={snapshots}
            isLoggedIn={Boolean(user)}
            currentRecord={currentRecord}
            onSnapshotsChange={setSnapshots}
          />
        )}

        {section === 'chat' && (
          <HuyenDamChat
            messages={chatMessages}
            onMessagesChange={setChatMessages}
            analysisContext={currentRecord}
            quota={quota}
            onQuotaUpdate={setQuota}
            prefillPrompt={chatPrefill}
            onConsumePrefill={() => setChatPrefill(null)}
          />
        )}

        {section === 'library' && (
          <TangThuLibrary
            articles={articles}
            selectedArticle={selectedArticle}
            onSelectArticle={setSelectedArticle}
            onAskAiArticle={(title) =>
              handleAskAiPrompt(`Hãy giải đáp thêm kiến thức liên quan đến bài viết "${title}".`)
            }
          />
        )}

        {section === 'profile' && (
          <ProfileAccountView
            user={user}
            quota={quota}
            analyses={savedAnalyses}
            snapshots={snapshots}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onSelectAnalysis={(rec) => {
              setCurrentRecord(rec);
              navigate('map');
            }}
            onDeleteAnalysis={handleDeleteAnalysis}
            onWipeAllData={handleWipeAllData}
          />
        )}

        {section === 'admin' && <AdminDashboard onKnowledgeUpdated={loadLibrary} />}
      </main>

      {/* Floating Corner Huyền Đàm Chat Launcher (hidden on full-screen chat or print) */}
      {section !== 'chat' && (
        <div className="no-print fixed bottom-5 right-5 z-50">
          {floatingChatOpen ? (
            <HuyenDamChat
              isFloating
              messages={chatMessages}
              onMessagesChange={setChatMessages}
              analysisContext={currentRecord}
              quota={quota}
              onQuotaUpdate={setQuota}
              prefillPrompt={chatPrefill}
              onConsumePrefill={() => setChatPrefill(null)}
              onCloseFloating={() => setFloatingChatOpen(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setFloatingChatOpen(true)}
              className="inline-flex items-center gap-2 rounded-sm border border-[#C9A86A]/50 bg-[#0C1317] px-4 py-2.5 text-xs font-semibold text-[#E5C88B] shadow-xl hover:bg-[#152128] transition-colors cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 text-[#C9A86A]" />
              <span>Huyền Đàm AI</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

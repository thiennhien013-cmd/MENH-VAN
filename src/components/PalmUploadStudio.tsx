import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Crop,
  Loader2,
  RotateCw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PHOTO_GUIDE_STEPS } from '../data/staticReference';
import { api } from '../lib/api';
import type {
  DominantHand,
  PalmAnalysisRecord,
  QualityCheckResult,
  QuotaInfo,
} from '../types/palmistry';

interface PalmUploadStudioProps {
  quota: QuotaInfo;
  isLoggedIn: boolean;
  onAnalysisComplete: (record: PalmAnalysisRecord, newQuota: QuotaInfo) => void;
}

interface HandSlotState {
  imageDataUrl: string | null;
  quality: QualityCheckResult | null;
  checking: boolean;
  error: string | null;
  croppedSquare: boolean;
}

const INITIAL_SLOT: HandSlotState = {
  imageDataUrl: null,
  quality: null,
  checking: false,
  error: null,
  croppedSquare: false,
};

function transformImageOnCanvas(
  dataUrl: string,
  options: { rotateDeg?: number; cropCenterSquare?: boolean }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Không thể khởi tạo canvas xử lý ảnh.'));
        return;
      }

      if (options.rotateDeg) {
        const rad = (options.rotateDeg * Math.PI) / 180;
        const swap = options.rotateDeg % 180 !== 0;
        const targetW = swap ? img.height : img.width;
        const targetH = swap ? img.width : img.height;
        const scale = Math.min(1, 1400 / Math.max(targetW, targetH));
        canvas.width = Math.round(targetW * scale);
        canvas.height = Math.round(targetH * scale);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rad);
        ctx.drawImage(
          img,
          (-img.width * scale) / 2,
          (-img.height * scale) / 2,
          img.width * scale,
          img.height * scale
        );
      } else if (options.cropCenterSquare) {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const out = Math.min(1200, side);
        canvas.width = out;
        canvas.height = out;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out);
      } else {
        const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    img.src = dataUrl;
  });
}

export function PalmUploadStudio({
  quota,
  isLoggedIn,
  onAnalysisComplete,
}: PalmUploadStudioProps) {
  const [leftSlot, setLeftSlot] = useState<HandSlotState>(INITIAL_SLOT);
  const [rightSlot, setRightSlot] = useState<HandSlotState>(INITIAL_SLOT);
  const [dominantHand, setDominantHand] = useState<DominantHand>('right');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [saveHistory, setSaveHistory] = useState(true);
  const [retentionPolicy, setRetentionPolicy] =
    useState<PalmAnalysisRecord['retentionPolicy']>('30d');
  const [recordTitle, setRecordTitle] = useState('');

  // Camera capture state
  const [cameraSide, setCameraSide] = useState<'left' | 'right' | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Analysis progress state
  const [analyzing, setAnalyzing] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraSide(null);
  };

  const startCamera = async (side: 'left' | 'right') => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } },
      });
      streamRef.current = stream;
      setCameraSide(side);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError(
        'Không thể truy cập camera trên thiết bị này. Vui lòng cấp quyền camera hoặc tải ảnh trực tiếp từ máy.'
      );
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current || !cameraSide) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const side = cameraSide;
    stopCamera();
    await loadImageToSlot(side, dataUrl);
  };

  const updateSlot = (side: 'left' | 'right', updater: (prev: HandSlotState) => HandSlotState) => {
    if (side === 'left') setLeftSlot(updater);
    else setRightSlot(updater);
  };

  const loadImageToSlot = async (side: 'left' | 'right', rawDataUrl: string) => {
    updateSlot(side, () => ({
      imageDataUrl: rawDataUrl,
      quality: null,
      checking: true,
      error: null,
      croppedSquare: false,
    }));
    try {
      const normalized = await transformImageOnCanvas(rawDataUrl, {});
      updateSlot(side, (s) => ({ ...s, imageDataUrl: normalized }));
      const { quality } = await api.checkQuality(normalized, side);
      updateSlot(side, (s) => ({
        ...s,
        quality,
        checking: false,
        error: quality.passed ? null : quality.summary,
      }));
    } catch (err) {
      updateSlot(side, (s) => ({
        ...s,
        checking: false,
        error: err instanceof Error ? err.message : 'Lỗi kiểm tra chất lượng ảnh.',
      }));
    }
  };

  const handleFileInput = async (side: 'left' | 'right', file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await loadImageToSlot(side, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSamplePalm = async (side: 'left' | 'right') => {
    try {
      const resp = await fetch('/src/assets/images/palm_scan_guide_1796352317026.jpg');
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          await loadImageToSlot(side, reader.result);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      updateSlot(side, (s) => ({ ...s, error: 'Không tải được ảnh mẫu.' }));
    }
  };

  const handleRotate = async (side: 'left' | 'right') => {
    const slot = side === 'left' ? leftSlot : rightSlot;
    if (!slot.imageDataUrl) return;
    const rotated = await transformImageOnCanvas(slot.imageDataUrl, { rotateDeg: 90 });
    await loadImageToSlot(side, rotated);
  };

  const handleCrop = async (side: 'left' | 'right') => {
    const slot = side === 'left' ? leftSlot : rightSlot;
    if (!slot.imageDataUrl) return;
    const cropped = await transformImageOnCanvas(slot.imageDataUrl, { cropCenterSquare: true });
    await loadImageToSlot(side, cropped);
  };

  const handleRunAnalysis = async () => {
    setAnalyzeError(null);
    if (!leftSlot.imageDataUrl && !rightSlot.imageDataUrl) {
      setAnalyzeError('Vui lòng tải lên ít nhất một ảnh lòng bàn tay Trái hoặc Phải.');
      return;
    }
    if (!consentAccepted) {
      setAnalyzeError('Vui lòng xác nhận đồng ý xử lý dữ liệu sinh trắc trước khi tiếp tục.');
      return;
    }

    setAnalyzing(true);
    setProgressStep(1);
    const timer = window.setInterval(() => {
      setProgressStep((p) => (p < 4 ? p + 1 : p));
    }, 2600);

    try {
      const { record, quota: nextQuota } = await api.analyzePalm({
        leftImageDataUrl: leftSlot.imageDataUrl || undefined,
        rightImageDataUrl: rightSlot.imageDataUrl || undefined,
        dominantHand,
        consentAccepted,
        saveHistory: isLoggedIn && saveHistory,
        retentionPolicy: isLoggedIn && saveHistory ? retentionPolicy : 'session_only',
        title: recordTitle.trim() || undefined,
      });
      window.clearInterval(timer);
      setProgressStep(4);
      onAnalysisComplete(record, nextQuota);
    } catch (err) {
      window.clearInterval(timer);
      setAnalyzeError(
        err instanceof Error ? err.message : 'Không thể hoàn tất phân tích bàn tay.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const renderSlot = (side: 'left' | 'right', slot: HandSlotState) => {
    const label = side === 'left' ? 'Lòng bàn tay Trái' : 'Lòng bàn tay Phải';
    const inputId = `palm-file-${side}`;

    return (
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFileInput(side, e.dataTransfer.files?.[0]);
        }}
        className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-5 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-[#F4EFE6]/10 pb-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#F4EFE6]">{label}</h3>
              <p className="text-xs text-[#B6AFA3]">
                {side === 'left' ? 'Tả chưởng · Kéo thả hoặc chụp trực tiếp' : 'Hữu chưởng · Kéo thả hoặc chụp trực tiếp'}
              </p>
            </div>
            {slot.quality && (
              <span
                className={`text-xs font-medium ${
                  slot.quality.passed ? 'text-[#34D399]' : 'text-[#F59E0B]'
                }`}
              >
                {slot.quality.passed ? 'Đạt chuẩn quét' : 'Cần cải thiện'}
              </span>
            )}
          </div>

          {!slot.imageDataUrl ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-sm border border-dashed border-[#C9A86A]/30 bg-[#0A1014] px-4 py-10 text-center">
              <Upload className="h-7 w-7 text-[#C9A86A]" />
              <p className="mt-3 text-sm font-medium text-[#F4EFE6]">
                Chọn ảnh hoặc kéo thả vào đây
              </p>
              <p className="mt-1 text-xs text-[#B6AFA3]">
                Hỗ trợ chụp trực tiếp từ camera điện thoại hoặc máy tính
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <label
                  htmlFor={inputId}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-[#C9A86A] px-3.5 py-2 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Tải ảnh lên</span>
                </label>
                <input
                  id={inputId}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileInput(side, e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => startCamera(side)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#C9A86A]/40 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#C9A86A] cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-[#C9A86A]" />
                  <span>Chụp camera</span>
                </button>
                {side === 'right' && (
                  <button
                    type="button"
                    onClick={() => handleLoadSamplePalm(side)}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#F4EFE6]/15 px-3 py-2 text-xs text-[#B6AFA3] hover:text-[#F4EFE6] cursor-pointer"
                  >
                    <span>Dùng ảnh mẫu</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="relative overflow-hidden rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] aspect-[4/3]">
                <img
                  src={slot.imageDataUrl}
                  alt={label}
                  className="h-full w-full object-contain"
                />
                {slot.checking && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070B0E]/75 backdrop-blur-xs">
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#C9A86A] to-transparent animate-palm-scan" />
                    <Loader2 className="h-6 w-6 animate-spin text-[#C9A86A]" />
                    <p className="mt-2 text-xs text-[#F4EFE6]">AI đang kiểm tra độ nét &amp; hướng tay...</p>
                  </div>
                )}
              </div>

              {/* Image Edit Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRotate(side)}
                    disabled={slot.checking}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#F4EFE6]/15 px-3 py-1.5 text-xs text-[#F4EFE6] hover:border-[#C9A86A] cursor-pointer"
                  >
                    <RotateCw className="h-3.5 w-3.5 text-[#C9A86A]" />
                    <span>Xoay 90°</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCrop(side)}
                    disabled={slot.checking}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#F4EFE6]/15 px-3 py-1.5 text-xs text-[#F4EFE6] hover:border-[#C9A86A] cursor-pointer"
                  >
                    <Crop className="h-3.5 w-3.5 text-[#C9A86A]" />
                    <span>Cắt vuông</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => updateSlot(side, () => INITIAL_SLOT)}
                  className="inline-flex items-center gap-1 text-xs text-[#FB7185] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa &amp; tải lại</span>
                </button>
              </div>
            </div>
          )}

          {/* Quality Telemetry Readout */}
          {slot.quality && (
            <div className="mt-4 rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tabular text-[#B6AFA3]">
                <span>Độ nét: <strong className="text-[#F4EFE6]">{slot.quality.sharpnessScore}/100</strong></span>
                <span aria-hidden="true">·</span>
                <span>Ánh sáng: <strong className="text-[#F4EFE6]">{slot.quality.lightingScore}/100</strong></span>
                <span aria-hidden="true">·</span>
                <span>
                  Nhận diện bên tay:{' '}
                  <strong className="text-[#E5C88B]">
                    {slot.quality.detectedSide === 'left'
                      ? 'Tay Trái'
                      : slot.quality.detectedSide === 'right'
                      ? 'Tay Phải'
                      : 'Chưa rõ'}
                  </strong>
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#F4EFE6]/90">{slot.quality.summary}</p>
              {slot.quality.guidance.length > 0 && !slot.quality.passed && (
                <ul className="mt-2 space-y-1 text-xs text-[#F59E0B]">
                  {slot.quality.guidance.map((g, i) => (
                    <li key={i}>• {g}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {slot.error && !slot.quality && (
            <p className="mt-3 text-xs text-[#FB7185]">{slot.error}</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      {/* Header & Free Quota Transparency */}
      <div className="flex flex-col gap-4 border-b border-[#F4EFE6]/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Khai Chưởng · Tiếp Nhận Hình Ảnh
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            Tải Ảnh Lòng Bàn Tay Phân Tích AI
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#B6AFA3]">
            Bạn có thể phân tích một bàn tay hoặc cả hai bàn tay để mở khóa tính năng Đối Chiếu. Hệ thống tự động kiểm tra chất lượng trước khi trích xuất bản đồ chỉ tay.
          </p>
        </div>
        <div className="text-xs font-mono-tabular text-[#B6AFA3] shrink-0">
          Hạn mức miễn phí hôm nay:{' '}
          <strong className="text-[#E5C88B]">
            {Math.max(0, quota.dailyAnalysisLimit - quota.analysesUsedToday)}/{quota.dailyAnalysisLimit} lượt phân tích
          </strong>
        </div>
      </div>

      {/* Camera Modal / Inline Capture */}
      {cameraSide && (
        <div className="mt-6 rounded-sm border border-[#C9A86A] bg-[#0C1317] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-xl font-semibold text-[#E5C88B]">
              Chụp trực tiếp {cameraSide === 'left' ? 'Bàn tay Trái' : 'Bàn tay Phải'}
            </h3>
            <button
              type="button"
              onClick={stopCamera}
              className="text-xs text-[#B6AFA3] hover:text-[#F4EFE6] cursor-pointer"
            >
              Đóng camera
            </button>
          </div>
          <div className="relative overflow-hidden rounded-sm bg-black max-h-[420px] flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline className="w-full max-h-[420px] object-contain" />
            <div className="pointer-events-none absolute inset-6 rounded-sm border border-dashed border-[#C9A86A]/50" />
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={captureFromCamera}
              className="rounded-sm bg-[#C9A86A] px-5 py-2.5 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
            >
              Chụp &amp; Kiểm tra chất lượng
            </button>
          </div>
        </div>
      )}

      {cameraError && (
        <div className="mt-4 rounded-sm border border-[#F59E0B]/40 bg-[#10191E] p-4 text-xs text-[#F59E0B]">
          {cameraError}
        </div>
      )}

      {/* Photography Guide Strip */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PHOTO_GUIDE_STEPS.map((tip, idx) => (
          <div
            key={idx}
            className="rounded-sm border border-[#F4EFE6]/10 bg-[#0C1317] p-3.5 text-xs text-[#B6AFA3]"
          >
            <span className="font-mono-tabular text-[#C9A86A]">0{idx + 1} · </span>
            <span>{tip}</span>
          </div>
        ))}
      </div>

      {/* Dual Hand Upload Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {renderSlot('left', leftSlot)}
        {renderSlot('right', rightSlot)}
      </div>

      {/* Configuration, Privacy Consent & Launch */}
      <div className="mt-8 rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <label className="block text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">
              Khai báo tay thuận
            </label>
            <select
              value={dominantHand}
              onChange={(e) => setDominantHand(e.target.value as DominantHand)}
              className="mt-2 w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6] focus:border-[#C9A86A] focus:outline-none"
            >
              <option value="right">Tay phải là tay thuận</option>
              <option value="left">Tay trái là tay thuận</option>
              <option value="ambidextrous">Thuận cả hai tay</option>
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">
              Tên gợi nhớ hồ sơ (Tùy chọn)
            </label>
            <input
              type="text"
              value={recordTitle}
              onChange={(e) => setRecordTitle(e.target.value)}
              placeholder="Ví dụ: Khai chưởng tháng 12"
              className="mt-2 w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6] placeholder:text-[#B6AFA3]/50 focus:border-[#C9A86A] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">
              Thời hạn lưu trữ dữ liệu
            </label>
            <select
              value={isLoggedIn && saveHistory ? retentionPolicy : 'session_only'}
              disabled={!isLoggedIn}
              onChange={(e) =>
                setRetentionPolicy(e.target.value as PalmAnalysisRecord['retentionPolicy'])
              }
              className="mt-2 w-full rounded-sm border border-[#F4EFE6]/15 bg-[#070B0E] px-3 py-2.5 text-sm text-[#F4EFE6] disabled:opacity-60 focus:border-[#C9A86A] focus:outline-none"
            >
              <option value="session_only">Chỉ lưu trong phiên hiện tại (Ẩn danh)</option>
              <option value="30d">Lưu riêng tư 30 ngày</option>
              <option value="1y">Lưu riêng tư 1 năm</option>
              <option value="forever">Lưu đến khi tự xóa</option>
            </select>
            {!isLoggedIn && (
              <p className="mt-1 text-[11px] text-[#B6AFA3]">
                Khách chưa đăng nhập sẽ xem kết quả theo phiên hiện tại.
              </p>
            )}
          </div>
        </div>

        {/* Biometric Privacy Consent */}
        <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#0A1014] p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-[#C9A86A] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-[#B6AFA3]">
              <strong className="text-[#F4EFE6]">Cam kết bảo mật dữ liệu sinh trắc bàn tay:</strong>{' '}
              Ảnh bàn tay chỉ được gửi qua kết nối mã hóa tới máy chủ xử lý Google Gemini Vision để trích xuất bản đồ chỉ tay và tạo Thiên Thư cho riêng bạn. Ảnh không công khai, không chia sẻ cho nhân viên vận hành và không dùng để huấn luyện mô hình khi chưa có sự đồng ý riêng. Bạn có thể xóa toàn bộ ảnh và báo cáo bất kỳ lúc nào.
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-[#F4EFE6] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="h-4 w-4 accent-[#C9A86A]"
            />
            <span>Tôi hiểu mục đích xử lý và đồng ý phân tích ảnh bàn tay của mình.</span>
          </label>
          {isLoggedIn && (
            <label className="flex items-center gap-2.5 text-xs text-[#B6AFA3] cursor-pointer">
              <input
                type="checkbox"
                checked={saveHistory}
                onChange={(e) => setSaveHistory(e.target.checked)}
                className="h-4 w-4 accent-[#C9A86A]"
              />
              <span>Lưu kết quả này vào Hồ Sơ cá nhân để đối chiếu theo thời gian.</span>
            </label>
          )}
        </div>

        {analyzeError && (
          <div className="flex items-start gap-2.5 rounded-sm border border-[#FB7185]/40 bg-[#FB7185]/10 p-3.5 text-xs text-[#FB7185]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{analyzeError}</span>
          </div>
        )}

        {/* Progress Bar */}
        {analyzing && (
          <div className="rounded-sm border border-[#C9A86A]/35 bg-[#0A1014] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#E5C88B] font-medium">
                {progressStep === 1 && 'Bước 1/4: Đang kiểm tra độ nét và định hướng lòng bàn tay...'}
                {progressStep === 2 && 'Bước 2/4: Đang định vị 8 đường chỉ tay & tọa độ thực tế...'}
                {progressStep === 3 && 'Bước 3/4: Đang phân tích 9 gò & hình thái Ngũ Hành...'}
                {progressStep >= 4 && 'Bước 4/4: Đang biên soạn Thiên Thư 12 chương...'}
              </span>
              <span className="font-mono-tabular text-[#B6AFA3]">{progressStep * 25}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#152128]">
              <div
                className="h-full bg-[#C9A86A] transition-all duration-500"
                style={{ width: `${progressStep * 25}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#B6AFA3]">
            <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
            <span>Hỗ trợ miễn phí lần đầu · Không yêu cầu thanh toán</span>
          </div>
          <button
            type="button"
            disabled={analyzing || leftSlot.checking || rightSlot.checking}
            onClick={handleRunAnalysis}
            className="inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-6 py-3 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{analyzing ? 'Đang Khai Chưởng...' : 'Bắt Đầu Khai Chưởng'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

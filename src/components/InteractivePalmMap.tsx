import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  MessageSquare,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  PalmAnalysisRecord,
  PalmLineId,
  PalmLineResult,
  PalmMountResult,
  PalmPoint,
  SingleHandAnalysis,
} from '../types/palmistry';

interface InteractivePalmMapProps {
  record: PalmAnalysisRecord | null;
  onGoUpload: () => void;
  onAskAiAboutLine: (lineName: string, sideLabel: string) => void;
  onUpdateHandData: (side: 'left' | 'right', updatedHand: SingleHandAnalysis) => void;
}

function buildSmoothPath(points: PalmPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2;
    const yc = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function translateConfidence(c: PalmLineResult['confidence']): string {
  switch (c) {
    case 'high':
      return 'Độ tin cậy cao';
    case 'medium':
      return 'Quan sát trung bình';
    case 'low':
      return 'Nhận diện mờ / chưa chắc chắn';
    default:
      return 'Chưa đủ dữ liệu';
  }
}

export function InteractivePalmMap({
  record,
  onGoUpload,
  onAskAiAboutLine,
  onUpdateHandData,
}: InteractivePalmMapProps) {
  const availableSides: Array<'left' | 'right'> = [];
  if (record?.leftHand) availableSides.push('left');
  if (record?.rightHand) availableSides.push('right');

  const [activeSide, setActiveSide] = useState<'left' | 'right'>(
    record?.rightHand ? 'right' : 'left'
  );
  const currentSide: 'left' | 'right' =
    activeSide === 'left' && record?.leftHand
      ? 'left'
      : record?.rightHand
      ? 'right'
      : 'left';
  const hand: SingleHandAnalysis | undefined =
    currentSide === 'left' ? record?.leftHand : record?.rightHand;

  const [visibleLines, setVisibleLines] = useState<Record<string, boolean>>({
    sinh_dao: true,
    tri_dao: true,
    tam_dao: true,
    dinh_menh: true,
    thai_duong: true,
    hon_nhan: true,
    suc_khoe: true,
    chu_nhat: true,
  });
  const [showMounts, setShowMounts] = useState(false);
  const [selectedLineId, setSelectedLineId] = useState<PalmLineId>('sinh_dao');
  const [selectedMountId, setSelectedMountId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  if (!record || !hand) {
    return (
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 py-16 text-center">
        <div className="rounded-sm border border-[#C9A86A]/25 bg-[#10191E] p-10">
          <Layers className="mx-auto h-10 w-10 text-[#C9A86A]" />
          <h2 className="mt-4 font-display text-3xl font-semibold text-[#F4EFE6]">
            Chưa Có Dữ Liệu Bản Đồ Huyền Đồ
          </h2>
          <p className="mt-2 mx-auto max-w-lg text-sm text-[#B6AFA3]">
            Hãy tải lên ảnh lòng bàn tay tại mục Khai Chưởng để AI trích xuất tọa độ 8 đường chỉ tay và 9 gò bàn tay trên ảnh gốc của bạn.
          </p>
          <button
            type="button"
            onClick={onGoUpload}
            className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#C9A86A] px-5 py-2.5 text-sm font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Đi tới Khai Chưởng</span>
          </button>
        </div>
      </div>
    );
  }

  const activeLine = hand.lines.find((l) => l.id === selectedLineId) || hand.lines[0];
  const activeMount: PalmMountResult | undefined = selectedMountId
    ? hand.mounts.find((m) => m.id === selectedMountId)
    : undefined;

  const sideLabel = currentSide === 'left' ? 'Tay Trái' : 'Tay Phải';

  const toggleLineLayer = (id: PalmLineId) => {
    setVisibleLines((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!editMode || draggingIdx === null || !svgRef.current || !activeLine) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1000, Math.round(((e.clientX - rect.left) / rect.width) * 1000)));
    const y = Math.max(0, Math.min(1000, Math.round(((e.clientY - rect.top) / rect.height) * 1000)));

    const updatedLines = hand.lines.map((l) => {
      if (l.id !== activeLine.id) return l;
      const nextPoints = [...l.points];
      nextPoints[draggingIdx] = { x, y };
      return { ...l, points: nextPoints, userConfirmed: true };
    });
    onUpdateHandData(currentSide, { ...hand, lines: updatedLines });
  };

  const handleSvgClickAddPoint = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editMode || draggingIdx !== null || !svgRef.current || !activeLine) return;
    if (activeLine.detected && activeLine.points.length >= 2) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1000, Math.round(((e.clientX - rect.left) / rect.width) * 1000)));
    const y = Math.max(0, Math.min(1000, Math.round(((e.clientY - rect.top) / rect.height) * 1000)));

    const updatedLines = hand.lines.map((l) => {
      if (l.id !== activeLine.id) return l;
      const nextPoints = [...l.points, { x, y }];
      return {
        ...l,
        detected: nextPoints.length >= 2,
        points: nextPoints,
        userConfirmed: true,
      };
    });
    onUpdateHandData(currentSide, { ...hand, lines: updatedLines });
  };

  const handleConfirmLine = (lineId: PalmLineId) => {
    const updatedLines = hand.lines.map((l) =>
      l.id === lineId ? { ...l, userConfirmed: true } : l
    );
    onUpdateHandData(currentSide, { ...hand, lines: updatedLines });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[#F4EFE6]/10 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#C9A86A]">
            Huyền Đồ · Bản Đồ Chỉ Tay Tương Tác
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4EFE6]">
            Định Vị Đường Vân Trên Ảnh Gốc
          </h1>
          <p className="mt-1 text-sm text-[#B6AFA3]">
            Chạm vào từng đường chỉ tay hoặc gò trên ảnh để xem phân tích quan sát AI và diễn giải truyền thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableSides.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setActiveSide(s)}
              className={`px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentSide === s
                  ? 'border-[#C9A86A] bg-[#152128] text-[#E5C88B]'
                  : 'border-[#F4EFE6]/15 text-[#B6AFA3] hover:text-[#F4EFE6]'
              }`}
            >
              {s === 'left' ? 'Bàn tay Trái' : 'Bàn tay Phải'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMounts((v) => !v)}
            className={`px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showMounts
                ? 'border-[#C9A86A] bg-[#C9A86A]/15 text-[#E5C88B]'
                : 'border-[#F4EFE6]/15 text-[#B6AFA3] hover:text-[#F4EFE6]'
            }`}
          >
            {showMounts ? 'Ẩn Chín Gò' : 'Hiện Chín Gò'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditMode((v) => !v);
              setDraggingIdx(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              editMode
                ? 'border-[#34D399] bg-[#34D399]/15 text-[#34D399]'
                : 'border-[#F4EFE6]/15 text-[#B6AFA3] hover:text-[#F4EFE6]'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{editMode ? 'Đang chỉnh điểm neo' : 'Điều chỉnh vùng nhận diện'}</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Image + SVG Map */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-sm border border-[#C9A86A]/25 bg-[#0A1014] p-3 sm:p-4 flex flex-col items-center">
            {editMode && (
              <div className="mb-3 w-full rounded-sm border border-[#34D399]/35 bg-[#34D399]/10 px-3 py-2 text-xs text-[#34D399]">
                Chế độ điều chỉnh cho <strong>{activeLine?.name}</strong>: Kéo các điểm tròn trên ảnh để chỉnh đường, hoặc chạm lên ảnh nếu đường chưa có điểm neo.
              </div>
            )}

            <div className="relative inline-block overflow-hidden rounded-sm border border-[#F4EFE6]/15 bg-black">
              <img
                src={hand.imageDataUrl}
                alt={`Bản đồ chỉ tay ${sideLabel}`}
                className="block max-h-[560px] w-auto max-w-full select-none"
              />
              <svg
                ref={svgRef}
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                onPointerMove={handleSvgPointerMove}
                onPointerUp={() => setDraggingIdx(null)}
                onPointerLeave={() => setDraggingIdx(null)}
                onClick={handleSvgClickAddPoint}
                className="absolute inset-0 h-full w-full"
              >
                <defs>
                  <filter id="palmGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* 9 Mounts Layer */}
                {showMounts &&
                  hand.mounts.map((mount) => {
                    const isSelected = selectedMountId === mount.id;
                    return (
                      <g
                        key={mount.id}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMountId(mount.id);
                        }}
                      >
                        <circle
                          cx={mount.center.x}
                          cy={mount.center.y}
                          r={mount.radius}
                          fill={isSelected ? 'rgba(201,168,106,0.28)' : 'rgba(201,168,106,0.12)'}
                          stroke={isSelected ? '#E5C88B' : 'rgba(201,168,106,0.55)'}
                          strokeWidth={isSelected ? 3 : 1.5}
                          strokeDasharray="6 4"
                        />
                        <text
                          x={mount.center.x}
                          y={mount.center.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#F4EFE6"
                          fontSize="20"
                          fontWeight="600"
                          style={{ paintOrder: 'stroke', stroke: '#070B0E', strokeWidth: '4px' }}
                        >
                          {mount.name.replace('Gò ', '')}
                        </text>
                      </g>
                    );
                  })}

                {/* 8 Palm Lines Layer */}
                {hand.lines.map((line) => {
                  if (!line.detected || line.points.length < 2 || !visibleLines[line.id]) {
                    return null;
                  }
                  const isSelected = line.id === selectedLineId && !selectedMountId;
                  const pathD = buildSmoothPath(line.points);
                  const midPoint = line.points[Math.floor(line.points.length / 2)];
                  return (
                    <g
                      key={line.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMountId(null);
                        setSelectedLineId(line.id);
                      }}
                    >
                      {/* Invisible wide hit area */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={26}
                        strokeLinecap="round"
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={line.color}
                        strokeWidth={isSelected ? 7 : 4}
                        strokeLinecap="round"
                        strokeDasharray={line.confidence === 'low' ? '10 7' : undefined}
                        opacity={isSelected ? 1 : 0.78}
                        filter={isSelected ? 'url(#palmGlow)' : undefined}
                      />
                      {isSelected && (
                        <text
                          x={midPoint.x}
                          y={Math.max(24, midPoint.y - 16)}
                          textAnchor="middle"
                          fill={line.color}
                          fontSize="22"
                          fontWeight="700"
                          style={{ paintOrder: 'stroke', stroke: '#070B0E', strokeWidth: '5px' }}
                        >
                          {line.name}
                        </text>
                      )}

                      {/* Editable anchor dots when editMode is active */}
                      {editMode &&
                        isSelected &&
                        line.points.map((pt, idx) => (
                          <circle
                            key={idx}
                            cx={pt.x}
                            cy={pt.y}
                            r={12}
                            fill="#070B0E"
                            stroke={line.color}
                            strokeWidth={3}
                            className="cursor-grab active:cursor-grabbing"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              setDraggingIdx(idx);
                            }}
                          />
                        ))}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Layer Visibility Controls */}
          <div className="rounded-sm border border-[#F4EFE6]/10 bg-[#10191E] p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#B6AFA3] mb-3">
              Bật / tắt lớp đánh dấu 8 đường chỉ tay
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {hand.lines.map((line) => {
                const isSelected = line.id === selectedLineId && !selectedMountId;
                const isVisible = visibleLines[line.id];
                return (
                  <div
                    key={line.id}
                    className={`flex items-center justify-between gap-1.5 rounded-sm border px-2.5 py-2 text-xs transition-colors ${
                      isSelected
                        ? 'border-[#C9A86A] bg-[#152128]'
                        : 'border-[#F4EFE6]/10 bg-[#0A1014]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMountId(null);
                        setSelectedLineId(line.id);
                      }}
                      className="flex items-center gap-1.5 text-left truncate cursor-pointer"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: line.detected ? line.color : '#475569',
                        }}
                      />
                      <span className="truncate text-[#F4EFE6]">
                        {line.name.replace('Đường ', '')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLineLayer(line.id)}
                      aria-label={`Ẩn hoặc hiện ${line.name}`}
                      className="text-[#B6AFA3] hover:text-[#F4EFE6] shrink-0 cursor-pointer"
                    >
                      {isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Detailed Inspection Panel */}
        <div className="lg:col-span-5">
          {activeMount ? (
            <div className="rounded-sm border border-[#C9A86A]/30 bg-[#10191E] p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#F4EFE6]/10 pb-4">
                <div>
                  <span className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                    Cửu Cung · {activeMount.planet}
                  </span>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-[#F4EFE6]">
                    {activeMount.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMountId(null)}
                  className="text-xs text-[#B6AFA3] hover:text-[#F4EFE6] cursor-pointer"
                >
                  Xem đường chỉ tay
                </button>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">
                    A. Đặc điểm AI quan sát được
                  </p>
                  <p className="mt-1.5 text-[#F4EFE6] leading-relaxed">{activeMount.observation}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-[#B6AFA3]">
                    B. Diễn giải nhân tướng học truyền thống
                  </p>
                  <p className="mt-1.5 text-[#B6AFA3] leading-relaxed">
                    {activeMount.traditionalMeaning}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onAskAiAboutLine(activeMount.name, sideLabel)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-sm bg-[#C9A86A] px-4 py-2.5 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Hỏi AI về {activeMount.name}</span>
              </button>
            </div>
          ) : (
            activeLine && (
              <div className="rounded-sm border border-[#C9A86A]/30 bg-[#10191E] p-6 space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#F4EFE6]/10 pb-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#C9A86A]">
                      <span>{activeLine.hanNom}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sideLabel}</span>
                      {activeLine.userConfirmed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#34D399]">Đã xác nhận thủ công</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 font-display text-3xl font-semibold text-[#F4EFE6]">
                      {activeLine.name}
                    </h2>
                  </div>
                  <span
                    className="h-3.5 w-8 rounded-sm mt-1 shrink-0"
                    style={{ backgroundColor: activeLine.color }}
                  />
                </div>

                {/* Confidence Readout */}
                <div className="flex items-center justify-between text-xs border-b border-[#F4EFE6]/10 pb-3">
                  <span className="text-[#B6AFA3]">
                    Mức độ nhận diện:{' '}
                    <strong
                      className={
                        activeLine.detected ? 'text-[#E5C88B]' : 'text-[#F59E0B]'
                      }
                    >
                      {translateConfidence(activeLine.confidence)}
                    </strong>
                  </span>
                  <span className="font-mono-tabular text-[#F4EFE6]">
                    {activeLine.confidenceScore}%
                  </span>
                </div>

                {!activeLine.detected && (
                  <div className="rounded-sm border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-xs text-[#F59E0B] flex items-start gap-2">
                    <HelpCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Hệ thống không phát hiện đủ bằng chứng rõ nét của đường này trên ảnh (không tự vẽ đường giả). Bạn có thể bật “Điều chỉnh vùng nhận diện” để tự chấm điểm nếu nhìn thấy bằng mắt thường.
                    </span>
                  </div>
                )}

                {/* Section A: Direct AI Observations */}
                <div className="space-y-2.5">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                    A. Đặc điểm AI quan sát được
                  </p>
                  <dl className="space-y-2 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Vị trí:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.position}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Chiều dài:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.length}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Độ sâu tương đối:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.depth}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Hình dáng &amp; độ cong:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.shape}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Nhánh phụ:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.branches}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Giao nhau:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.intersections}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Điểm nổi bật:</dt>
                      <dd className="col-span-2 text-[#F4EFE6]">{activeLine.observations.notableFeatures}</dd>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <dt className="text-[#B6AFA3]">Chưa thể xác định:</dt>
                      <dd className="col-span-2 text-[#F59E0B]">{activeLine.observations.uncertainPoints}</dd>
                    </div>
                  </dl>
                </div>

                {/* Section B: Traditional Interpretation */}
                <div className="border-t border-[#F4EFE6]/10 pt-4 space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#C9A86A]">
                    B. Diễn giải theo nhân tướng học truyền thống
                  </p>
                  <p className="text-sm leading-relaxed text-[#B6AFA3]">
                    {activeLine.traditionalInterpretation}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onAskAiAboutLine(activeLine.name, sideLabel)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-sm bg-[#C9A86A] px-4 py-2.5 text-xs font-semibold text-[#070B0E] hover:bg-[#E5C88B] cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Hỏi AI về đường này</span>
                  </button>
                  {activeLine.detected && !activeLine.userConfirmed && (
                    <button
                      type="button"
                      onClick={() => handleConfirmLine(activeLine.id)}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[#34D399]/40 px-3 py-2.5 text-xs text-[#34D399] hover:bg-[#34D399]/10 cursor-pointer whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Xác nhận đúng</span>
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

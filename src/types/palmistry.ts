export type PalmSide = 'left' | 'right' | 'unknown';
export type DominantHand = 'right' | 'left' | 'ambidextrous';
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'insufficient_data';
export type ElementType = 'Kim' | 'Moc' | 'Thuy' | 'Hoa' | 'Tho';

export type PalmLineId =
  | 'sinh_dao'
  | 'tri_dao'
  | 'tam_dao'
  | 'dinh_menh'
  | 'thai_duong'
  | 'hon_nhan'
  | 'suc_khoe'
  | 'chu_nhat';

export type MountId =
  | 'moc_tinh'
  | 'tho_tinh'
  | 'thai_duong'
  | 'thuy_tinh'
  | 'kim_tinh'
  | 'thai_am'
  | 'hoa_tinh_tren'
  | 'hoa_tinh_duoi'
  | 'dong_bang_hoa_tinh';

export interface PalmPoint {
  x: number; // 0 to 1000 normalized image coordinates
  y: number; // 0 to 1000 normalized image coordinates
}

export interface PalmLineResult {
  id: PalmLineId;
  name: string;
  hanNom: string;
  color: string;
  detected: boolean;
  confidence: ConfidenceLevel;
  confidenceScore: number; // 0-100
  points: PalmPoint[];
  userConfirmed?: boolean;
  observations: {
    position: string;
    length: string;
    depth: string;
    shape: string;
    branches: string;
    intersections: string;
    notableFeatures: string;
    uncertainPoints: string;
  };
  traditionalInterpretation: string;
}

export interface PalmMountResult {
  id: MountId;
  name: string;
  planet: string;
  center: PalmPoint;
  radius: number; // 0-1000 scale
  prominence: 'prominent' | 'balanced' | 'flat' | 'uncertain';
  observation: string;
  traditionalMeaning: string;
}

export interface FiveElementsProfile {
  dominantElement: ElementType;
  secondaryElement: ElementType;
  scores: Record<ElementType, number>;
  palmShapeObservation: string;
  fingerProportionObservation: string;
  culturalInterpretation: string;
  philosophicalNote: string;
}

export interface ThienThuChapter {
  number: number;
  title: string;
  subtitle: string;
  observedDetails: string;
  detailedAnalysis: string;
  traditionalInterpretation: string;
  confidenceLabel: string;
  insufficientDataNotes: string;
  reflectionQuestion: string;
}

export interface SpecialSign {
  name: string;
  location: string;
  confidence: ConfidenceLevel;
  observation: string;
  traditionalNote: string;
}

export interface QualityCheckResult {
  isPalm: boolean;
  detectedSide: PalmSide;
  sharpnessScore: number;
  lightingScore: number;
  contrastScore: number;
  occlusionDetected: boolean;
  passed: boolean;
  summary: string;
  guidance: string[];
}

export interface SingleHandAnalysis {
  side: PalmSide;
  imageDataUrl: string;
  quality: QualityCheckResult;
  lines: PalmLineResult[];
  mounts: PalmMountResult[];
  specialSigns: SpecialSign[];
  fiveElements: FiveElementsProfile;
  summaryObservation: string;
}

export interface HandComparisonResult {
  dominantHand: DominantHand;
  shapeDifferences: string;
  proportionDifferences: string;
  similarLines: string[];
  differentLines: string[];
  notableSigns: string[];
  easternSchoolNote: string;
  westernSchoolNote: string;
  synthesis: string;
}

export interface PalmAnalysisRecord {
  id: string;
  createdAt: string;
  title: string;
  dominantHand: DominantHand;
  leftHand?: SingleHandAnalysis;
  rightHand?: SingleHandAnalysis;
  comparison?: HandComparisonResult;
  chapters: ThienThuChapter[];
  journalNote?: string;
  retentionPolicy: 'session_only' | '30d' | '1y' | 'forever';
  shareToken?: string;
}

export interface TimelineSnapshot {
  id: string;
  createdAt: string;
  label: string;
  side: 'left' | 'right';
  imageDataUrl: string;
  note: string;
  analysisId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  attachedImage?: string;
  referencedLine?: string;
}

export interface LibraryArticle {
  id: string;
  slug: string;
  category: string;
  title: string;
  readTime: string;
  excerpt: string;
  imageUrl: string;
  tableOfContents: string[];
  sections: { heading: string; body: string }[];
  relatedIds: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: 'user' | 'staff' | 'admin';
  dominantHand: DominantHand;
  createdAt: string;
  aiMessagesUsedToday: number;
  analysesUsedToday: number;
}

export interface QuotaInfo {
  dailyAiLimit: number;
  dailyAnalysisLimit: number;
  aiMessagesUsedToday: number;
  analysesUsedToday: number;
}

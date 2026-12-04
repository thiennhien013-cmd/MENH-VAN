import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatMessage,
  DominantHand,
  HandComparisonResult,
  PalmAnalysisRecord,
  PalmLineResult,
  PalmMountResult,
  PalmSide,
  QualityCheckResult,
  SingleHandAnalysis,
  ThienThuChapter,
} from '../src/types/palmistry.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

const LINE_PALETTE: Record<string, { name: string; hanNom: string; color: string }> = {
  sinh_dao: { name: 'Đường Sinh Đạo', hanNom: '生命線', color: '#E6B85C' },
  tri_dao: { name: 'Đường Trí Đạo', hanNom: '智慧線', color: '#38BDF8' },
  tam_dao: { name: 'Đường Tâm Đạo', hanNom: '感情線', color: '#FB7185' },
  dinh_menh: { name: 'Đường Định Mệnh', hanNom: '命運線', color: '#2DD4BF' },
  thai_duong: { name: 'Đường Thái Dương', hanNom: '太陽線', color: '#F59E0B' },
  hon_nhan: { name: 'Đường Hôn Nhân', hanNom: '婚姻線', color: '#C084FC' },
  suc_khoe: { name: 'Đường Sức Khỏe', hanNom: '健康線', color: '#34D399' },
  chu_nhat: { name: 'Đường Chữ Nhất', hanNom: '斷掌紋', color: '#F97316' },
};

const MOUNT_META: Record<string, { name: string; planet: string }> = {
  moc_tinh: { name: 'Gò Mộc Tinh', planet: 'Jupiter' },
  tho_tinh: { name: 'Gò Thổ Tinh', planet: 'Saturn' },
  thai_duong: { name: 'Gò Thái Dương', planet: 'Apollo' },
  thuy_tinh: { name: 'Gò Thủy Tinh', planet: 'Mercury' },
  kim_tinh: { name: 'Gò Kim Tinh', planet: 'Venus' },
  thai_am: { name: 'Gò Thái Âm', planet: 'Luna' },
  hoa_tinh_tren: { name: 'Gò Hỏa Tinh Trên', planet: 'Upper Mars' },
  hoa_tinh_duoi: { name: 'Gò Hỏa Tinh Dưới', planet: 'Lower Mars' },
  dong_bang_hoa_tinh: { name: 'Đồng Bằng Hỏa Tinh', planet: 'Plain of Mars' },
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY chưa được thiết lập trên máy chủ. Vui lòng cấu hình khóa trong bảng Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Định dạng ảnh không hợp lệ. Vui lòng dùng ảnh JPEG hoặc PNG dạng base64.');
  }
  return { mimeType: match[1], data: match[2] };
}

export async function checkPalmImageQuality(
  imageDataUrl: string,
  expectedSide?: PalmSide
): Promise<QualityCheckResult> {
  const ai = getAiClient();
  const { mimeType, data } = parseDataUrl(imageDataUrl);

  const prompt = `Bạn là hệ thống kiểm tra chất lượng ảnh thị giác máy tính cho nền tảng xem chỉ tay MỆNH VĂN.
Hãy kiểm tra bức ảnh này thật khách quan:
1. Ảnh có phải là lòng bàn tay người đang xòe mở không? (Nếu là mu bàn tay, nắm tay, vật thể khác, mặt người hoặc ảnh mờ không thấy vân tay thì isPalm = false hoặc passed = false).
2. Xác định bên tay quan sát được ('left' = tay trái, 'right' = tay phải, 'unknown' = không đủ căn cứ). ${expectedSide && expectedSide !== 'unknown' ? `Người dùng đang tải vào ô tay: ${expectedSide}.` : ''}
3. Chấm điểm độ nét (sharpnessScore 0-100), ánh sáng (lightingScore 0-100), độ tương phản nền (contrastScore 0-100).
4. Kiểm tra bàn tay có bị che khuất, cắt mất ngón hay lóa sáng không (occlusionDetected).
5. Kết luận passed = true chỉ khi isPalm = true, sharpnessScore >= 45, lightingScore >= 40, và có thể nhìn thấy ít nhất các đường chỉ tay chính.
6. Trả về guidance bằng tiếng Việt ngắn gọn, thực tế để người dùng chụp lại nếu chưa đạt.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: {
      parts: [
        { inlineData: { mimeType, data } },
        { text: prompt },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isPalm: { type: Type.BOOLEAN },
          detectedSide: { type: Type.STRING, enum: ['left', 'right', 'unknown'] },
          sharpnessScore: { type: Type.NUMBER },
          lightingScore: { type: Type.NUMBER },
          contrastScore: { type: Type.NUMBER },
          occlusionDetected: { type: Type.BOOLEAN },
          passed: { type: Type.BOOLEAN },
          summary: { type: Type.STRING },
          guidance: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'isPalm',
          'detectedSide',
          'sharpnessScore',
          'lightingScore',
          'contrastScore',
          'occlusionDetected',
          'passed',
          'summary',
          'guidance',
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as QualityCheckResult;
  return parsed;
}

const SINGLE_HAND_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedSide: { type: Type.STRING, enum: ['left', 'right', 'unknown'] },
    summaryObservation: { type: Type.STRING },
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            enum: [
              'sinh_dao',
              'tri_dao',
              'tam_dao',
              'dinh_menh',
              'thai_duong',
              'hon_nhan',
              'suc_khoe',
              'chu_nhat',
            ],
          },
          detected: { type: Type.BOOLEAN },
          confidence: {
            type: Type.STRING,
            enum: ['high', 'medium', 'low', 'insufficient_data'],
          },
          confidenceScore: { type: Type.NUMBER },
          points: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
              },
              required: ['x', 'y'],
            },
          },
          observations: {
            type: Type.OBJECT,
            properties: {
              position: { type: Type.STRING },
              length: { type: Type.STRING },
              depth: { type: Type.STRING },
              shape: { type: Type.STRING },
              branches: { type: Type.STRING },
              intersections: { type: Type.STRING },
              notableFeatures: { type: Type.STRING },
              uncertainPoints: { type: Type.STRING },
            },
            required: [
              'position',
              'length',
              'depth',
              'shape',
              'branches',
              'intersections',
              'notableFeatures',
              'uncertainPoints',
            ],
          },
          traditionalInterpretation: { type: Type.STRING },
        },
        required: [
          'id',
          'detected',
          'confidence',
          'confidenceScore',
          'points',
          'observations',
          'traditionalInterpretation',
        ],
      },
    },
    mounts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            enum: [
              'moc_tinh',
              'tho_tinh',
              'thai_duong',
              'thuy_tinh',
              'kim_tinh',
              'thai_am',
              'hoa_tinh_tren',
              'hoa_tinh_duoi',
              'dong_bang_hoa_tinh',
            ],
          },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          radius: { type: Type.NUMBER },
          prominence: {
            type: Type.STRING,
            enum: ['prominent', 'balanced', 'flat', 'uncertain'],
          },
          observation: { type: Type.STRING },
          traditionalMeaning: { type: Type.STRING },
        },
        required: ['id', 'x', 'y', 'radius', 'prominence', 'observation', 'traditionalMeaning'],
      },
    },
    specialSigns: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          location: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'insufficient_data'] },
          observation: { type: Type.STRING },
          traditionalNote: { type: Type.STRING },
        },
        required: ['name', 'location', 'confidence', 'observation', 'traditionalNote'],
      },
    },
    fiveElements: {
      type: Type.OBJECT,
      properties: {
        dominantElement: { type: Type.STRING, enum: ['Kim', 'Moc', 'Thuy', 'Hoa', 'Tho'] },
        secondaryElement: { type: Type.STRING, enum: ['Kim', 'Moc', 'Thuy', 'Hoa', 'Tho'] },
        scores: {
          type: Type.OBJECT,
          properties: {
            Kim: { type: Type.NUMBER },
            Moc: { type: Type.NUMBER },
            Thuy: { type: Type.NUMBER },
            Hoa: { type: Type.NUMBER },
            Tho: { type: Type.NUMBER },
          },
          required: ['Kim', 'Moc', 'Thuy', 'Hoa', 'Tho'],
        },
        palmShapeObservation: { type: Type.STRING },
        fingerProportionObservation: { type: Type.STRING },
        culturalInterpretation: { type: Type.STRING },
        philosophicalNote: { type: Type.STRING },
      },
      required: [
        'dominantElement',
        'secondaryElement',
        'scores',
        'palmShapeObservation',
        'fingerProportionObservation',
        'culturalInterpretation',
        'philosophicalNote',
      ],
    },
  },
  required: ['detectedSide', 'summaryObservation', 'lines', 'mounts', 'specialSigns', 'fiveElements'],
};

export async function analyzeSingleHand(
  imageDataUrl: string,
  sideHint: PalmSide,
  quality: QualityCheckResult
): Promise<SingleHandAnalysis> {
  const ai = getAiClient();
  const { mimeType, data } = parseDataUrl(imageDataUrl);

  const prompt = `Bạn là chuyên gia thị giác máy tính kết hợp nhà nghiên cứu nhân tướng học Đông-Tây của nền tảng MỆNH VĂN – 玄掌.
Hãy phân tích CHÍNH XÁC bức ảnh lòng bàn tay này (gợi ý bên tay: ${sideHint}).

QUY TẮC BẮT BUỘC VỀ TRUNG THỰC THỊ GIÁC:
1. Chỉ đánh dấu detected = true và cung cấp mảng tọa độ points (hệ tọa độ chuẩn hóa 0..1000 theo chiều rộng x từ trái sang phải, chiều cao y từ trên xuống dưới của bức ảnh) KHI BẠN THỰC SỰ QUAN SÁT THẤY đường chỉ tay đó trên bức ảnh.
2. Mỗi đường được phát hiện hãy cung cấp từ 4 đến 8 điểm tọa độ [x, y] bám sát dọc theo đường vân thực tế trên lòng bàn tay trong ảnh này.
3. Nếu một đường không nhìn thấy (ví dụ đường Chữ Nhất không tồn tại, hoặc đường Thái Dương/Hôn Nhân mờ khuất), hãy đặt detected = false, confidence = 'insufficient_data', confidenceScore = 0, points = [], và ghi rõ trong uncertainPoints rằng "Không quan sát thấy rõ trên ảnh". KHÔNG BỊA RA ĐƯỜNG CHỈ TAY GIẢ.
4. Phải trả về đủ 8 id đường chỉ tay ('sinh_dao', 'tri_dao', 'tam_dao', 'dinh_menh', 'thai_duong', 'hon_nhan', 'suc_khoe', 'chu_nhat') và đủ 9 id gò bàn tay ('moc_tinh', 'tho_tinh', 'thai_duong', 'thuy_tinh', 'kim_tinh', 'thai_am', 'hoa_tinh_tren', 'hoa_tinh_duoi', 'dong_bang_hoa_tinh') kèm tọa độ tâm x, y (0..1000) và bán kính radius (khoảng 35-95) khớp với vị trí thực tế trên bàn tay trong ảnh.
5. Phân biệt rạch ròi:
   - Mục observations: mô tả khách quan đặc điểm hình ảnh quan sát được.
   - Mục traditionalInterpretation: diễn giải theo quan niệm nhân tướng học truyền thống (Đông phương & Tây phương) với giọng văn tinh tế, triết học, gợi mở tự chiêm nghiệm. TUYỆT ĐỐI KHÔNG khẳng định khoa học, không phán đoán sinh tử, bệnh tật hay tương lai mê tín.
6. Trong phần Ngũ Hành (fiveElements), tổng 5 điểm Kim, Moc, Thuy, Hoa, Tho bằng 100, và giải thích rõ đây là phân loại hình thái học theo triết học Ngũ Hành chứ không phải phép xác định bản mệnh khoa học.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: {
      parts: [
        { inlineData: { mimeType, data } },
        { text: prompt },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseMimeType: 'application/json',
      responseSchema: SINGLE_HAND_SCHEMA,
    },
  });

  const raw = JSON.parse(response.text || '{}') as {
    detectedSide: PalmSide;
    summaryObservation: string;
    lines: Array<Omit<PalmLineResult, 'name' | 'hanNom' | 'color'>>;
    mounts: Array<{
      id: PalmMountResult['id'];
      x: number;
      y: number;
      radius: number;
      prominence: PalmMountResult['prominence'];
      observation: string;
      traditionalMeaning: string;
    }>;
    specialSigns: SingleHandAnalysis['specialSigns'];
    fiveElements: SingleHandAnalysis['fiveElements'];
  };

  const normalizedLines: PalmLineResult[] = (raw.lines || []).map((line) => {
    const meta = LINE_PALETTE[line.id] || {
      name: line.id,
      hanNom: '',
      color: '#E6B85C',
    };
    return {
      ...line,
      name: meta.name,
      hanNom: meta.hanNom,
      color: meta.color,
      points: line.detected
        ? (line.points || []).map((p) => ({
            x: Math.max(0, Math.min(1000, p.x)),
            y: Math.max(0, Math.min(1000, p.y)),
          }))
        : [],
    };
  });

  const normalizedMounts: PalmMountResult[] = (raw.mounts || []).map((m) => {
    const meta = MOUNT_META[m.id] || { name: m.id, planet: '' };
    return {
      id: m.id,
      name: meta.name,
      planet: meta.planet,
      center: {
        x: Math.max(0, Math.min(1000, m.x)),
        y: Math.max(0, Math.min(1000, m.y)),
      },
      radius: Math.max(25, Math.min(120, m.radius || 55)),
      prominence: m.prominence,
      observation: m.observation,
      traditionalMeaning: m.traditionalMeaning,
    };
  });

  return {
    side: sideHint !== 'unknown' ? sideHint : raw.detectedSide || 'unknown',
    imageDataUrl,
    quality,
    lines: normalizedLines,
    mounts: normalizedMounts,
    specialSigns: raw.specialSigns || [],
    fiveElements: raw.fiveElements,
    summaryObservation: raw.summaryObservation || '',
  };
}

export async function compareTwoHands(
  left: SingleHandAnalysis | undefined,
  right: SingleHandAnalysis | undefined,
  dominantHand: DominantHand
): Promise<HandComparisonResult | undefined> {
  if (!left || !right) return undefined;
  const ai = getAiClient();

  const summaryPayload = {
    dominantHand,
    leftHand: {
      summary: left.summaryObservation,
      fiveElements: left.fiveElements,
      lines: left.lines.map((l) => ({
        name: l.name,
        detected: l.detected,
        confidence: l.confidence,
        observations: l.observations,
      })),
      mounts: left.mounts.map((m) => ({
        name: m.name,
        prominence: m.prominence,
        observation: m.observation,
      })),
    },
    rightHand: {
      summary: right.summaryObservation,
      fiveElements: right.fiveElements,
      lines: right.lines.map((l) => ({
        name: l.name,
        detected: l.detected,
        confidence: l.confidence,
        observations: l.observations,
      })),
      mounts: right.mounts.map((m) => ({
        name: m.name,
        prominence: m.prominence,
        observation: m.observation,
      })),
    },
  };

  const prompt = `Bạn là học giả nghiên cứu nhân tướng học đối chiếu của MỆNH VĂN.
Dựa trên dữ liệu quan sát thực tế của hai bàn tay (Tay thuận do người dùng khai báo: ${dominantHand}):
${JSON.stringify(summaryPayload)}

Hãy đối chiếu bàn tay Trái và bàn tay Phải:
- Khác biệt về hình dáng & tỷ lệ
- Các đường chỉ tay tương đồng và khác biệt dựa trên dữ liệu thực
- Giải thích đa trường phái:
  + easternSchoolNote: Quan niệm truyền thống phương Đông (nam tả nữ hữu hoặc âm-dương bổ trợ)
  + westernSchoolNote: Quan niệm phương Tây (tay không thuận phản ánh khuynh hướng bẩm sinh, tay thuận phản ánh sự rèn luyện và lựa chọn hiện tại)
  + synthesis: Tổng hợp tôn trọng tay thuận của riêng người dùng, không áp đặt khuôn mẫu cứng nhắc.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          shapeDifferences: { type: Type.STRING },
          proportionDifferences: { type: Type.STRING },
          similarLines: { type: Type.ARRAY, items: { type: Type.STRING } },
          differentLines: { type: Type.ARRAY, items: { type: Type.STRING } },
          notableSigns: { type: Type.ARRAY, items: { type: Type.STRING } },
          easternSchoolNote: { type: Type.STRING },
          westernSchoolNote: { type: Type.STRING },
          synthesis: { type: Type.STRING },
        },
        required: [
          'shapeDifferences',
          'proportionDifferences',
          'similarLines',
          'differentLines',
          'notableSigns',
          'easternSchoolNote',
          'westernSchoolNote',
          'synthesis',
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as Omit<HandComparisonResult, 'dominantHand'>;
  return {
    dominantHand,
    ...parsed,
  };
}

export async function generateThienThuChapters(
  left: SingleHandAnalysis | undefined,
  right: SingleHandAnalysis | undefined,
  comparison: HandComparisonResult | undefined,
  dominantHand: DominantHand
): Promise<ThienThuChapter[]> {
  const ai = getAiClient();

  const digest = {
    dominantHand,
    hasLeft: Boolean(left),
    hasRight: Boolean(right),
    leftSummary: left?.summaryObservation,
    rightSummary: right?.summaryObservation,
    primaryHandFiveElements: (dominantHand === 'left' ? left : right)?.fiveElements || left?.fiveElements || right?.fiveElements,
    leftLines: left?.lines.map((l) => ({
      name: l.name,
      detected: l.detected,
      confidence: l.confidence,
      observations: l.observations,
      traditional: l.traditionalInterpretation,
    })),
    rightLines: right?.lines.map((l) => ({
      name: l.name,
      detected: l.detected,
      confidence: l.confidence,
      observations: l.observations,
      traditional: l.traditionalInterpretation,
    })),
    mounts: (right || left)?.mounts.map((m) => ({
      name: m.name,
      prominence: m.prominence,
      observation: m.observation,
      meaning: m.traditionalMeaning,
    })),
    specialSigns: [...(left?.specialSigns || []), ...(right?.specialSigns || [])],
    comparison,
  };

  const prompt = `Hãy biên soạn cuốn sách điện tử cá nhân hóa "THIÊN THƯ MỆNH VĂN – HỒ SƠ LUẬN GIẢI BÀN TAY" gồm đúng 12 chương theo dữ liệu phân tích thực tế sau:
${JSON.stringify(digest)}

Danh sách 12 chương bắt buộc:
1. Tổng quan hình thái bàn tay
2. Hình thái và Ngũ Hành
3. Luận giải đường Sinh Đạo
4. Luận giải đường Trí Đạo
5. Luận giải đường Tâm Đạo
6. Luận giải đường Định Mệnh
7. Luận giải đường Thái Dương
8. Luận giải đường Hôn Nhân
9. Các dấu hiệu đặc biệt
10. Chín gò bàn tay
11. Đối chiếu tay trái và tay phải
12. Tổng kết và gợi ý tự khám phá

Văn phong: Thư tịch cổ kết hợp tư duy hiện đại, sâu sắc, điềm đạm, tiếng Việt chuẩn mực. Nếu chương nào thiếu dữ liệu (ví dụ chưa tải đủ 2 tay cho chương 11 hoặc đường không hiện rõ), ghi trung thực trong insufficientDataNotes.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            number: { type: Type.INTEGER },
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            observedDetails: { type: Type.STRING },
            detailedAnalysis: { type: Type.STRING },
            traditionalInterpretation: { type: Type.STRING },
            confidenceLabel: { type: Type.STRING },
            insufficientDataNotes: { type: Type.STRING },
            reflectionQuestion: { type: Type.STRING },
          },
          required: [
            'number',
            'title',
            'subtitle',
            'observedDetails',
            'detailedAnalysis',
            'traditionalInterpretation',
            'confidenceLabel',
            'insufficientDataNotes',
            'reflectionQuestion',
          ],
        },
      },
    },
  });

  const chapters = JSON.parse(response.text || '[]') as ThienThuChapter[];
  return chapters.sort((a, b) => a.number - b.number);
}

export async function compareSnapshotsOverTime(
  olderImageDataUrl: string,
  newerImageDataUrl: string,
  olderLabel: string,
  newerLabel: string
): Promise<{
  visualChanges: string[];
  stableFeatures: string[];
  lightingOrAngleNote: string;
  summary: string;
}> {
  const ai = getAiClient();
  const older = parseDataUrl(olderImageDataUrl);
  const newer = parseDataUrl(newerImageDataUrl);

  const prompt = `Bạn là hệ thống đối chiếu ảnh bàn tay theo thời gian (Huyền Ảnh) của MỆNH VĂN.
Ảnh 1 (${olderLabel}) là ảnh cũ hơn. Ảnh 2 (${newerLabel}) là ảnh mới hơn.
Hãy so sánh CHỈ những thay đổi có thể quan sát trực quan (độ rõ vân phụ, sắc thái da, góc chụp, ánh sáng, độ sâu tương đối của nếp gấp).
QUAN TRỌNG: Không tuyên bố đường chỉ tay thay đổi chứng minh vận mệnh hay tương lai thay đổi. Chỉ mô tả khách quan bằng tiếng Việt.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: {
      parts: [
        { inlineData: { mimeType: older.mimeType, data: older.data } },
        { inlineData: { mimeType: newer.mimeType, data: newer.data } },
        { text: prompt },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          visualChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
          stableFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
          lightingOrAngleNote: { type: Type.STRING },
          summary: { type: Type.STRING },
        },
        required: ['visualChanges', 'stableFeatures', 'lightingOrAngleNote', 'summary'],
      },
    },
  });

  return JSON.parse(response.text || '{}');
}

export async function chatWithHuyenDam(params: {
  message: string;
  history: ChatMessage[];
  analysisContext?: PalmAnalysisRecord | null;
  attachedImageDataUrl?: string;
}): Promise<string> {
  const ai = getAiClient();

  const contextDigest = params.analysisContext
    ? {
        title: params.analysisContext.title,
        dominantHand: params.analysisContext.dominantHand,
        leftHand: params.analysisContext.leftHand
          ? {
              summary: params.analysisContext.leftHand.summaryObservation,
              fiveElements: params.analysisContext.leftHand.fiveElements,
              lines: params.analysisContext.leftHand.lines.map((l) => ({
                name: l.name,
                detected: l.detected,
                confidence: l.confidence,
                observations: l.observations,
                traditionalInterpretation: l.traditionalInterpretation,
              })),
              mounts: params.analysisContext.leftHand.mounts.map((m) => ({
                name: m.name,
                prominence: m.prominence,
                observation: m.observation,
              })),
            }
          : null,
        rightHand: params.analysisContext.rightHand
          ? {
              summary: params.analysisContext.rightHand.summaryObservation,
              fiveElements: params.analysisContext.rightHand.fiveElements,
              lines: params.analysisContext.rightHand.lines.map((l) => ({
                name: l.name,
                detected: l.detected,
                confidence: l.confidence,
                observations: l.observations,
                traditionalInterpretation: l.traditionalInterpretation,
              })),
              mounts: params.analysisContext.rightHand.mounts.map((m) => ({
                name: m.name,
                prominence: m.prominence,
                observation: m.observation,
              })),
            }
          : null,
        comparison: params.analysisContext.comparison || null,
      }
    : null;

  const systemInstruction = `Bạn là "HUYỀN ĐÀM – AI LUẬN GIẢI", trợ lý nghiên cứu và giải thích kiến thức nhân tướng học bàn tay của nền tảng MỆNH VĂN – 玄掌.

NGUYÊN TẮC TRẢ LỜI:
1. Ngôn ngữ: Tiếng Việt chuẩn mực, uyên bác nhưng gần gũi, sang trọng, điềm tĩnh.
2. Dựa trên dữ liệu thực tế: Khi người dùng đã có hồ sơ phân tích bên dưới, hãy trích dẫn CHÍNH XÁC những gì AI quan sát được trên tay trái/tay phải của họ (độ rõ, hình dáng, nhánh phụ, mức độ tin cậy) trước khi đưa ra diễn giải truyền thống. Tuyệt đối không trả lời chung chung nếu đã có dữ liệu.
3. Nếu một đường chưa đủ dữ liệu hoặc chưa tải ảnh, nói rõ điều đó và mời người dùng tải ảnh hoặc chụp rõ hơn.
4. Phân biệt rõ "Đặc điểm quan sát từ ảnh" và "Góc nhìn nhân tướng học truyền thống". Không phán bừa vận mệnh, sinh tử hay tuyên bố mê tín.

HỒ SƠ BÀN TAY HIỆN TẠI CỦA NGƯỜI DÙNG:
${contextDigest ? JSON.stringify(contextDigest) : 'Người dùng chưa tải lên phân tích bàn tay trong phiên này.'}`;

  const recentHistory = params.history.slice(-8).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const currentParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.attachedImageDataUrl) {
    const img = parseDataUrl(params.attachedImageDataUrl);
    currentParts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
  }
  currentParts.push({ text: params.message });

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: [
      ...recentHistory,
      { role: 'user', parts: currentParts },
    ],
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return (response.text || '').trim();
}

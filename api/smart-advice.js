import { GoogleGenAI, Type } from '@google/genai';

const CANDIDATE_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

function getSanitizedGeminiApiKey() {
  const raw =
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    '';
  const cleaned = String(raw).trim().replace(/^["']|["']$/g, '');
  if (!cleaned || cleaned === 'MY_GEMINI_API_KEY') {
    return '';
  }
  return cleaned;
}

const FALLBACK_ADVICE = {
  overallAssessment:
    'Bạn đã nắm được nền tảng kiến thức trọng tâm. Hãy tiếp tục củng cố các chuyên đề thường gây nhầm lẫn về mốc thời gian, so sánh chiến lược và các câu hỏi Vận dụng trong Đề cương Chuyên đề 6 (Hồ Chí Minh).',
  priorityScore: '8.5+',
  recommendedTopics: [
    {
      topicName: 'Hồ Chí Minh trong lịch sử Việt Nam (Chuyên đề 6)',
      reason: 'Trọng tâm ôn tập HSG & thi THPT với nhiều câu hỏi Thông hiểu – Vận dụng.',
      urgency: 'Ưu tiên cao',
    },
    {
      topicName: 'Cuộc kháng chiến chống Mỹ, cứu nước (1954 - 1975)',
      reason: 'Hay xuất hiện câu hỏi phân biệt các chiến lược chiến tranh và thắng lợi bước ngoặt.',
      urgency: 'Cần củng cố',
    },
  ],
  quickRecapCards: [
    {
      title: 'Hành trình cứu nước & Sáng lập Đảng (1911–1930)',
      timeline: '5/6/1911 ➔ 7/1920 ➔ 12/1920 ➔ Đầu 1930',
      keyTakeaways: [
        '5/6/1911: Ra đi tìm đường cứu nước tại Bến Nhà Rồng, hướng sang phương Tây.',
        '7/1920: Đọc Sơ thảo Luận cương của Lê-nin, tìm thấy con đường cách mạng vô sản.',
        '12/1920: Dự Đại hội Tua, trở thành người cộng sản Việt Nam đầu tiên.',
        'Đầu 1930: Sáng lập Đảng Cộng sản Việt Nam, soạn Cương lĩnh chính trị đầu tiên.',
      ],
      examTrapsToAvoid: 'Không nhầm mốc 7/1920 (tìm đường cứu nước) với mốc 12/1920 (trở thành người cộng sản).',
    },
    {
      title: 'Chiến lược chiến tranh của Mỹ (1961–1973)',
      timeline: '1961–1965 ➔ 1965–1968 ➔ 1969–1973',
      keyTakeaways: [
        'Chiến tranh đặc biệt: Quân đội Sài Gòn nòng cốt + cố vấn Mỹ + Ấp chiến lược.',
        'Chiến tranh cục bộ: Quân viễn chinh Mỹ nòng cốt + 2 gọng kìm Tìm diệt & Bình định.',
        'Việt Nam hóa chiến tranh: Quân đội Sài Gòn nòng cốt + hỏa lực Mỹ.',
      ],
      examTrapsToAvoid: 'Phân biệt rõ Hiệp định Giơ-ne-vơ 1954 (tập kết qua vĩ tuyến 17) với Pa-ri 1973 (Mỹ rút quân, lực lượng ta giữ nguyên tại chỗ).',
    },
  ],
  actionPlan: [
    'Đọc kỹ Phần I và Phần II của Đề cương HSG Chuyên đề 6: Hồ Chí Minh trên app.',
    'Luyện thêm câu hỏi trắc nghiệm Đúng/Sai dạng tư liệu mỗi ngày để tránh bẫy từ ngữ tuyệt đối.',
    'Tập lập dàn ý nhanh 3 phần cho các câu hỏi so sánh và đánh giá vai trò lịch sử.',
  ],
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { resultsSummary = [] } = req.body || {};
  const apiKey = getSanitizedGeminiApiKey();

  if (!apiKey) {
    return res.status(200).json({
      success: true,
      advice: FALLBACK_ADVICE,
    });
  }

  const prompt = `Dựa trên lịch sử làm bài và các câu hỏi học sinh làm sai môn Lịch sử THPT:
${JSON.stringify(resultsSummary, null, 2)}

Hãy đóng vai trò Trợ lý Học tập cá nhân hoá Lịch sử THPT (bám sát SGK Lịch sử 12 Kết nối tri thức & Đề cương HSG Chuyên đề 6: Hồ Chí Minh):
1. Phân tích điểm mạnh và lỗ hổng kiến thức hiện tại (overallAssessment).
2. Liệt kê 2 - 3 chủ đề trọng tâm cần ôn lại ngay (recommendedTopics).
3. Cung cấp "Sổ tay ôn tập cấp tốc" (quickRecapCards) chính xác kiến thức SGK & tài liệu nguồn.
4. Kế hoạch hành động tuần tới (actionPlan).`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction:
            'Bạn là trợ lý chiến lược ôn thi tốt nghiệp THPT môn Lịch sử. Giọng điệu thân thiện, súc tích, không bịa kiến thức. Trả về JSON đúng schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallAssessment: { type: Type.STRING },
              priorityScore: { type: Type.STRING },
              recommendedTopics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topicName: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    urgency: { type: Type.STRING },
                  },
                  required: ['topicName', 'reason'],
                },
              },
              quickRecapCards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    timeline: { type: Type.STRING },
                    keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
                    examTrapsToAvoid: { type: Type.STRING },
                  },
                  required: ['title', 'keyTakeaways'],
                },
              },
              actionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['overallAssessment', 'recommendedTopics', 'quickRecapCards', 'actionPlan'],
          },
        },
      });
      const text = response?.text;
      if (text) {
        const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(clean);
        return res.status(200).json({ success: true, advice: parsed });
      }
    } catch (e) {
      console.warn(`[Smart Advice] ${modelName} fail:`, e?.message);
    }
  }

  return res.status(200).json({
    success: true,
    advice: FALLBACK_ADVICE,
  });
}

import { GoogleGenAI, Type } from '@google/genai';
import { buildDocumentContextForPrompt } from './hoChiMinhKnowledge.js';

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

const FALLBACK_BANK_MULTIPLE_CHOICE = [
  {
    id: 'mc-fb-hcm-1',
    type: 'multiple_choice',
    topic: 'Hồ Chí Minh trong lịch sử Việt Nam (Chuyên đề 6)',
    grade: '12',
    difficulty: 'medium',
    question: 'Sự kiện nào đánh dấu Nguyễn Ái Quốc tìm thấy con đường cứu nước đúng đắn cho dân tộc Việt Nam — con đường cách mạng vô sản?',
    options: [
      'Gửi Bản Yêu sách của nhân dân An Nam tới Hội nghị Véc-xai (6/1919)',
      'Đọc Sơ thảo lần thứ nhất Luận cương về vấn đề dân tộc và vấn đề thuộc địa của Lê-nin (7/1920)',
      'Tham gia sáng lập Hội Liên hiệp thuộc địa tại Pa-ri (1921)',
      'Thành lập Hội Việt Nam Cách mạng Thanh niên ở Quảng Châu (6/1925)',
    ],
    correctAnswer: 1,
    explanation: 'Tháng 7/1920, khi đọc Luận cương của V.I. Lê-nin trên báo Nhân đạo, Nguyễn Ái Quốc tìm thấy con đường cứu nước theo khuynh hướng cách mạng vô sản.',
    historicalTip: '7/1920: Tìm thấy con đường cứu nước ➔ 12/1920 (Đại hội Tua): Trở thành người cộng sản Việt Nam đầu tiên.',
  },
  {
    id: 'mc-fb-1',
    type: 'multiple_choice',
    topic: 'Cách mạng tháng Tám năm 1945 & Khai sinh nước VNDCCH',
    grade: '12',
    difficulty: 'medium',
    question: 'Hội nghị lần thứ 8 Ban Chấp hành Trung ương Đảng Cộng sản Đông Dương (tháng 5/1941) đã xác định nhiệm vụ trọng tâm hàng đầu của cách mạng Việt Nam là gì?',
    options: [
      'Giải phóng dân tộc',
      'Cách mạng ruộng đất',
      'Đòi tự do, dân sinh, dân chủ',
      'Đánh đổ phong kiến tay sai',
    ],
    correctAnswer: 0,
    explanation: 'Hội nghị Trung ương 8 (5/1941) do lãnh tụ Nguyễn Ái Quốc chủ trì tại Pác Bó (Cao Bằng) đã quyết định đặt nhiệm vụ giải phóng dân tộc lên trên hết, trước hết, tạm gác khẩu hiệu tịch thu ruộng đất.',
    historicalTip: 'Mẹo nhớ: Từ Hội nghị TƯ 6 (1939) đến TƯ 8 (1941), ngọn cờ giải phóng dân tộc được giương cao nhất.',
  },
  {
    id: 'mc-fb-2',
    type: 'multiple_choice',
    topic: 'Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)',
    grade: '12',
    difficulty: 'medium',
    question: 'Chiến thắng nào của quân và dân ta đã làm phá sản hoàn toàn Kế hoạch Nava của thực dân Pháp và can thiệp Mỹ?',
    options: [
      'Chiến dịch Việt Bắc thu - đông 1947',
      'Chiến dịch Biên giới thu - đông 1950',
      'Cuộc Tiến công chiến lược Đông - Xuân 1953 - 1954',
      'Chiến dịch lịch sử Điện Biên Phủ năm 1954',
    ],
    correctAnswer: 3,
    explanation: 'Chiến thắng lịch sử Điện Biên Phủ (7/5/1954) đập tan tập đoàn cứ điểm mạnh nhất Đông Dương của Pháp, làm phá sản hoàn toàn Kế hoạch Nava, buộc Pháp ký Hiệp định Giơ-ne-vơ 1954.',
    historicalTip: 'Việt Bắc 1947 (phá đánh nhanh thắng nhanh) ➔ Biên giới 1950 (giành quyền chủ động) ➔ Điện Biên Phủ 1954 (đòn quyết định xoay chuyển cục diện).',
  },
  {
    id: 'mc-fb-3',
    type: 'multiple_choice',
    topic: 'Cuộc kháng chiến chống Mỹ, cứu nước (1954 - 1975)',
    grade: '12',
    difficulty: 'hard',
    question: 'Điểm giống nhau cơ bản giữa chiến lược "Chiến tranh đặc biệt" (1961 - 1965) và "Chiến tranh cục bộ" (1965 - 1968) của Mỹ ở miền Nam là gì?',
    options: [
      'Đều lấy lực lượng quân viễn chinh Mỹ giữ vai trò nòng cốt trực tiếp tác chiến',
      'Đều là các hình thức chiến tranh xâm lược thực dân mới, nằm trong chiến lược toàn cầu của Mỹ',
      'Đều được tiến hành sau thất bại của chiến lược "Việt Nam hóa chiến tranh"',
      'Đều sử dụng không quân tập kích miền Bắc bằng pháo đài bay B-52',
    ],
    correctAnswer: 1,
    explanation: 'Cả hai chiến lược đều là loại hình chiến tranh xâm lược thực dân mới của đế quốc Mỹ nhằm biến miền Nam Việt Nam thành thuộc địa kiểu mới và căn cứ quân sự.',
    historicalTip: 'Phân biệt lực lượng: Đặc biệt = Quân đội Sài Gòn; Cục bộ = Quân viễn chinh Mỹ làm nòng cốt.',
  },
  {
    id: 'mc-fb-4',
    type: 'multiple_choice',
    topic: 'Trật tự thế giới hai cực Ianta & Chiến tranh Lạnh (1945 - 1991)',
    grade: '12',
    difficulty: 'medium',
    question: 'Theo thỏa thuận của Hội nghị I-an-ta (2/1945), phạm vi ảnh hưởng ở Đông Âu thuộc về quốc gia nào?',
    options: ['Mỹ', 'Liên Xô', 'Anh', 'Pháp'],
    correctAnswer: 1,
    explanation: 'Hội nghị I-an-ta (tháng 2/1945) thỏa thuận: Đông Âu thuộc phạm vi ảnh hưởng của Liên Xô; Tây Âu thuộc phạm vi ảnh hưởng của Mỹ, Anh và Pháp.',
    historicalTip: 'Mẹo nhớ: Đông Âu, Bắc Triều Tiên = Liên Xô; Tây Âu, Nam Triều Tiên, Nhật Bản = Mỹ.',
  },
];

const FALLBACK_BANK_TRUE_FALSE = [
  {
    id: 'tf-fb-hcm',
    type: 'true_false',
    topic: 'Hồ Chí Minh trong lịch sử Việt Nam (Chuyên đề 6)',
    grade: '12',
    difficulty: 'medium',
    passage: `Tháng 7-1920, Nguyễn Ái Quốc đọc Sơ thảo lần thứ nhất những luận cương về vấn đề dân tộc và vấn đề thuộc địa của V.I. Lê-nin đăng trên báo Nhân đạo. Người xúc động thốt lên: "Hỡi đồng bào bị đọa đày đau khổ! Đây là cái cần thiết cho chúng ta, đây là con đường giải phóng chúng ta!". Đến tháng 12-1920, tại Đại hội lần thứ XVIII của Đảng Xã hội Pháp ở Tua, Người bỏ phiếu tán thành gia nhập Quốc tế Cộng sản và tham gia sáng lập Đảng Cộng sản Pháp.`,
    leadIn: 'Đọc đoạn tư liệu trên và xác định tính Đúng/Sai của các mệnh đề sau:',
    statements: [
      {
        id: 's-hcm-1',
        text: 'Tháng 7-1920, Nguyễn Ái Quốc đã tìm thấy con đường cứu nước đúng đắn cho dân tộc Việt Nam — con đường cách mạng vô sản.',
        isCorrect: true,
        explanation: 'Đúng theo Đề cương Chuyên đề 6 (Phần I – Bài 15 & Bài 16).',
      },
      {
        id: 's-hcm-2',
        text: 'Ngay khi đọc Luận cương của Lê-nin vào tháng 7-1920, Nguyễn Ái Quốc đã chính thức tham gia sáng lập Đảng Cộng sản Pháp.',
        isCorrect: false,
        explanation: 'Sai. Việc tham gia sáng lập Đảng Cộng sản Pháp diễn ra tại Đại hội Tua vào tháng 12-1920.',
      },
      {
        id: 's-hcm-3',
        text: 'Đại hội Tua (12-1920) đánh dấu bước ngoặt chuyển biến tư tưởng của Nguyễn Ái Quốc từ người yêu nước trở thành chiến sĩ cộng sản Việt Nam đầu tiên.',
        isCorrect: true,
        explanation: 'Đúng. Người chuyển từ chủ nghĩa yêu nước đến chủ nghĩa Mác – Lê-nin.',
      },
      {
        id: 's-hcm-4',
        text: 'Các hoạt động năm 1920 của Nguyễn Ái Quốc diễn ra tại Quảng Châu (Trung Quốc).',
        isCorrect: false,
        explanation: 'Sai. Năm 1920, Nguyễn Ái Quốc hoạt động tại Pháp (Pa-ri và thành phố Tua).',
      },
    ],
    overallExplanation: 'Năm 1920 là năm bước ngoặt trong hành trình tìm đường cứu nước của Hồ Chí Minh (7/1920 tìm thấy con đường, 12/1920 trở thành người cộng sản).',
  },
  {
    id: 'tf-fb-1',
    type: 'true_false',
    topic: 'Cách mạng tháng Tám năm 1945 & Khai sinh nước VNDCCH',
    grade: '12',
    difficulty: 'medium',
    passage: `Ngày 2-9-1945, tại Quảng trường Ba Đình (Hà Nội), Chủ tịch Hồ Chí Minh thay mặt Chính phủ lâm thời đọc bản Tuyên ngôn Độc lập, trịnh trọng tuyên bố trước quốc dân và thế giới: "Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thật đã thành một nước tự do độc lập. Toàn thể dân tộc Việt Nam quyết đem tất cả tinh thần và lực lượng, tính mạng và của cải để giữ vững quyền tự do, độc lập ấy".`,
    leadIn: 'Đọc đoạn trích trên và vận dụng kiến thức lịch sử, hãy xác định các mệnh đề dưới đây là Đúng hay Sai:',
    statements: [
      {
        id: 's-fb-1',
        text: 'Tuyên ngôn Độc lập ngày 2-9-1945 tuyên bố chấm dứt hoàn toàn chế độ thực dân Pháp, phát xít Nhật và chế độ phong kiến ở Việt Nam.',
        isCorrect: true,
        explanation: 'Đúng theo nội dung Tuyên ngôn Độc lập.',
      },
      {
        id: 's-fb-2',
        text: 'Bản Tuyên ngôn Độc lập được công bố khi quân Đồng minh đã tiến vào giải giáp quân Nhật trên khắp cả nước.',
        isCorrect: false,
        explanation: 'Sai. Quân Đồng minh vào sau ngày 2-9-1945.',
      },
      {
        id: 's-fb-3',
        text: 'Đoạn trích thể hiện tinh thần quyết tâm bảo vệ vững chắc nền độc lập, tự do của toàn thể dân tộc Việt Nam.',
        isCorrect: true,
        explanation: 'Đúng.',
      },
      {
        id: 's-fb-4',
        text: 'Tuyên ngôn Độc lập chỉ có giá trị pháp lý nội bộ, không có ý nghĩa quốc tế.',
        isCorrect: false,
        explanation: 'Sai. Tuyên ngôn có ý nghĩa quốc tế sâu sắc.',
      },
    ],
    overallExplanation: 'Tuyên ngôn Độc lập (2/9/1945) là văn kiện khai sinh ra nước Việt Nam Dân chủ Cộng hòa.',
  },
];

const FALLBACK_BANK_ESSAY = [
  {
    id: 'es-fb-hcm-1',
    type: 'essay',
    topic: 'Hồ Chí Minh trong lịch sử Việt Nam (Chuyên đề 6 – Đề cương HSG)',
    question: 'Phân tích nguyên tắc "Dĩ bất biến, ứng vạn biến" trong hoạt động đối ngoại của Chủ tịch Hồ Chí Minh (1945 – 1946) và liên hệ với đường lối "ngoại giao cây tre Việt Nam" hiện nay.',
    keyPoints: [
      'Bối cảnh "ngàn cân treo sợi tóc" sau Cách mạng tháng Tám 1945: thù trong giặc ngoài, đặc biệt Tưởng ở Bắc vĩ tuyến 16 và Pháp ở Nam vĩ tuyến 16.',
      '"Bất biến" là mục tiêu chiến lược cốt lõi: độc lập dân tộc, chủ quyền, thống nhất và toàn vẹn lãnh thổ.',
      '"Vạn biến" là sách lược mềm dẻo, linh hoạt: lúc đầu hòa Tưởng đánh Pháp, sau ký Hiệp định Sơ bộ (6/3/1946) và Tạm ước (14/9/1946) để đuổi quân Tưởng, tranh thủ thời gian chuẩn bị kháng chiến.',
      'Liên hệ "ngoại giao cây tre Việt Nam": gốc vững (kiên định độc lập tự chủ, lợi ích quốc gia), thân chắc, cành uyển chuyển (đa phương hóa, đa dạng hóa, hợp tác linh hoạt).',
    ],
    rubric: 'Thang điểm 10 (theo Đề cương HSG Chuyên đề 6 – Hà Nội & Đà Nẵng): Giải thích "Dĩ bất biến, ứng vạn biến" (2.0đ); Bối cảnh & thực tiễn vận dụng 1945–1946 (4.0đ); Ý nghĩa & bài học (1.5đ); Liên hệ ngoại giao cây tre Việt Nam hiện nay (2.5đ).',
    guideNote: 'Bám sát Phần II.B Câu 11, Đề Hà Nội Bảng B Câu 7 và Đề Đà Nẵng Câu 5 trong Đề cương Chuyên đề 6.',
    suggestedAnswer: `1. Nội hàm "Dĩ bất biến, ứng vạn biến":\n- "Bất biến" là cái không thay đổi: độc lập dân tộc, chủ quyền quốc gia và tự do hạnh phúc của nhân dân.\n- "Vạn biến" là sự linh hoạt, mềm dẻo về phương pháp, sách lược tùy thuộc vào tương quan lực lượng và tình hình cụ thể.\n\n2. Vận dụng giai đoạn 1945 – 1946:\n- Trước 6/3/1946: Hòa hoãn với quân Trung Hoa Dân quốc để tập trung đánh Pháp ở Nam Bộ.\n- Từ 6/3/1946: Khi Pháp - Tưởng ký Hiệp ước Hoa – Pháp, ta chọn giải pháp "hòa để tiến", ký Hiệp định Sơ bộ (6/3/1946) và Tạm ước (14/9/1946) nhằm đẩy nhanh 20 vạn quân Tưởng về nước và kéo dài hòa bình chuẩn bị lực lượng cho cuộc kháng chiến toàn quốc.\n\n3. Liên hệ "Ngoại giao cây tre Việt Nam":\n- Kế thừa tư tưởng Hồ Chí Minh: Gốc vững (kiên định độc lập, tự chủ, lợi ích quốc gia - dân tộc), thân chắc (bản lĩnh), cành uyển chuyển (linh hoạt, khôn khéo, đa phương hóa, đa dạng hóa quan hệ quốc tế).`,
  },
];

function getFilteredFallback(questionType, count = 5, topic = '', keyword = '') {
  const reqCount = Math.min(Math.max(Number(count) || 1, 1), 10);
  const queryText = `${topic} ${keyword}`.toLowerCase();
  const isHcm =
    queryText.includes('hồ chí minh') ||
    queryText.includes('chuyên đề 6') ||
    queryText.includes('chủ đề 6') ||
    queryText.includes('hsg');

  if (questionType === 'multiple_choice') {
    const bank = isHcm
      ? FALLBACK_BANK_MULTIPLE_CHOICE
      : FALLBACK_BANK_MULTIPLE_CHOICE.slice(1).concat(FALLBACK_BANK_MULTIPLE_CHOICE.slice(0, 1));
    return bank.slice(0, reqCount);
  }
  if (questionType === 'true_false') {
    return FALLBACK_BANK_TRUE_FALSE.slice(0, reqCount);
  }
  return FALLBACK_BANK_ESSAY.slice(0, reqCount);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const body = req.body || {};
  const {
    topic = 'Tổng hợp Lịch sử THPT',
    questionType = 'multiple_choice',
    difficulty = 'medium',
    count = 5,
    grade = '12',
    keyword = '',
    essayStyle = 'phan-tich',
  } = body;

  const requestedCount = Math.min(Math.max(Number(count) || 1, 1), 10);
  const apiKey = getSanitizedGeminiApiKey();

  if (!apiKey) {
    const fallbackList = getFilteredFallback(questionType, requestedCount, topic, keyword);
    return res.status(200).json({
      success: true,
      questions: fallbackList,
    });
  }

  const docContext = buildDocumentContextForPrompt(`${topic} ${keyword}`, 9500);
  const groundingBlock = docContext
    ? `\n\nNGUỒN TÀI LIỆU ĐÃ TẢI LÊN ỨNG DỤNG (ƯU TIÊN TUYỆT ĐỐI, KHÔNG BỊA KIẾN THỨC):\n${docContext}\nYêu cầu bắt buộc: Dữ kiện, mốc thời gian, nhân vật, trích dẫn và biểu điểm phải bám sát tài liệu trên và SGK Lịch sử 12 Kết nối tri thức.`
    : '';

  let prompt = '';
  let responseSchema = null;

  if (questionType === 'multiple_choice') {
    prompt = `Bạn là chuyên gia khảo thí Lịch sử THPT Việt Nam (Chương trình GDPT mới 2018).
Hãy tạo ${requestedCount} câu hỏi trắc nghiệm 4 lựa chọn (A, B, C, D) cho chủ đề: "${topic}"${keyword ? ` (từ khóa: "${keyword}")` : ''}, Lớp ${grade}, độ khó: "${difficulty}".
Không bịa đặt sự kiện hoặc mốc thời gian không có trong SGK và tài liệu nguồn.${groundingBlock}`;

    responseSchema = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING },
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              topic: { type: Type.STRING },
              historicalTip: { type: Type.STRING },
            },
            required: ['question', 'options', 'correctAnswer', 'explanation'],
          },
        },
      },
      required: ['questions'],
    };
  } else if (questionType === 'true_false') {
    prompt = `Bạn là chuyên gia khảo thí Lịch sử THPT Việt Nam (cấu trúc trắc nghiệm Đúng/Sai dạng đoạn tư liệu theo chuẩn Bộ GD&ĐT).
Hãy tạo ${requestedCount} câu hỏi Đúng/Sai cho chủ đề: "${topic}"${keyword ? ` (từ khóa: "${keyword}")` : ''}, Lớp ${grade}, độ khó: "${difficulty}".
Mỗi câu gồm passage (tư liệu lịch sử xác thực từ SGK hoặc tài liệu nguồn, không tự bịa), leadIn, 4 mệnh đề statements (text, isCorrect, explanation) và overallExplanation.${groundingBlock}`;

    responseSchema = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING },
              topic: { type: Type.STRING },
              passage: { type: Type.STRING },
              leadIn: { type: Type.STRING },
              statements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    text: { type: Type.STRING },
                    isCorrect: { type: Type.BOOLEAN },
                    explanation: { type: Type.STRING },
                  },
                  required: ['text', 'isCorrect', 'explanation'],
                },
              },
              overallExplanation: { type: Type.STRING },
            },
            required: ['passage', 'statements', 'overallExplanation'],
          },
        },
      },
      required: ['questions'],
    };
  } else {
    prompt = `Bạn là giáo viên Lịch sử THPT Quốc gia. Hãy tạo ${requestedCount} câu hỏi tự luận theo phong cách "${essayStyle}", chủ đề: "${topic}", từ khóa: "${keyword || 'Lịch sử 12'}", độ khó: "${difficulty}".
Mỗi câu gồm question, keyPoints (4-6 luận điểm chính xác), rubric (biểu điểm thang 10), guideNote và suggestedAnswer bám sát tài liệu nguồn và SGK, không bịa đặt.${groundingBlock}`;

    responseSchema = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING },
              topic: { type: Type.STRING },
              question: { type: Type.STRING },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              rubric: { type: Type.STRING },
              guideNote: { type: Type.STRING },
              suggestedAnswer: { type: Type.STRING },
            },
            required: ['question', 'suggestedAnswer', 'keyPoints', 'rubric', 'guideNote'],
          },
        },
      },
      required: ['questions'],
    };
  }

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
            'Bạn là trợ lý khảo thí chuyên môn Lịch sử THPT Việt Nam. Tuyệt đối bám sát tài liệu nguồn đã gửi trên ứng dụng và SGK Lịch sử 12, không bịa kiến thức. Trả về JSON đúng schema.',
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      const text = response?.text;

      if (text) {
        const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          const finalQuestions = parsed.questions.map((q, idx) => ({
            ...q,
            id: q.id || `gen-${Date.now()}-${idx}`,
            type: questionType,
            topic: q.topic || topic,
          }));
          return res.status(200).json({ success: true, questions: finalQuestions });
        }
      }
    } catch (err) {
      console.warn(`[Generate Questions] Model ${modelName} issue:`, err?.message || err);
    }
  }

  const fallbackList = getFilteredFallback(questionType, requestedCount, topic, keyword);
  return res.status(200).json({
    success: true,
    questions: fallbackList,
  });
}

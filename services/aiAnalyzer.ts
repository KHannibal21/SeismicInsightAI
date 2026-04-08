// services/aiAnalyzer.ts
import { AnalysisInput, AnalysisResult } from '@/types';

// ==================== КОНФИГУРАЦИЯ МОДЕЛЕЙ GEMINI ====================
const GEMINI_MODELS = [
  'gemini-3.1-pro',
  'gemini-3-flash',
  'gemini-3.1-flash-lite-preview',
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.1-flash-live-preview',
  'gemini-2.0-flash',
  'gemini-2.0-flash-001',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash-lite-001',
] as const;

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Локальный расчёт индекса риска */
function calculateRiskScore(input: AnalysisInput): number {
  const { magnitude, depth, distance, soilType, buildingType } = input;
  let score = 0;

  // Магнитуда
  if (magnitude >= 7.0) score += 50;
  else if (magnitude >= 6.0) score += 35;
  else if (magnitude >= 5.0) score += 20;
  else if (magnitude >= 4.0) score += 10;

  // Глубина
  if (depth <= 20) score += 30;
  else if (depth <= 70) score += 15;

  // Расстояние
  if (distance <= 30) score += 20;
  else if (distance <= 100) score += 10;

  // Тип грунта
  if (soilType === 'clay' || soilType === 'sand') {
    score = Math.floor(score * 1.2);
  }

  // Тип здания
  if (buildingType === 'highrise') {
    score = Math.floor(score * 1.3);
  } else if (buildingType === 'industrial') {
    score = Math.floor(score * 1.1);
  } else if (buildingType === 'house') {
    score = Math.floor(score * 0.9);
  }

  return Math.min(score, 100);
}

/** Определение уровня риска по баллу */
function getRiskLevel(score: number): 'low' | 'medium' | 'high' {
  if (score >= 80) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

/** Генерация аналитической сводки (что означают параметры) */
function generateAnalysisSummary(input: AnalysisInput, score: number, level: string): string {
  const { magnitude, depth, distance, soilType, buildingType } = input;

  const soilName =
    soilType === 'rock' ? 'скала' :
    soilType === 'sand' ? 'құм' : 'саз';

  const buildingName =
    buildingType === 'highrise' ? 'көпқабатты үй' :
    buildingType === 'lowrise' ? 'аз қабатты үй' :
    buildingType === 'house' ? 'жеке үй' : 'өнеркәсіп ғимараты';

  let intensity = '';
  if (distance <= 30) intensity = 'күшті тербелістер';
  else if (distance <= 100) intensity = 'айтарлықтай тербелістер';
  else intensity = 'әлсіз тербелістер';

  const depthDesc = depth <= 20 ? 'таяз' : depth <= 70 ? 'орташа' : 'терең';

  const levelText =
    level === 'high' ? 'жоғары' :
    level === 'medium' ? 'орташа' : 'төмен';

  return `${magnitude} магнитудалы жер сілкінісі ${depth} км ${depthDesc} тереңдікте. ` +
    `Эпицентрден ${distance} км қашықтықта ${intensity} сезіледі. ` +
    `${soilName} топырақ және ${buildingName} үшін қауіп деңгейі – ${levelText} (${score}/100).`;
}

/** Генерация конкретных рекомендаций по действиям */
function generateRecommendation(input: AnalysisInput, level: string): string {
  const { buildingType } = input;

  const buildingSpecific =
    buildingType === 'highrise'
      ? 'Жоғары қабаттарда болсаңыз, лифтіні пайдаланбаңыз, берік баспалдақпен төмен түсіңіз.'
      : buildingType === 'house'
      ? 'Жеке үйде болсаңыз, аулаға шығыңыз, бірақ ғимараттан алыс тұрыңыз.'
      : 'Ғимарат ішінде берік үстел астына жасырыныңыз.';

  switch (level) {
    case 'high':
      return `Дереу әрекет етіңіз! ${buildingSpecific} Терезелерден, ауыр жиһаздардан алыс тұрыңыз. Газ бен электр құралдарын өшіріңіз. Сілкініс басылғанша берік жерде болыңыз.`;
    case 'medium':
      return `Сақтық шараларын қолданыңыз. ${buildingSpecific} Ауыр заттардың құлау қаупі бар, олардан алыс тұрыңыз. Жағдайды бақылаңыз, қажет болса қауіпсіз жерге өтіңіз.`;
    default:
      return `Қауіп төмен, бірақ дайын болыңыз. Төтенше жағдай қобдишасын тексеріңіз. Отбасы мүшелерімен іс-қимыл жоспарын талқылаңыз.`;
  }
}

/** Полный локальный анализ (имитация ИИ) */
function calculateRiskLocally(input: AnalysisInput): Omit<AnalysisResult, 'timestamp' | 'input'> {
  const riskScore = calculateRiskScore(input);
  const riskLevel = getRiskLevel(riskScore);
  const analysisSummaryKz = generateAnalysisSummary(input, riskScore, riskLevel);
  const recommendationKz = generateRecommendation(input, riskLevel);

  return { riskLevel, riskScore, analysisSummaryKz, recommendationKz };
}

// ==================== ИНТЕГРАЦИЯ С GEMINI ====================

/** Формирование промпта для Gemini (на казахском) */
function buildPrompt(input: AnalysisInput): string {
  const soilName =
    input.soilType === 'rock' ? 'Скала' :
    input.soilType === 'sand' ? 'Құм' : 'Саз';

  const buildingName =
    input.buildingType === 'highrise' ? 'Көпқабатты үй' :
    input.buildingType === 'lowrise' ? 'Аз қабатты үй' :
    input.buildingType === 'house' ? 'Жеке үй' : 'Өнеркәсіп ғимараты';

  return `
Сен сейсмология саласындағы сарапшы жүйесің. Төмендегі деректерге сүйене отырып, жер сілкінісі қаупін бағала және екі түрлі мәтін құрастыр:
1. **analysisSummaryKz** – аналитикалық қорытынды: магнитуда, тереңдік, қашықтық, топырақ және ғимарат түріне негізделген жағдайдың сипаттамасы (қазақ тілінде, 2-3 сөйлем).
2. **recommendationKz** – нақты ұсыныстар: пайдаланушыға қауіпсіздік шаралары туралы кеңес (қазақ тілінде, 2-4 сөйлем).

Кіріс деректері:
- Магнитудасы: ${input.magnitude} Mw
- Тереңдігі: ${input.depth} км
- Эпицентрге дейінгі қашықтық: ${input.distance} км
- Топырақ түрі: ${soilName}
- Ғимарат түрі: ${buildingName}

Жауапты ТЕК келесі JSON форматында қайтар, ешқандай қосымша мәтін қоспа:

{
  "riskLevel": "low" немесе "medium" немесе "high",
  "riskScore": 0 мен 100 аралығындағы бүтін сан,
  "analysisSummaryKz": "...",
  "recommendationKz": "..."
}
`;
}

/** Вызов конкретной модели Gemini */
async function callGeminiModel(
  model: string,
  apiKey: string,
  prompt: string
): Promise<Omit<AnalysisResult, 'timestamp' | 'input'>> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 512,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${model}): ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error(`Empty response from ${model}`);
  }

  // Парсинг JSON (с очисткой от markdown, если нужно)
  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch {
    const cleaned = text.replace(/```json\s*|\s*```/g, '').trim();
    parsed = JSON.parse(cleaned);
  }

  // Валидация полей
  if (!['low', 'medium', 'high'].includes(parsed.riskLevel)) {
    throw new Error('Invalid riskLevel');
  }
  if (typeof parsed.riskScore !== 'number' || parsed.riskScore < 0 || parsed.riskScore > 100) {
    throw new Error('Invalid riskScore');
  }
  if (typeof parsed.analysisSummaryKz !== 'string' || parsed.analysisSummaryKz.length < 5) {
    throw new Error('Invalid analysisSummaryKz');
  }
  if (typeof parsed.recommendationKz !== 'string' || parsed.recommendationKz.length < 5) {
    throw new Error('Invalid recommendationKz');
  }

  return {
    riskLevel: parsed.riskLevel as 'low' | 'medium' | 'high',
    riskScore: Math.round(parsed.riskScore),
    analysisSummaryKz: parsed.analysisSummaryKz.trim(),
    recommendationKz: parsed.recommendationKz.trim(),
  };
}

/** Попытка получить анализ через Gemini с последовательным перебором моделей */
async function analyzeWithGemini(input: AnalysisInput): Promise<Omit<AnalysisResult, 'timestamp' | 'input'>> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is missing in .env');
  }

  const prompt = buildPrompt(input);
  let lastError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    try {
      console.log(`[Gemini] Trying model: ${model}`);
      const result = await callGeminiModel(model, apiKey, prompt);
      console.log(`[Gemini] Success with model: ${model}`);
      return result;
    } catch (error) {
      console.warn(`[Gemini] Model ${model} failed:`, error);
      lastError = error as Error;
    }
  }

  throw new Error(`All Gemini models failed. Last error: ${lastError?.message}`);
}

// ==================== ОСНОВНАЯ ЭКСПОРТИРУЕМАЯ ФУНКЦИЯ ====================

/**
 * Основная функция анализа сейсмических данных.
 * Если есть ключ Gemini API – пытается использовать облачный ИИ с перебором моделей.
 * При любой ошибке или отсутствии ключа – автоматически переключается на локальный алгоритм.
 */
export async function analyzeSeismicData(input: AnalysisInput): Promise<AnalysisResult> {
  // Имитация задержки для плавности UI
  await delay(1800);

  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  let result: Omit<AnalysisResult, 'timestamp' | 'input'>;

  if (apiKey) {
    try {
      result = await analyzeWithGemini(input);
    } catch (error) {
      console.error('Gemini analysis failed, falling back to local algorithm:', error);
      result = calculateRiskLocally(input);
    }
  } else {
    console.log('No Gemini API key found, using local algorithm.');
    result = calculateRiskLocally(input);
  }

  return {
    ...result,
    timestamp: new Date().toISOString(),
    input,
  };
}
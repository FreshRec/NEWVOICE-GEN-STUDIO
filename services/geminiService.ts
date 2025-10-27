import { GoogleGenAI, Modality } from "@google/genai";
import { API_KEY } from '../config';

if (!API_KEY || API_KEY === 'ВАШ_API_КЛЮЧ_СЮДА') {
  throw new Error("API-ключ не найден. Пожалуйста, добавьте ваш ключ в файл config.ts");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const transcribeAudio = async (base64Data: string, mimeType: string, enableDiarization: boolean): Promise<string> => {
  try {
    const model = 'gemini-2.5-pro'; 

    const prompt = enableDiarization 
      ? "Транскрибируйте следующее аудио, определяя разных дикторов. Ответ должен содержать только транскрипцию с метками дикторов (например, Диктор 1, Диктор 2)."
      : "Транскрибируйте следующее аудио. Ответ должен содержать только транскрипцию.";

    const audioPart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };
    const textPart = {
      text: prompt,
    };

    const response = await ai.models.generateContent({
      model: model,
      contents: [{ parts: [textPart, audioPart] }],
    });

    const transcription = response.text;
    if (!transcription) {
      throw new Error("Не удалось получить транскрипцию от API.");
    }
    return transcription;
  } catch (error) {
    console.error("Ошибка при транскрибации:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
        throw new Error("Неверный API ключ. Пожалуйста, проверьте ваш API ключ в файле config.ts.");
    }
    throw new Error("Не удалось транскрибировать аудио. Пожалуйста, попробуйте еще раз.");
  }
};

export const rewriteText = async (text: string): Promise<string> => {
    if (!text.trim()) return '';
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: `Перепиши следующий текст, чтобы он стал более ясным, лаконичным и увлекательным. Не добавляй никакого вступления или заключения, просто верни переписанный текст. Вот текст: "${text}"`,
        });
        return response.text;
    } catch (error) {
        console.error("Ошибка при переписывании текста:", error);
        throw new Error("Не удалось переписать текст.");
    }
};

export const generatePoem = async (text: string): Promise<string> => {
    if (!text.trim()) return '';
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: `Ты талантливый поэт. Напиши красивое стихотворение, вдохновленное следующей строкой или идеей. Не добавляй никакого вступления или заключения, просто верни стихотворение. Вот строка: "${text}"`,
        });
        return response.text;
    } catch (error) {
        console.error("Ошибка при генерации стихотворения:", error);
        throw new Error("Не удалось сгенерировать стихотворение.");
    }
};

export const synthesizeSpeech = async (
  text: string, 
  voice: string, 
  mood: string,
  speakingRate: number,
  pitch: number
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Прочитай с ${mood} тоном: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
            // FIX: Moved speakingRate and pitch inside voiceConfig to fix the type error.
            speakingRate: speakingRate,
            pitch: pitch,
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("API не вернул аудио данные.");
    }
    return base64Audio;
  } catch (error) {
    console.error("Ошибка при синтезе речи:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
        throw new Error("Неверный API ключ. Пожалуйста, проверьте ваш API ключ в файле config.ts.");
    }
    throw new Error("Не удалось синтезировать речь. Пожалуйста, попробуйте еще раз.");
  }
};

export const synthesizeMultiSpeakerSpeech = async (
  text: string,
  speakers: { name: string; voice: string }[]
): Promise<string> => {
  if (speakers.length !== 2) {
    throw new Error("Для многоголосого синтеза требуется ровно 2 диктора.");
  }

  try {
    const speakerVoiceConfigs = speakers.map(speaker => ({
        speaker: speaker.name,
        voiceConfig: {
            prebuiltVoiceConfig: { voiceName: speaker.voice }
        }
    }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `TTS the following conversation: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: speakerVoiceConfigs
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("API не вернул аудио данные.");
    }
    return base64Audio;
  } catch (error) {
    console.error("Ошибка при многоголосом синтезе речи:", error);
    if (error instanceof Error && error.message.includes('API key not valid')) {
        throw new Error("Неверный API ключ. Пожалуйста, проверьте ваш API ключ в файле config.ts.");
    }
    throw new Error("Не удалось синтезировать речь. Пожалуйста, попробуйте еще раз.");
  }
};
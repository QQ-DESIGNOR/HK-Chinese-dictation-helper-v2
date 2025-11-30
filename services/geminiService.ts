import { GoogleGenAI, Type, Modality } from "@google/genai";
import { DictationItem, DictationMode } from "../types";

// Explicitly declare process to prevent Vercel build errors (TS2580)
declare const process: any;

// NOTE: API Key is assumed to be in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes raw text or images to generate a dictation list based on the selected mode.
 */
export const analyzeMaterial = async (
  text: string, 
  files: { mimeType: string; data: string }[], 
  mode: DictationMode
): Promise<DictationItem[]> => {
  try {
    const parts: any[] = [];

    // Add media files
    files.forEach(file => {
      parts.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.data
        }
      });
    });

    // Construct Prompt based on Mode
    // CRITICAL: Enforce Standard Written Chinese (書面語) to avoid "Baihua" (白話)
    let systemInstruction = `
    You are a strict Chinese Language Teacher in Hong Kong. Your task is to extract dictation content.

    **CRITICAL LINGUISTIC RULES (Standard Written Chinese / 書面語):**
    1. **NO Colloquial Cantonese (白話):** You must output Standard Written Chinese (Modern Standard Chinese).
       - FORBIDDEN CHARACTERS: 嘅, 喺, 咁, 咗, 哋, 嚟, 畀, 睇, 唔, 係 (when used as 'to be'), 邊度.
       - CORRECT EXAMPLES: 
         - Use "我們" (NOT "我哋")
         - Use "什麼" (NOT "咩")
         - Use "回家" (NOT "返屋企")
         - Use "看" (NOT "睇")
         - Use "是" (NOT "係")
    2. **OCR Precision:** Perform high-precision OCR. If the image contains visual errors, correct them based on *Standard Written Chinese* grammar.
       - Example correction: If text looks like "像伙", correct to "傢伙" based on context.
       - Example correction: If text looks like "準許", ensure it fits the context (vs "准許").
    3. **Output Format:** Traditional Chinese (Hong Kong standard - 繁體中文).
    `;

    let itemSchema: any = {};

    switch (mode) {
      case 'paragraph':
        systemInstruction += `
        \n**Mode: Paragraph (Article Cloze)**
        - Extract text and split it into logical sentences.
        - **Structure**: Detect paragraph breaks. Set "newParagraph": true if a sentence starts a new paragraph in the source text.
        - **Cloze Generation**: Create a 'clozeContent' version (Hard Difficulty).
           - **Target Ratio**: Blank out approximately **2/3 (60-70%)** of the content.
           - **Strategy**: 
             - **KEEP**: Only simple particles (e.g., 的, 了, 在, 是, 有, 著), simple pronouns (我, 你, 他), basic connecting words, and punctuation.
             - **BLANK OUT**: All nouns, verbs, adjectives, idioms, specific names, and complex vocabulary.
             - Use '______' to represent blanked out words.
             - Ensure the flow of the sentence remains visible via punctuation and particles, but the main meaning requires filling in.
        `;
        itemSchema = {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: "The complete sentence in Standard Written Chinese (No Baihua)" },
            clozeContent: { type: Type.STRING, description: "Sentence with approx 2/3 words replaced by ______" },
            meaning: { type: Type.STRING, description: "Simple meaning/translation" },
            newParagraph: { type: Type.BOOLEAN, description: "True if this sentence starts a new paragraph" }
          },
          required: ["content", "clozeContent", "newParagraph"]
        };
        break;
      
      case 'idiom':
        systemInstruction += `
        \n**Mode: Idioms (Chengyu)**
        - Identify 4-character Chinese idioms.
        - Provide the idiom and its Chinese meaning (Explanation must be in Standard Written Chinese).
        `;
        itemSchema = {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: "The Idiom" },
            subContent: { type: Type.STRING, description: "Pinyin" },
            meaning: { type: Type.STRING, description: "Meaning/Explanation in Traditional Chinese (Standard Written)" }
          },
          required: ["content", "meaning"]
        };
        break;

      case 'vocab':
      default:
        systemInstruction += `
        \n**Mode: Vocabulary (Contextual Fill-in-the-Blank)**
        - Identify key vocabulary words.
        - **Sentence Generation**: For EACH word, create (or extract) a simple example sentence using that word.
        - **IMPORTANT**: The example sentence MUST be in Standard Written Chinese (書面語). Do NOT use Cantonese spoken grammar.
        - **Cloze Generation**: Create a 'clozeContent' version of that sentence where the target word is replaced by '______'.
        - Ensure 100% character accuracy.
        `;
        itemSchema = {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: "The target Word" },
            subContent: { type: Type.STRING, description: "Pinyin" },
            meaning: { type: Type.STRING, description: "Simple Chinese meaning/definition (Standard Written)" },
            example: { type: Type.STRING, description: "Full example sentence containing the word (Standard Written Chinese)" },
            clozeContent: { type: Type.STRING, description: "Example sentence with the word replaced by ______" }
          },
          required: ["content", "meaning", "example", "clozeContent"]
        };
        break;
    }

    if (text) {
      parts.push({ text: `Text Content to Process: "${text}"` });
    }
    
    parts.push({ text: systemInstruction });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: parts },
      config: {
        responseMimeType: "application/json",
        systemInstruction: systemInstruction, // Also pass as system instruction config
        responseSchema: {
          type: Type.ARRAY,
          items: itemSchema,
        },
      },
    });

    // Clean up response text in case of markdown blocks
    let jsonText = response.text || "[]";
    jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();

    const rawItems = JSON.parse(jsonText);
    
    // Map to DictationItem interface
    return rawItems.map((item: any, index: number) => ({
      id: index.toString(),
      content: item.content,
      subContent: item.subContent || item.pinyin || "",
      meaning: item.meaning || "",
      example: item.example || "",
      clozeContent: item.clozeContent || "",
      isNewParagraph: item.newParagraph || false
    }));

  } catch (error) {
    console.error("Error analyzing material:", error);
    return [];
  }
};

/**
 * Generates audio for the Assistant (Gemini TTS).
 */
export const generateSpeech = async (text: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Error generating speech:", error);
    return null;
  }
};

/**
 * Chat Assistant Logic
 */
export const chatWithAssistant = async (
  history: { role: 'user' | 'model', text: string }[],
  currentMessage: string,
  context?: string
): Promise<string> => {
  try {
    const prompt = `
    You are a friendly, encouraging robot assistant helping a child study Chinese dictation.
    
    **CRITICAL RULE**: ALWAYS reply in **Standard Written Chinese (書面語)** using Traditional Characters (繁體中文).
    - Do NOT use Cantonese colloquialisms (No 白話 like 唔, 係, 嘅).
    - Even if the child asks in Cantonese, reply in Standard Written Chinese (e.g., if child asks "點解?", you answer "為什麼?").
    
    Context: ${context || "No specific list."}
    
    Current Chat History:
    ${history.map(h => `${h.role}: ${h.text}`).join('\n')}
    
    User: ${currentMessage}
    
    Response (Keep it short, encouraging. Standard Written Chinese):
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "加油！";
  } catch (error) {
    console.error("Error in chat:", error);
    return "出了點小問題，我們繼續努力！";
  }
};

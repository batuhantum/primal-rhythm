import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function searchFood(query: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following food from an ancestral/paleo perspective: "${query}". Provide a rating from 1-10 on how "primal" it is, a brief description, and 3 key benefits.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          ancestralRating: { type: Type.NUMBER },
          description: { type: Type.STRING },
          benefits: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["name", "ancestralRating", "description", "benefits"]
      }
    }
  });
  return JSON.parse(response.text);
}

export async function searchExercise(query: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Suggest a primal/ancestral movement related to: "${query}". Provide the name, type (e.g., mobility, strength), a brief description, and how it mimics ancestral behavior.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          type: { type: Type.STRING },
          description: { type: Type.STRING },
          primalContext: { type: Type.STRING }
        },
        required: ["name", "type", "description", "primalContext"]
      }
    }
  });
  return JSON.parse(response.text);
}

export async function getDailyWisdom() {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "Give a short, punchy ancestral living tip for today. Focus on light exposure, movement, or nutrition. Max 20 words.",
  });
  return response.text;
}

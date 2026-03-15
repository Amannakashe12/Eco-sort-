import { GoogleGenAI, Type } from "@google/genai";
import { WasteType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function identifyWaste(base64Image: string): Promise<{ type: WasteType; confidence: number; description: string }> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: "Analyze this image and identify the primary object. Determine if it is recyclable or compostable. Categorize it into exactly one of these types: plastic, paper, glass, metal, or organic. If it doesn't fit well, pick the closest match. Organic includes food waste and biodegradable materials." },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(',')[1] || base64Image
            }
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description: "The category of waste: plastic, paper, glass, metal, or organic",
            enum: ["plastic", "paper", "glass", "metal", "organic"]
          },
          confidence: {
            type: Type.NUMBER,
            description: "Confidence score between 0 and 1"
          },
          description: {
            type: Type.STRING,
            description: "A brief explanation of the identification"
          }
        },
        required: ["type", "confidence", "description"]
      }
    }
  });

  const result = JSON.parse(response.text || '{}');
  
  return {
    type: (result.type?.toLowerCase() as WasteType) || 'organic',
    confidence: result.confidence || 0.5,
    description: result.description || "Identified waste item."
  };
}

export async function findNearbyBins(lat: number, lng: number, type: WasteType | 'all'): Promise<any[]> {
  const queryText = type === 'all' ? "recycling bins" : `${type} recycling bins`;
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Find the 5 nearest ${queryText} near latitude ${lat}, longitude ${lng}. 
    Return the results as a JSON array of objects with 'name', 'address', 'lat', and 'lng'. 
    Focus on real, publicly accessible locations in this area.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            address: { type: Type.STRING },
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER }
          },
          required: ["name", "address", "lat", "lng"]
        }
      }
    }
  });

  try {
    const results = JSON.parse(response.text || '[]');
    return results.map((b: any) => ({
      ...b,
      type: type === 'all' ? 'plastic' : type
    }));
  } catch (err) {
    console.error("Failed to parse AI bins:", err);
    return [];
  }
}

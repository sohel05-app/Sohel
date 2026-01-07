
import { GoogleGenAI } from "@google/genai";
import { AspectRatio, ImageAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes the image to identify the main subject and focal area.
 */
export async function analyzeImage(base64Image: string): Promise<ImageAnalysis> {
  const model = "gemini-3-flash-preview"; // Use Flash for quick analysis
  
  const prompt = `Analyze this image. Identify the primary subject and the focal point. 
  Respond in JSON format with three fields:
  - subject: A short name of the main subject.
  - description: A brief description of the scene.
  - suggestedFocus: Keywords for what to preserve during outpainting.`;

  const response = await ai.models.generateContent({
    model: model,
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: "image/jpeg" } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json"
    }
  });

  const text = response.text || "{}";
  return JSON.parse(text) as ImageAnalysis;
}

/**
 * Uses Gemini 2.5 Flash Image to outpaint/extend the image for a specific aspect ratio.
 */
export async function reframImage(
  base64Image: string, 
  ratio: AspectRatio, 
  analysis: ImageAnalysis
): Promise<string> {
  const model = "gemini-2.5-flash-image";
  
  // Custom prompt per ratio
  const prompt = `This image features ${analysis.subject}. 
  Please extend the background to fit a ${ratio} aspect ratio. 
  Keep the ${analysis.subject} perfectly centered and focused. 
  Ensure a seamless transition between the original image and the outpainted areas. 
  Do not stretch or distort the original content. 
  The final output should look naturally captured at this ${ratio} frame.`;

  const response = await ai.models.generateContent({
    model: model,
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: "image/jpeg" } },
        { text: prompt }
      ]
    },
    config: {
      imageConfig: {
        aspectRatio: ratio
      }
    }
  });

  // Iterate through parts to find the image
  for (const candidate of response.candidates || []) {
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  }

  throw new Error(`Failed to generate reframed image for ${ratio}`);
}


export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4";

export interface ProcessedImage {
  id: string;
  url: string;
  ratio: AspectRatio;
  label: string;
}

export interface ImageAnalysis {
  subject: string;
  description: string;
  suggestedFocus: string;
}

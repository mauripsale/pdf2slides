import { GoogleGenAI, Type } from "@google/genai";
import { GeneratedResponse } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateSlidesMetadata = async (base64Pdf: string, pageCount: number): Promise<GeneratedResponse> => {
  try {
    const model = "gemini-2.5-flash"; 
    
    const prompt = `
      I am converting a PDF with ${pageCount} pages into a presentation. 
      The goal is to preserve the exact visual content of each page as a slide.
      
      Your task is to analyze the PDF and provide metadata for EACH page to be used as Speaker Notes and a Title.
      
      Return a JSON object containing:
      1. 'presentationTitle': A title for the whole deck.
      2. 'pages': An array of exactly ${pageCount} objects (one for each page in order).
      
      For each page object, include:
      - 'pageNumber': The integer page number (1-indexed).
      - 'title': A short, descriptive title for that specific page.
      - 'speakerNotes': Detailed speaker notes explaining the content of that page for a presenter.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64Pdf
            }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            presentationTitle: {
              type: Type.STRING,
              description: "The overall title of the presentation."
            },
            pages: {
              type: Type.ARRAY,
              description: "Metadata for each page of the PDF.",
              items: {
                type: Type.OBJECT,
                properties: {
                  pageNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  speakerNotes: { type: Type.STRING }
                },
                required: ["pageNumber", "title", "speakerNotes"]
              }
            }
          },
          required: ["presentationTitle", "pages"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text received from Gemini.");
    }

    const data = JSON.parse(text) as GeneratedResponse;
    return data;

  } catch (error) {
    console.error("Error generating slide metadata:", error);
    throw error;
  }
};
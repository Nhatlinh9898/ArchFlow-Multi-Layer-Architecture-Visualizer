
import { GoogleGenAI, Type } from "@google/genai";
import { ArchitectureData, AuditIssue, RadarScores } from "../types";

const ARCH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    layers: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Ordered from top (Client) to bottom (Infrastructure)"
    },
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING },
          layer: { type: Type.STRING },
          type: { type: Type.STRING },
          description: { type: Type.STRING }
        },
        required: ["id", "label", "layer", "type", "description"]
      }
    },
    connections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          source: { type: Type.STRING },
          target: { type: Type.STRING },
          label: { type: Type.STRING }
        },
        required: ["source", "target", "label"]
      }
    },
    radar: {
      type: Type.OBJECT,
      properties: {
        scalability: { type: Type.NUMBER },
        security: { type: Type.NUMBER },
        costEfficiency: { type: Type.NUMBER },
        reliability: { type: Type.NUMBER }
      }
    }
  },
  required: ["title", "layers", "nodes", "connections", "radar"]
};

export async function generateArchitecture(prompt: string, currentData?: ArchitectureData, instructionOverride?: string): Promise<ArchitectureData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  let systemMessage = `You are a Principal Cloud Architect. Design a production-ready, logical high-level architecture. Use standard layers like Client, Gateway, Application, Data, and Infrastructure. 
  Assign radar scores (0-10) for Scalability, Security, Cost, and Reliability based on the complexity and design choice.`;

  if (currentData) {
    systemMessage += ` \nRefine or transform the existing architecture provided in JSON format.
    Current Design: ${JSON.stringify(currentData)}`;
    if (instructionOverride) {
      systemMessage += ` \nSPECIFIC TRANSFORMATION TASK: ${instructionOverride}`;
    }
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt || "Update architecture",
    config: {
      systemInstruction: systemMessage,
      responseMimeType: "application/json",
      responseSchema: ARCH_SCHEMA,
      temperature: 0.3,
      thinkingConfig: { thinkingBudget: 4000 }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  return JSON.parse(text) as ArchitectureData;
}

export async function auditArchitecture(data: ArchitectureData): Promise<AuditIssue[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Conduct a security and reliability audit on this system architecture: ${JSON.stringify(data)}.
    Identify the top 3-4 vulnerabilities or design flaws.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            severity: { type: Type.STRING, description: "low, medium, or high" },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            recommendation: { type: Type.STRING }
          },
          required: ["severity", "title", "description", "recommendation"]
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
}

export async function generateTechSpec(data: ArchitectureData): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a high-level Technical Design Document (Markdown) for this architecture: ${JSON.stringify(data)}.
    Include: Executive Summary, Component Overview, Data Flow Description, and Scalability Strategy.`,
  });
  return response.text || "Failed to generate documentation.";
}

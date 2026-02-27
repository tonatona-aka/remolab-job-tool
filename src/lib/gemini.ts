import { GoogleGenerativeAI, type Tool } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

async function retry<T>(fn: () => Promise<T>, retries = 2, delayMs = 5000): Promise<T> {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const is429 =
        err instanceof Error && err.message.includes("429");
      if (i < retries && is429) {
        console.log(`Rate limited, retrying in ${delayMs / 1000}s... (${i + 1}/${retries})`);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw new Error("Unexpected retry failure");
}

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

async function tryWithModels(
  fn: (modelName: string) => Promise<string>
): Promise<string> {
  for (const modelName of MODELS) {
    try {
      return await retry(
        () => fn(modelName),
        1,
        3000
      );
    } catch (err) {
      const is429 = err instanceof Error && err.message.includes("429");
      if (is429) {
        console.log(`Model ${modelName} rate limited, trying next model...`);
        continue;
      }
      const is404 = err instanceof Error && err.message.includes("404");
      if (is404) {
        console.log(`Model ${modelName} not found, trying next model...`);
        continue;
      }
      throw err;
    }
  }
  throw new Error("All models exhausted (rate limited). Please try again later.");
}

export async function generateText(prompt: string): Promise<string> {
  return tryWithModels(async (modelName) => {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    return result.response.text();
  });
}

export async function generateWithSearch(prompt: string): Promise<string> {
  try {
    return await tryWithModels(async (modelName) => {
      const googleSearchTool: Tool = {
        googleSearch: {},
      } as unknown as Tool;

      const model = genAI.getGenerativeModel({
        model: modelName,
        tools: [googleSearchTool],
      });

      const result = await model.generateContent(prompt);
      return result.response.text();
    });
  } catch {
    console.log("Google Search grounding failed, falling back to standard generation");
    return generateText(prompt);
  }
}

export function extractJSON(text: string): unknown {
  let cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  // Try object first
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    } catch { /* fall through */ }
  }

  // Try array
  const firstBracket = cleaned.indexOf("[");
  const lastBracket = cleaned.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
    } catch { /* fall through */ }
  }

  // Try extracting URLs directly from text as fallback
  const urlMatches = cleaned.match(/https:\/\/(?:crowdworks\.jp\/public\/jobs\/\d+|www\.lancers\.jp\/work\/detail\/\d+|coconala\.com\/(?:requests|services)\/\d+)/g);
  if (urlMatches && urlMatches.length > 0) {
    console.log(`extractJSON: Fell back to regex URL extraction, found ${urlMatches.length} URLs`);
    return { urls: [...new Set(urlMatches)] };
  }

  // Last resort
  console.error("extractJSON failed. Raw text (first 500 chars):", cleaned.slice(0, 500));
  throw new Error("JSONの解析に失敗しました");
}

export interface UserProfile {
  name: string;
  experienceLevel: string;
  skills: string[];
  abilities: string[];
  challengeAreas: string[];
  tools: string[];
  experienceGenres: string[];
  workTasks: string[];
  experience: string;
  personality: string[];
  strengths: string[];
  monthlyHours: string;
  desiredIncome: string;
  selfPR: string;
}

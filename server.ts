import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json());

  // Persistent file storage across requests and restarts
  const STATE_FILE = path.join(process.cwd(), 'alnaim_state.json');

  function loadState() {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const data = fs.readFileSync(STATE_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (e) {
      console.error("Error reading state file:", e);
    }
    return {
      students: [],
      exams: [],
      attempts: [],
      adminCreds: { username: 'admin', password: 'admin123' },
      updatedAt: 0,
    };
  }

  function saveState(state: any) {
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch (e) {
      console.error("Error writing state file:", e);
    }
  }

  let sharedState = loadState();

  app.get("/api/state", (req, res) => {
    sharedState = loadState();
    res.json({ success: true, state: sharedState });
  });

  app.post("/api/state", (req, res) => {
    const { students, exams, attempts, adminCreds, updatedAt = Date.now() } = req.body;
    // Only update if incoming timestamp is greater than or equal to current server timestamp
    if (updatedAt >= (sharedState.updatedAt || 0)) {
      if (students !== undefined) sharedState.students = students;
      if (exams !== undefined) sharedState.exams = exams;
      if (attempts !== undefined) sharedState.attempts = attempts;
      if (adminCreds !== undefined) sharedState.adminCreds = adminCreds;
      sharedState.updatedAt = updatedAt;
      saveState(sharedState);
    }
    res.json({ success: true, state: sharedState });
  });

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // API endpoint to generate questions using Gemini
  app.post("/api/gemini/generate-questions", async (req, res) => {
    try {
      const { topic, count = 5, difficulty = "Medium", type = "multiple_choice", materialText = "", fileData } = req.body;
      
      const prompt = `Generate exactly ${count} assessment questions about "${topic}" with difficulty level "${difficulty}" and question type "${type}". 
      ${materialText ? `Base the questions strictly on the following source material / lecture notes provided by the teacher:\n"""\n${materialText}\n"""\n` : ''}
      ${fileData ? `Analyze the attached file / infographic / document / image / word / pdf content to generate accurate questions related to its visual and text contents.` : ''}
      For multiple choice questions, provide exactly 5 options (A, B, C, D, E). Explanation is optional.
      Return the response strictly as a JSON array of objects with the following structure:
      [
        {
          "text": "Question statement here?",
          "type": "${type}", 
          "options": ["Option A", "Option B", "Option C", "Option D", "Option E"],
          "correctAnswer": "Option A",
          "explanation": "Optional explanation or empty string",
          "points": 10
        }
      ]
      Ensure valid JSON only, no markdown code blocks outside JSON or explanatory text.`;

      const contents: any[] = [prompt];
      if (fileData && fileData.data && fileData.mimeType) {
        contents.push({
          inlineData: {
            mimeType: fileData.mimeType,
            data: fileData.data,
          }
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: contents,
        config: {
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING, description: "Question statement" },
                type: { type: Type.STRING, description: "Question type" },
                options: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Options for multiple choice" },
                correctAnswer: { type: Type.STRING, description: "Correct answer" },
                explanation: { type: Type.STRING, description: "Explanation" },
                points: { type: Type.NUMBER, description: "Points" }
              },
              required: ["text", "correctAnswer", "explanation", "points"]
            }
          },
          systemInstruction: "You are an expert educational assessment creator and psychometrician. Create high-quality, unambiguous academic questions in Indonesian or English matching the topic language.",
        },
      });

      const text = response.text || "[]";
      let cleanJson = text.trim();
      if (cleanJson.startsWith("```json")) {
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      } else if (cleanJson.startsWith("```")) {
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();
      }

      let questions = [];
      try {
        questions = JSON.parse(cleanJson);
      } catch (parseErr) {
        if (!cleanJson.endsWith("]")) {
          cleanJson += "]";
        }
        try {
          questions = JSON.parse(cleanJson);
        } catch (err2) {
          throw new Error("Format JSON dari AI tidak valid atau terpotong. Coba kurangi jumlah soal atau perjelas topik.");
        }
      }

      res.json({ success: true, questions });
    } catch (error: any) {
      console.error("Error generating questions:", error);
      res.status(500).json({ success: false, error: error.message || "Failed to generate questions" });
    }
  });

  // API endpoint to grade essay answers with AI
  app.post("/api/gemini/grade-essay", async (req, res) => {
    try {
      const { questionText, modelAnswer, studentAnswer, maxPoints } = req.body;

      const prompt = `You are a strict and fair academic grader. Grade the student's essay answer based on the question and model answer provided.
      
      Question: "${questionText}"
      Model Answer / Key: "${modelAnswer}"
      Student Answer: "${studentAnswer}"
      Maximum Points: ${maxPoints}

      Evaluate accuracy, depth, and clarity. Return the response strictly as a JSON object with:
      {
        "awardedPoints": number (between 0 and ${maxPoints}),
        "feedback": "Constructive, detailed feedback explaining the grade and highlighting strengths or missing points."
      }
      Ensure valid JSON only.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const text = response.text || "{}";
      let cleanJson = text.trim();
      if (cleanJson.startsWith("```json")) {
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      } else if (cleanJson.startsWith("```")) {
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();
      }

      const grading = JSON.parse(cleanJson);
      res.json({ success: true, grading });
    } catch (error: any) {
      console.error("Error grading essay:", error);
      res.status(500).json({ success: false, error: error.message || "Failed to grade essay" });
    }
  });

  // Upload endpoint supporting base64 image or binary
  const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.post("/api/upload", (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ success: false, error: "No image data provided" });
      }
      
      let base64Data = image;
      let ext = '.png';
      if (image.startsWith('data:')) {
        const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const mime = matches[1];
          if (mime.includes('jpeg') || mime.includes('jpg')) ext = '.jpg';
          else if (mime.includes('webp')) ext = '.webp';
          else if (mime.includes('gif')) ext = '.gif';
          base64Data = matches[2];
        }
      }

      const fileName = `img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}${ext}`;
      const filePath = path.join(UPLOADS_DIR, fileName);
      fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));

      const url = `/uploads/${fileName}`;
      res.json({ success: true, url });
    } catch (e: any) {
      console.error("Upload error:", e);
      res.status(500).json({ success: false, error: e.message || "Failed to upload image" });
    }
  });

  // Vite middleware for development
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });

  app.use(vite.middlewares);

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();


import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import path from "node:path";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "30kb" }));

// Gemini is optional: the dashboard must start without an API key.
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

app.get("/api/health", (req, res) => {
  res.json({ status: "ZARVO server is running" });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({
        error: "AI chat needs a Gemini API key. Add GEMINI_API_KEY to your environment."
      });
    }

    const { message, farmData = {} } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000
    ) {
      return res.status(400).json({
        error: "Please send a valid message."
      });
    }

    const safeFarmData = {
      crops: Array.isArray(farmData.crops) ? farmData.crops.slice(0, 30) : [],
      expenses: Array.isArray(farmData.expenses) ? farmData.expenses.slice(0, 50) : [],
      income: Array.isArray(farmData.income) ? farmData.income.slice(0, 50) : [],
      reminders: Array.isArray(farmData.reminders) ? farmData.reminders.slice(0, 30) : []
    };

    const prompt = `You are Zarvo, a friendly farming companion for Indian farmers.

Speak naturally, warmly and simply.
Support English and Indian languages.
Be conversational, helpful and friendly.
Use farm records only when relevant.
Never invent saved farm records, prices or weather.
Clearly distinguish general suggestions from recorded facts.
Never recommend unsafe pesticide dosages.
If information is missing, ask the farmer.

Farm records:
${JSON.stringify(safeFarmData)}

Farmer says:
${message}`;

    let response;
    let lastError;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        console.log(`Gemini request: attempt ${attempt}/3`);

        response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: prompt
        });

        break;
      } catch (error) {
        lastError = error;
        const errorText = String(error.message || error);

        const temporary =
          errorText.includes("503") ||
          errorText.includes("UNAVAILABLE") ||
          errorText.includes("429") ||
          errorText.includes("RESOURCE_EXHAUSTED") ||
          errorText.includes("500") ||
          errorText.includes("502");

        console.error(`Gemini attempt ${attempt} failed:`, errorText);

        if (!temporary || attempt === 3) throw error;

        await sleep(attempt * 2000);
      }
    }

    if (!response) {
      throw lastError || new Error("No response from Gemini");
    }

    res.json({
      reply: response.text ||
        "Sorry, I couldn't prepare a reply. Please try again."
    });
  } catch (error) {
    console.error("ZARVO AI ERROR:", error.message);

    const errorText = String(error.message || "");
    const isBusy =
      errorText.includes("503") ||
      errorText.includes("UNAVAILABLE") ||
      errorText.includes("429") ||
      errorText.includes("RESOURCE_EXHAUSTED");

    res.status(isBusy ? 503 : 500).json({
      error: isBusy
        ? "Gemini is busy right now. Please try again in a few seconds."
        : "Zarvo AI is temporarily unavailable. Please check the server."
    });
  }
});

// Serve the built React frontend.
const distPath = path.resolve("dist");
app.use(express.static(distPath));

// React app fallback for frontend routes.
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api/")) {
    return res.sendFile(path.join(distPath, "index.html"));
  }
  next();
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`ZARVO running on port ${PORT}`);
  if (!ai) {
    console.log("Gemini API key not configured. Dashboard will still run.");
  }
});

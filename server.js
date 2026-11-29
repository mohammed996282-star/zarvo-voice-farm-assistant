
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "30kb" }));

if (!process.env.GEMINI_API_KEY) {
  console.error("ERROR: GEMINI_API_KEY is missing from .env");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

app.get("/api/health", (req, res) => {
  res.json({ status: "ZARVO server is running" });
});

app.post("/api/chat", async (req, res) => {
  try {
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
      crops: Array.isArray(farmData.crops)
        ? farmData.crops.slice(0, 30) : [],
      expenses: Array.isArray(farmData.expenses)
        ? farmData.expenses.slice(0, 50) : [],
      income: Array.isArray(farmData.income)
        ? farmData.income.slice(0, 50) : [],
      reminders: Array.isArray(farmData.reminders)
        ? farmData.reminders.slice(0, 30) : []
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

    // Retry temporary Gemini errors up to 3 times.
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

        const errorText = String(
          error.message || error
        );

        const temporary =
          errorText.includes("503") ||
          errorText.includes("UNAVAILABLE") ||
          errorText.includes("429") ||
          errorText.includes("RESOURCE_EXHAUSTED") ||
          errorText.includes("500") ||
          errorText.includes("502");

        console.error(
          `Gemini attempt ${attempt} failed:`,
          errorText
        );

        if (!temporary || attempt === 3) {
          throw error;
        }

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

app.listen(3000, () => {
  console.log("ZARVO AI running on http://localhost:3000");
});

require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

async function testGemini() {
    try {
        if (!process.env.GEMINI_API_KEY) {
            throw new Error("Gemini API key not found in .env");
        }

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const response = await ai.models.generateContent({
            model: "gemini-3.8-flash",
            contents: "Reply with exactly: Gemini connection successful."
        });

        console.log("Gemini Response:");
        console.log(response.text);

    } catch (error) {
        console.error("Gemini connection failed:");
        console.error(error.message);
    }
}

testGemini();
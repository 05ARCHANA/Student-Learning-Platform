const { GoogleGenAI } = require("@google/genai");

if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing from .env");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function generateQuestions({
    documentText,
    numberOfQuestions,
    difficulty,
    topic
}) {
    const prompt = `
You are an expert educational question generator.

Generate exactly ${numberOfQuestions} multiple-choice questions
using ONLY the supplied learning material.

Difficulty: ${difficulty}
Topic: ${topic || "All topics covered in the material"}

Rules:
1. Generate exactly ${numberOfQuestions} questions.
2. Each question must have four options.
3. Provide exactly one correct answer: A, B, C or D.
4. Include a clear explanation.
5. Do not invent facts outside the material.
6. Avoid duplicate questions.
7. Questions must test understanding, not just memorization.

Return ONLY valid JSON in this format:

{
  "questions": [
    {
      "topic": "Topic name",
      "question_text": "Question",
      "option_a": "Option A",
      "option_b": "Option B",
      "option_c": "Option C",
      "option_d": "Option D",
      "correct_answer": "A",
      "explanation": "Explanation",
      "difficulty": "${difficulty}"
    }
  ]
}

LEARNING MATERIAL:
${documentText}
`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            temperature: 0.3
        }
    });

    const result = JSON.parse(response.text);

    if (
        !result.questions ||
        !Array.isArray(result.questions) ||
        result.questions.length !== numberOfQuestions
    ) {
        throw new Error("AI returned an invalid number of questions");
    }

    return result.questions;
}

module.exports = generateQuestions;
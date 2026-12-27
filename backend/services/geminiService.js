const { GoogleGenAI, Type } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
        retryOptions: {
            attempts: 3,
            initialDelay: 2,
            maxDelay: 10,
            expBase: 2,
            jitter: 1
        }
    }
});

// Structured MCQ response schema
const questionSchema = {
    type: Type.OBJECT,
    properties: {
        topic: { type: Type.STRING },
        question_text: { type: Type.STRING },
        option_a: { type: Type.STRING },
        option_b: { type: Type.STRING },
        option_c: { type: Type.STRING },
        option_d: { type: Type.STRING },
        correct_answer: {
            type: Type.STRING,
            enum: ["A", "B", "C", "D"]
        },
        explanation: { type: Type.STRING },
        difficulty: { type: Type.STRING }
    },
    required: [
        "topic",
        "question_text",
        "option_a",
        "option_b",
        "option_c",
        "option_d",
        "correct_answer",
        "explanation",
        "difficulty"
    ]
};

const generateMCQs = async ({
    documentText,
    topic,
    difficulty,
    numberOfQuestions
}) => {
    try {
        if (!documentText || documentText.trim().length < 100) {
            throw new Error("Insufficient text in learning material");
        }

        const count = Number(numberOfQuestions);

        if (!Number.isInteger(count) || count < 1 || count > 20) {
            throw new Error("Question count must be between 1 and 20");
        }

        const material = documentText.slice(0, 40000);

        const prompt = `
You are an expert educational assessment generator.

Generate exactly ${count} high-quality multiple-choice questions.

SOURCE MATERIAL:
${material}

REQUIREMENTS:
- Topic: ${topic || "All topics in the material"}
- Difficulty: ${difficulty}
- Use only information from the supplied material.
- Do not invent facts.
- Generate unique and meaningful questions.
- Each question must have four distinct options.
- Only one option must be correct.
- correct_answer must be A, B, C or D.
- Explain why the correct answer is right.
- Every field must contain meaningful text.
- Return exactly ${count} questions.
`;

      const models = [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash"
];

        let lastError;

       for (const model of models) {
    try {
        const startTime = Date.now();

        console.log(`Generating questions using ${model}...`);

                const response = await ai.models.generateContent({
                    model,
                    contents: prompt,
                    config: {
                        responseMimeType: "application/json",

                        responseSchema: {
                            type: Type.OBJECT,
                            properties: {
                                questions: {
                                    type: Type.ARRAY,
                                    items: questionSchema,
                                    minItems: count,
                                    maxItems: count
                                }
                            },
                            required: ["questions"]
                        },

                        maxOutputTokens: 8192,
                        temperature: 0.3
                    }
                });

                if (!response.text) {
                    throw new Error("Gemini returned an empty response");
                }

                const parsed = JSON.parse(response.text);

                if (
                    !parsed.questions ||
                    !Array.isArray(parsed.questions) ||
                    parsed.questions.length !== count
                ) {
                    throw new Error(
                        "Gemini returned an incorrect number of questions"
                    );
                }

                const validAnswers = ["A", "B", "C", "D"];

                for (const question of parsed.questions) {
                    const requiredFields = [
                        "question_text",
                        "option_a",
                        "option_b",
                        "option_c",
                        "option_d",
                        "correct_answer",
                        "explanation"
                    ];

                    for (const field of requiredFields) {
                        if (
                            typeof question[field] !== "string" ||
                            !question[field].trim()
                        ) {
                            throw new Error(
                                `Incomplete question: missing ${field}`
                            );
                        }
                    }

                    question.correct_answer =
                        question.correct_answer.trim().toUpperCase();

                    if (!validAnswers.includes(question.correct_answer)) {
                        throw new Error("Invalid correct answer");
                    }

                    question.topic =
                        question.topic || topic || "General";

                    question.difficulty = difficulty;
                }

               const generationTime = (
    (Date.now() - startTime) / 1000
).toFixed(2);

console.log(
    `Successfully generated ${count} questions using ${model} in ${generationTime} seconds`
);
                return parsed.questions;

            } catch (error) {
                lastError = error;

                console.error(
                    `${model} generation failed:`,
                    error.message
                );

                if (model !== models[models.length - 1]) {
                    console.log("Trying backup Gemini model...");
                }
            }
        }

        throw lastError || new Error("All Gemini models failed");

    } catch (error) {
        console.error("Gemini generation error:", error.message);
        throw error;
    }
};

module.exports = {
    generateMCQs
};
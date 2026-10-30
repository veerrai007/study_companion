import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API });

const MODEL = "gemini-3-flash-preview";

// ─── Schema definitions for structured outputs ────────────────────────────
const analyzeSchema = {
    type: Type.OBJECT,
    properties: {
        summary: {
            type: Type.STRING,
            description: "A concise 2-3 sentence summary of the study material",
        },
        keyPoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "5-7 key points or concepts from the material",
        },
        topics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Main topics covered in the material",
        },
        difficulty: {
            type: Type.STRING,
            enum: ["beginner", "intermediate", "advanced"],
            description: "Overall difficulty level of the material",
        },
    },
    required: ["summary", "keyPoints", "topics", "difficulty"],
};

const quizQuestionSchema = {
    type: Type.OBJECT,
    properties: {
        question: { type: Type.STRING },
        type: {
            type: Type.STRING,
            enum: ["multiple-choice", "true-false", "fill-in-the-blank"],
        },
        options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Answer options (for multiple-choice only)",
        },
        correctAnswer: { type: Type.STRING },
        explanation: { type: Type.STRING },
        topic: { type: Type.STRING },
        difficulty: {
            type: Type.STRING,
            enum: ["easy", "medium", "hard"],
        },
    },
    required: ["question", "type", "correctAnswer", "explanation", "topic", "difficulty"],
};

const quizSchema = {
    type: Type.OBJECT,
    properties: {
        questions: {
            type: Type.ARRAY,
            items: quizQuestionSchema,
        },
    },
    required: ["questions"],
};

// ─── Max content length to stay within typical token budgets ─────────────
// Gemini Flash has a 1M token context window; ~3 chars per token → ~200k chars
const MAX_CONTENT_LENGTH = 200_000;

/**
 * Analyzes a study document and returns a structured summary,
 * key points, topics, and difficulty rating via Gemini AI.
 */
export const analyzeDocument = async (
    title: string,
    subject: string,
    content: string
) => {
    const trimmedContent =
        content.length > MAX_CONTENT_LENGTH
            ? content.substring(0, MAX_CONTENT_LENGTH)
            : content;

    const prompt = `
        Analyze the following study material and provide a structured response.

        Title: ${title}
        Subject: ${subject}
        Content:
        ${trimmedContent}
    `;

    try {
        const result = await ai.models.generateContent({
            model: MODEL,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: analyzeSchema,
            },
        });

        const text = result.text;
        if (!text) throw new Error("Empty response from Gemini");
        return JSON.parse(text);
    } catch (error) {
        console.error("analyzeDocument failed:", error);
        throw new Error(`Failed to analyze document: ${error}`);
    }
};

/**
 * Generates a quiz with mixed question types from a study document
 * using Gemini AI with structured JSON output.
 */
export const generateQuize = async (
    quantity: string,
    content: string,
    topic: string,
    difficulty: string
) => {
    const trimmedContent =
        content.length > MAX_CONTENT_LENGTH
            ? content.substring(0, MAX_CONTENT_LENGTH)
            : content;

    const prompt = `
        Create a ${quantity}-question quiz based on the following study material.
        Title: ${topic}
        Difficulty: ${difficulty}

        Content:
        ${trimmedContent}

        Generate a mix of question types:
        - 60% multiple choice (4 options each)
        - 20% true/false
        - 20% fill in the blank

        For each question provide: question text, type, options (for MCQ),
        correct answer, brief explanation, topic/concept tested, and difficulty (easy/medium/hard).
    `;

    try {
        const result = await ai.models.generateContent({
            model: MODEL,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: quizSchema,
            },
        });

        const text = result.text;
        if (!text) throw new Error("Empty response from Gemini");
        return JSON.parse(text);
    } catch (error) {
        console.error("generateQuize failed:", error);
        throw new Error(`Failed to generate quiz: ${error}`);
    }
};
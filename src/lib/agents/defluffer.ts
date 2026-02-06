import { getModel } from "../gemini";
import { getBannedWords } from "../local-kb";

export async function runDefluffer(originalText: string): Promise<string> {
    const model = getModel(); // Defaults to gemini-3-pro-preview
    const bannedWords = await getBannedWords();

    const bannedWordsString = bannedWords.length > 0
        ? `Strictly remove/replace the following banned words/phrases if found: ${bannedWords.join(", ")}`
        : "";

    const prompt = `
    You are an expert editor known as "The De-fluffer".
    Your task is to tighten the following blog post copy. 
    
    ### Instructions:
    1. **Cut Fluff**: Remove unnecessary words, redundant phrasing, and filler. make sentences punchy.
    2. **Preserve Voice**: Do NOT rewrite the entire style. Keep the author's original tone and voice, just make it cleaner.
    3. **Banned Words**: ${bannedWordsString}
    4. **HTML Preservation**: If the input contains HTML tags (like <p>, <a>, <strong>), PRESERVE them exactly. Only edit the text content.
    
    ### Input Text:
    ${originalText}
    
    ### Output:
    Return ONLY the edited text (or HTML). Do not add preamble or "Here is the edited text".
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("Agent 1 (De-fluffer) failed:", error);
        throw error;
    }
}

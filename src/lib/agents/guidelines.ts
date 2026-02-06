import { getModel } from "../gemini";
import { getBrandGuidelines } from "../local-kb";

export async function runGuidelineChecker(text: string, brandName: string): Promise<string> {
    const model = getModel();

    // Fetch local guidelines
    // Note: We might also want a "General Content Guideline" file that applies to everyone.
    // We'll append that if found (e.g., "general_guidelines.txt" in the KB folder).
    const brandGuidelines = await getBrandGuidelines(brandName);
    const generalGuidelines = await getBrandGuidelines("General"); // Hacky reuse to find "General..." files

    const allGuidelines = `
    ${brandGuidelines ? `### Brand Guidelines (${brandName}):\n${brandGuidelines}` : ""}
    ${generalGuidelines ? `### General Content Guidelines:\n${generalGuidelines}` : ""}
  `;

    if (!allGuidelines.trim()) {
        console.log("No guidelines found, skipping Agent 3 edits.");
        return text;
    }

    const prompt = `
    You are Agent 3: The Guideline Enforcer.
    
    ### Task:
    Review the blog post and ensure it strictly adheres to the provided guidelines.
    
    ### Guidelines:
    ${allGuidelines}
    
    ### Instructions:
    1. Check for specific tone, formatting, or required sections mentioned in the guidelines.
    2. Check for banned concepts or specific brand messaging rules.
    3. Make necessary edits to comply.
    4. **HTML Preservation**: Keep HTML tags intact.
    
    ### Input Blog Post:
    ${text}
    
    ### Output:
    Return the final polished text.
  `;

    try {
        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error("Agent 3 (Guideline Checker) failed:", error);
        return text;
    }
}

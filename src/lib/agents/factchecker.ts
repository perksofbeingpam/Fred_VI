import { getModel } from "../gemini";
import { searchBrave } from "../brave";

export async function runFactChecker(text: string, clientWebsite: string): Promise<string> {
    const model = getModel();

    // Step 1: Identify claims and generate search queries
    // We ask Gemini to create a JSON list of queries
    const planPrompt = `
    Analyze the following blog post. Identify key factual claims that need verification.
    Also consider claims specific to the client (website: ${clientWebsite}).
    
    Generate 3-5 targeted search queries to verify these facts.
    Include at least one specific query for the client's website using "site:${clientWebsite}" syntax if there are client-specific claims.
    
    Output JSON format only: ["query1", "query2", ...]
    
    ### Blog Text:
    ${text.substring(0, 5000)} // Limiting verification scope to first 5k chars if huge
  `;

    let queries: string[] = [];
    try {
        const planResult = await model.generateContent(planPrompt);
        const planResponse = planResult.response.text();
        // Simple parsing cleanup
        const jsonStr = planResponse.replace(/```json/g, "").replace(/```/g, "").trim();
        queries = JSON.parse(jsonStr);
    } catch (e) {
        console.warn("Failed to generate search plan, falling back to general search.", e);
        queries = [`${clientWebsite} facts`, "blog topic verification"];
    }

    // Step 2: Execute Searches (Parallel)
    const searchResults = await Promise.all(
        queries.map(q => searchBrave(q, 8)) // 8 months freshness
    );

    // Flatten results
    const allContext = searchResults.flat().map(r => `[Source: ${r.title}](${r.url}): ${r.description}`).join("\n\n");

    // Step 3: Verify and Edit
    const editPrompt = `
    You are Agent 2: The Fact Checker.
    
    ### Task:
    Review the blog post and update it based on the Search Results provided.
    
    ### Rules:
    1. **Accuracy**: If a claim in the text is contradicted by the Search Results (from reliable sources), CORRECT it.
    2. **Client Facts**: ensure specific details about the client (from their site) are accurate.
    3. **Voice**: Do not change the tone, only the facts.
    4. **HTML**: Preserve all HTML tags.
    
    ### Search Context (Verified Sources):
    ${allContext}
    
    ### Original Blog Post:
    ${text}
    
    ### Output:
    Return the corrected text (with HTML).
  `;

    try {
        const result = await model.generateContent(editPrompt);
        return result.response.text();
    } catch (error) {
        console.error("Agent 2 (Fact Checker) failed:", error);
        // Fallback: return original text if checking fails, don't break the pipeline
        return text;
    }
}

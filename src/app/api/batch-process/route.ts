import { NextRequest, NextResponse } from "next/server";
import { runDefluffer } from "@/lib/agents/defluffer";
import { runFactChecker } from "@/lib/agents/factchecker";
import { runGuidelineChecker } from "@/lib/agents/guidelines";
import * as Diff from "diff";

export const maxDuration = 300; // Allow long timeouts (5 minutes) for Vercel Pro / Local

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Retry wrapper with exponential backoff for rate limit errors
async function withRetry<T>(
    fn: () => Promise<T>,
    agentName: string,
    maxRetries: number = 3,
    baseDelayMs: number = 65000 // 65s base delay (quota resets every 60s)
): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error: any) {
            const is429 = error?.message?.includes("429") || error?.status === 429;

            if (is429 && attempt < maxRetries) {
                // Extract retry delay from error if available, otherwise use exponential backoff
                const waitTime = baseDelayMs * attempt;
                console.log(`⚠️ ${agentName} hit rate limit. Attempt ${attempt}/${maxRetries}. Waiting ${waitTime / 1000}s before retry...`);
                await delay(waitTime);
            } else {
                throw error; // Re-throw if not a 429 or max retries reached
            }
        }
    }
    throw new Error(`${agentName} failed after ${maxRetries} retries`);
}

interface BlogInput {
    id: string;
    content: string; // HTML or Text
}

interface RequestBody {
    blogs: BlogInput[];
    brandName: string;
    clientWebsite: string;
}

export async function POST(req: NextRequest) {
    try {
        const body: RequestBody = await req.json();
        const { blogs, brandName, clientWebsite } = body;

        if (!blogs || !Array.isArray(blogs)) {
            return NextResponse.json({ error: "Invalid blogs input" }, { status: 400 });
        }

        // Process blogs sequentially to avoid rate limits (Gemini 429)
        const results = [];

        for (const blog of blogs) {
            try {
                console.log(`\n🔄 Processing blog ${blog.id}...`);

                // --- Step 1: De-fluffer (with retry) ---
                console.log(`  → Agent 1 (De-fluffer) starting...`);
                const step1Output = await withRetry(
                    () => runDefluffer(blog.content),
                    "De-fluffer"
                );
                console.log(`  ✓ Agent 1 complete. Waiting 20s...`);
                await delay(20000); // 20s cooldown

                // --- Step 2: Fact Checker (with retry) ---
                console.log(`  → Agent 2 (Fact Checker) starting...`);
                const step2Output = await withRetry(
                    () => runFactChecker(step1Output, clientWebsite),
                    "Fact Checker"
                );
                console.log(`  ✓ Agent 2 complete. Waiting 20s...`);
                await delay(20000); // 20s cooldown

                // --- Step 3: Guideline Checker (with retry) ---
                console.log(`  → Agent 3 (Guideline Checker) starting...`);
                const finalOutput = await withRetry(
                    () => runGuidelineChecker(step2Output, brandName),
                    "Guideline Checker"
                );
                console.log(`  ✓ Agent 3 complete.`);

                // --- Generate Change Log ---
                // Compare Original vs Final
                const changes = Diff.diffWords(blog.content, finalOutput)
                    .filter(part => part.added || part.removed)
                    .map(part => ({
                        type: part.added ? "addition" : "deletion",
                        value: part.value
                    }));

                results.push({
                    id: blog.id,
                    status: "success",
                    original: blog.content,
                    final: finalOutput,
                    changes: changes
                });

                console.log(`✅ Blog ${blog.id} complete. Waiting 65s before next blog...`);
                // Long cooldown between blogs to let quota fully reset (60s window)
                await delay(65000);

            } catch (error) {
                console.error(`Error processing blog ${blog.id}:`, error);
                results.push({
                    id: blog.id,
                    status: "error",
                    error: String(error)
                });
                // Still wait before the next blog even on error
                await delay(30000);
            }
        }
        return NextResponse.json({ results });

    } catch (error) {
        console.error("Batch process failed:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

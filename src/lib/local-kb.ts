import fs from "fs/promises";
import path from "path";
import os from "os";

// Adjust this path if the user's folder is named differently.
// Using 'Batch Editor Knowledge Base' as a sensible default based on the request.
const HOME_DIR = os.homedir();
const DESKTOP_PATH = path.join(HOME_DIR, "Desktop");
// We are now keeping the files inside the project folder "Fred V6"
// The folder name will be "knowledge_base"
const KB_DIR_NAME = "knowledge_base";
// process.cwd() returns the root of the Next.js project when running server-side
const KB_PATH = path.join(process.cwd(), KB_DIR_NAME);

export async function getBannedWords(): Promise<string[]> {
    try {
        // Try to find a file named something like "banned_words.txt" or "ai_banned.txt"
        const files = await fs.readdir(KB_PATH);
        const bannedFile = files.find(f => f.toLowerCase().includes("banned") && f.endsWith(".txt"));

        if (!bannedFile) return [];

        const content = await fs.readFile(path.join(KB_PATH, bannedFile), "utf-8");
        return content.split("\n").map(w => w.trim()).filter(w => w.length > 0);
    } catch (error) {
        console.warn("Could not read banned words file:", error);
        return [];
    }
}

export async function getBrandGuidelines(brandName: string): Promise<string> {
    try {
        const files = await fs.readdir(KB_PATH);
        // Find files that contain the brand name
        // Case insensitive matching
        const brandFiles = files.filter(f => f.toLowerCase().includes(brandName.toLowerCase()));

        let combinedContent = "";

        for (const file of brandFiles) {
            if (file.endsWith(".txt") || file.endsWith(".md")) {
                const content = await fs.readFile(path.join(KB_PATH, file), "utf-8");
                combinedContent += `\n--- File: ${file} ---\n${content}\n`;
            }
            // Note: For .docx or .pdf, we would need 'mammoth' or 'pdf-parse'. 
            // For now supporting text/md.
        }

        return combinedContent;
    } catch (error) {
        console.warn(`Could not read guidelines for ${brandName}:`, error);
        return "";
    }
}

export async function checkKbAccess(): Promise<boolean> {
    try {
        await fs.access(KB_PATH);
        return true;
    } catch {
        return false;
    }
}

import { subMonths, format } from "date-fns";

const BRAVE_API_KEY = process.env.BRAVE_SEARCH_API_KEY;
const BASE_URL = "https://api.search.brave.com/res/v1/web/search";

export interface SearchResult {
    title: string;
    url: string;
    description: string;
    age?: string; // date published if available
}

export async function searchBrave(query: string, monthsBack: number = 8): Promise<SearchResult[]> {
    if (!BRAVE_API_KEY) {
        console.warn("BRAVE_SEARCH_API_KEY is not set.");
        return [];
    }

    // Calculate strict date range for "last 8 months"
    // Format: YYYY-MM-DDtoYYYY-MM-DD
    const endDate = new Date();
    const startDate = subMonths(endDate, monthsBack);
    const freshness = `${format(startDate, "yyyy-MM-dd")}to${format(endDate, "yyyy-MM-dd")}`;

    const url = new URL(BASE_URL);
    url.searchParams.append("q", query);
    url.searchParams.append("count", "10"); // User requested 10 sources
    url.searchParams.append("freshness", freshness);
    url.searchParams.append("safesearch", "moderate");

    try {
        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                "Accept": "application/json",
                "Accept-Encoding": "gzip",
                "X-Subscription-Token": BRAVE_API_KEY
            }
        });

        if (!response.ok) {
            console.error(`Brave Search failed: ${response.status} ${response.statusText}`);
            return [];
        }

        const data = await response.json();

        // Validate and map specific fields used by the Fact Checker
        const results = data.web?.results?.map((item: any) => ({
            title: item.title,
            url: item.url,
            description: item.description,
            age: item.age
        })) || [];

        return results;

    } catch (error) {
        console.error("Error calling Brave Search API:", error);
        return [];
    }
}

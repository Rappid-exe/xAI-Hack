// ============================================
// GROKANTIR - xAI Grok API Client
// ============================================

import type { TweetAnalysis, AnalyzeResponse } from '@/types';

const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';

const ANALYST_SYSTEM_PROMPT = `You are an OSINT (Open Source Intelligence) analysis engine. You analyze social media posts to extract structured intelligence data.

Your output must ALWAYS be valid JSON with this exact structure:
{
  "mainSubject": "Primary topic/event being discussed",
  "sentiment": <number 0-10, where 0=very negative, 5=neutral, 10=very positive>,
  "sentimentLabel": "negative" | "neutral" | "positive",
  "geolocation": {
    "lat": <latitude or null>,
    "lng": <longitude or null>,
    "accuracy": "exact" | "estimated" | "region"
  },
  "reliability": "high" | "medium" | "low",
  "narrativeCategory": "breaking_news" | "speculation" | "official_statement" | "rumor" | "eyewitness" | "commentary" | "media_report",
  "entities": [
    {"name": "Entity Name", "type": "person" | "organization" | "location" | "event", "mentions": 1}
  ],
  "claimMarkers": ["List of specific claims or facts stated"]
}

Reliability Assessment Guidelines:
- HIGH: First-hand account with media, verified account, official source, specific verifiable details
- MEDIUM: Secondhand report, some details provided, partially verifiable
- LOW: Vague claims, speculation, emotional language, no specifics, potential bot markers

Geolocation Guidelines:
- Extract location from explicit mentions, context clues, or known landmarks
- If location is mentioned but not specific, estimate coordinates for the general area
- Set accuracy based on how precise the location reference is

Always respond with ONLY the JSON object, no additional text.`;

export async function analyzeWithGrok(
    text: string,
    apiKey: string,
    context?: string
): Promise<AnalyzeResponse> {
    const userPrompt = context
        ? `Context: ${context}\n\nAnalyze this post:\n"${text}"`
        : `Analyze this post:\n"${text}"`;

    try {
        const response = await fetch(XAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'grok-3-latest',
                messages: [
                    { role: 'system', content: ANALYST_SYSTEM_PROMPT },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.3, // Lower temperature for more consistent structured output
            }),
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Grok API error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const rawResponse = data.choices?.[0]?.message?.content;

        if (!rawResponse) {
            throw new Error('No response from Grok');
        }

        // Parse the JSON response
        const analysis: TweetAnalysis = JSON.parse(rawResponse);

        return {
            analysis,
            rawResponse,
        };
    } catch (error) {
        console.error('Grok analysis error:', error);
        throw error;
    }
}

export async function summarizeCluster(
    tweets: string[],
    apiKey: string
): Promise<string> {
    const prompt = `Summarize these ${tweets.length} social media posts into a single concise narrative statement (1-2 sentences). Focus on the core event or claim being discussed:

${tweets.map((t, i) => `${i + 1}. "${t}"`).join('\n')}

Respond with ONLY the summary, no additional formatting.`;

    const response = await fetch(XAI_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'grok-3-latest',
            messages: [
                { role: 'user', content: prompt },
            ],
            temperature: 0.5,
        }),
    });

    if (!response.ok) {
        throw new Error(`Grok API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || 'Unable to generate summary';
}

export async function extractEntitiesFromBatch(
    tweets: string[],
    apiKey: string
): Promise<{ name: string; type: string; count: number }[]> {
    const prompt = `Extract all named entities (people, organizations, locations, events) from these posts. Return as JSON array:

${tweets.join('\n---\n')}

Format: [{"name": "Entity", "type": "person|organization|location|event", "count": <times mentioned>}]
Return ONLY the JSON array.`;

    const response = await fetch(XAI_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'grok-3-latest',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.3,
        }),
    });

    if (!response.ok) {
        throw new Error(`Grok API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    try {
        return JSON.parse(content);
    } catch {
        return [];
    }
}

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

export interface StructuredNarrativeSummary {
    summary: string;
    status: 'DEVELOPING' | 'STABILIZED' | 'CRITICAL';
    keyEntities: string[];
    reliabilityScore: number; // 0-100
    riskAssessment: string;
}

export async function summarizeCluster(
    tweets: string[],
    apiKey: string
): Promise<StructuredNarrativeSummary> {
    const prompt = `You are a geopolitical analyst. Analyze these ${tweets.length} social media posts and provide a structured intelligence summary.

Posts to analyze:
${tweets.map((t, i) => `${i + 1}. "${t}"`).join('\n')}

Respond with ONLY valid JSON in this exact format (no markdown, no backticks):
{
  "summary": "2-sentence overview of the situation",
  "status": "DEVELOPING" or "STABILIZED" or "CRITICAL",
  "keyEntities": ["Entity1", "Entity2", "Entity3"],
  "reliabilityScore": <number 0-100>,
  "riskAssessment": "Brief risk/impact assessment"
}

Status Guidelines:
- CRITICAL: Active conflict, imminent threat, breaking emergency
- DEVELOPING: Ongoing situation, new information emerging
- STABILIZED: Situation contained, routine updates`;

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
    const content = data.choices?.[0]?.message?.content || '';

    try {
        // Try to parse JSON, handle potential markdown wrapping
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        return JSON.parse(cleanContent);
    } catch {
        // Fallback if parsing fails
        return {
            summary: content || 'Unable to generate summary',
            status: 'DEVELOPING',
            keyEntities: [],
            reliabilityScore: 50,
            riskAssessment: 'Assessment unavailable',
        };
    }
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

/**
 * Extracted claim from tweet analysis
 */
export interface ExtractedClaim {
    id: string;
    claim: string;
    type: 'fact' | 'allegation' | 'opinion' | 'prediction' | 'rumor';
    confidence: 'high' | 'medium' | 'low' | 'contradicted';
    sourceCount: number;
    evidence: string[];
    contradictions: string[];
    firstSeen: string;
    sampleTweetIds: string[];
}

export interface ClaimExtractionResult {
    claims: ExtractedClaim[];
    summary: string;
    totalClaimsFound: number;
    verifiedCount: number;
    unverifiedCount: number;
    contradictedCount: number;
}

/**
 * Extract factual claims from a batch of tweets using Grok
 */
export async function extractClaims(
    tweets: { id: string; text: string; timestamp: string; username: string; isVerified: boolean }[],
    apiKey: string,
    topic: string
): Promise<ClaimExtractionResult> {
    // Format tweets for analysis
    const tweetTexts = tweets.slice(0, 50).map((t, i) => 
        `[${i + 1}] @${t.username}${t.isVerified ? ' ✓' : ''}: "${t.text}"`
    ).join('\n\n');

    const prompt = `You are an OSINT analyst specializing in claim verification. Analyze these ${tweets.length} social media posts about "${topic}" and extract all factual claims being made.

POSTS TO ANALYZE:
${tweetTexts}

TASK: Identify distinct factual claims (not opinions or reactions). For each claim:
1. State the claim clearly and concisely
2. Classify the type
3. Assess confidence based on source quality and corroboration
4. Note supporting evidence or contradictions

Respond with ONLY valid JSON (no markdown):
{
    "claims": [
        {
            "id": "claim_1",
            "claim": "Clear statement of what is being claimed",
            "type": "fact|allegation|opinion|prediction|rumor",
            "confidence": "high|medium|low|contradicted",
            "sourceCount": <number of posts supporting this>,
            "evidence": ["Evidence point 1", "Evidence point 2"],
            "contradictions": ["Contradiction if any"],
            "firstSeen": "<timestamp of earliest mention or 'unknown'>",
            "sampleTweetIds": [<indices of supporting tweets, e.g. 1, 5, 12>]
        }
    ],
    "summary": "2-3 sentence overview of the main claims being made",
    "totalClaimsFound": <number>,
    "verifiedCount": <claims with high confidence>,
    "unverifiedCount": <claims with medium/low confidence>,
    "contradictedCount": <claims marked contradicted>
}

CLASSIFICATION GUIDE:
- FACT: Specific, verifiable statement with evidence (e.g., "Explosion occurred at X location")
- ALLEGATION: Accusation or claim about actions (e.g., "Government ordered crackdown")
- OPINION: Subjective assessment (e.g., "This is the worst crisis in years")
- PREDICTION: Future-oriented claim (e.g., "Protests will spread to other cities")
- RUMOR: Unverified, spreading claim with no clear source (e.g., "People are saying...")

CONFIDENCE GUIDE:
- HIGH: Multiple verified sources, specific details, photo/video evidence
- MEDIUM: Some corroboration, but details unclear or sources unverified
- LOW: Single source, vague details, or speculative language
- CONTRADICTED: Other credible sources directly contradict this claim`;

    try {
        const response = await fetch(XAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'grok-3-latest',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2, // Lower for more consistent structured output
            }),
        });

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Grok API error: ${response.status} - ${error}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';

        // Parse JSON, handling potential markdown wrapping
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        const result = JSON.parse(cleanContent);

        // Map tweet indices to actual tweet IDs
        const claimsWithIds = result.claims.map((claim: any) => ({
            ...claim,
            sampleTweetIds: (claim.sampleTweetIds || []).map((idx: number) => 
                tweets[idx - 1]?.id || `unknown_${idx}`
            ),
        }));

        return {
            ...result,
            claims: claimsWithIds,
        };
    } catch (error) {
        console.error('Claim extraction error:', error);
        // Return empty result on error
        return {
            claims: [],
            summary: 'Unable to extract claims due to an error.',
            totalClaimsFound: 0,
            verifiedCount: 0,
            unverifiedCount: 0,
            contradictedCount: 0,
        };
    }
}

// ============================================
// ENTITY TRACKING
// ============================================

export interface TrackedEntity {
    id: string;
    name: string;
    type: 'person' | 'organization' | 'location' | 'event' | 'concept';
    aliases: string[];
    mentionCount: number;
    sentiment: {
        positive: number;
        neutral: number;
        negative: number;
        average: number;
    };
    associatedClaims: string[];
    keyContexts: string[];
    firstMention: string;
    lastMention: string;
    sampleTweetIds: string[];
    importance: 'critical' | 'high' | 'medium' | 'low';
}

export interface EntityExtractionResult {
    entities: TrackedEntity[];
    relationships: Array<{
        source: string;
        target: string;
        relationship: string;
        strength: number;
    }>;
    summary: string;
    topEntitiesByType: {
        people: TrackedEntity[];
        organizations: TrackedEntity[];
        locations: TrackedEntity[];
        events: TrackedEntity[];
    };
}

/**
 * Extract and track entities from tweets using Grok
 */
export async function extractEntities(
    tweets: { id: string; text: string; timestamp: string; username: string }[],
    apiKey: string,
    topic: string
): Promise<EntityExtractionResult> {
    const tweetTexts = tweets.slice(0, 50).map((t, i) => 
        `[${i + 1}] @${t.username}: "${t.text}"`
    ).join('\n\n');

    const prompt = `You are an OSINT entity extraction specialist. Analyze these ${tweets.length} posts about "${topic}" and extract all significant entities.

POSTS:
${tweetTexts}

TASK: Identify and track all significant entities (people, organizations, locations, events, key concepts).

For each entity, determine:
1. Canonical name and any aliases used
2. How often it's mentioned
3. The sentiment context (is it discussed positively, negatively, or neutrally?)
4. Key claims or contexts it appears in
5. Relationships to other entities

Respond with ONLY valid JSON (no markdown):
{
    "entities": [
        {
            "id": "entity_1",
            "name": "Canonical Name",
            "type": "person|organization|location|event|concept",
            "aliases": ["Alternative names used"],
            "mentionCount": <number>,
            "sentiment": {
                "positive": <0-100 percentage>,
                "neutral": <0-100 percentage>,
                "negative": <0-100 percentage>,
                "average": <-1 to 1, where -1 is very negative, 1 is very positive>
            },
            "associatedClaims": ["Key claims involving this entity"],
            "keyContexts": ["How this entity is discussed"],
            "firstMention": "<tweet index or 'unknown'>",
            "lastMention": "<tweet index or 'unknown'>",
            "sampleTweetIds": [<tweet indices mentioning this entity>],
            "importance": "critical|high|medium|low"
        }
    ],
    "relationships": [
        {
            "source": "Entity A name",
            "target": "Entity B name",
            "relationship": "Description of relationship (e.g., 'accused by', 'allied with', 'located in')",
            "strength": <1-10>
        }
    ],
    "summary": "2-3 sentence overview of the key entities and their roles in this narrative"
}

IMPORTANCE LEVELS:
- CRITICAL: Central to the narrative, mentioned frequently, key decision-maker
- HIGH: Significant player, directly involved, mentioned multiple times
- MEDIUM: Supporting role, mentioned several times
- LOW: Peripheral mention, background context`;

    try {
        const response = await fetch(XAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'grok-3-latest',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
            }),
        });

        if (!response.ok) {
            throw new Error(`Grok API error: ${response.status}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        const result = JSON.parse(cleanContent);

        // Map tweet indices to actual IDs
        const entitiesWithIds = result.entities.map((entity: any) => ({
            ...entity,
            sampleTweetIds: (entity.sampleTweetIds || []).map((idx: number) => 
                tweets[idx - 1]?.id || `unknown_${idx}`
            ),
        }));

        // Group by type
        const topEntitiesByType = {
            people: entitiesWithIds.filter((e: TrackedEntity) => e.type === 'person').slice(0, 5),
            organizations: entitiesWithIds.filter((e: TrackedEntity) => e.type === 'organization').slice(0, 5),
            locations: entitiesWithIds.filter((e: TrackedEntity) => e.type === 'location').slice(0, 5),
            events: entitiesWithIds.filter((e: TrackedEntity) => e.type === 'event').slice(0, 5),
        };

        return {
            entities: entitiesWithIds,
            relationships: result.relationships || [],
            summary: result.summary || '',
            topEntitiesByType,
        };
    } catch (error) {
        console.error('Entity extraction error:', error);
        return {
            entities: [],
            relationships: [],
            summary: 'Unable to extract entities due to an error.',
            topEntitiesByType: { people: [], organizations: [], locations: [], events: [] },
        };
    }
}

// ============================================
// NARRATIVE COMPARISON
// ============================================

export interface NarrativeAnalysis {
    id: string;
    title: string;
    perspective: string;
    mainClaims: string[];
    keyEntities: string[];
    sentiment: number;
    tone: string;
    sourceTypes: string[];
    sampleQuotes: string[];
}

export interface NarrativeComparisonResult {
    topic: string;
    narrative1: NarrativeAnalysis;
    narrative2: NarrativeAnalysis;
    commonGround: string[];
    keyDifferences: string[];
    directContradictions: string[];
    tensionPoints: string[];
    overlapScore: number;
    credibilityAssessment: {
        narrative1Score: number;
        narrative2Score: number;
        reasoning: string;
    };
    verdict: string;
}

/**
 * Auto-detect and compare opposing narratives from tweets
 */
export async function compareNarratives(
    tweets: { id: string; text: string; username: string; isVerified?: boolean }[],
    topic: string,
    apiKey: string
): Promise<NarrativeComparisonResult> {
    const tweetTexts = tweets.slice(0, 60).map((t, i) => 
        `[${i + 1}] @${t.username}${t.isVerified ? ' ✓' : ''}: "${t.text}"`
    ).join('\n');

    const prompt = `You are an OSINT analyst. Analyze these ${tweets.length} posts about "${topic}" and identify TWO OPPOSING NARRATIVES or perspectives being presented.

POSTS:
${tweetTexts}

TASK: 
1. Identify the two main competing narratives/perspectives in this discourse
2. Summarize each narrative's position, claims, and tone
3. Find common ground, differences, and direct contradictions
4. Assess credibility of each narrative

Respond with ONLY valid JSON (no markdown):
{
    "topic": "${topic}",
    "narrative1": {
        "id": "perspective_a",
        "title": "Short title for this perspective (e.g., 'Pro-Government View')",
        "perspective": "One paragraph summary of this viewpoint",
        "mainClaims": ["Claim 1", "Claim 2", "Claim 3"],
        "keyEntities": ["People/orgs associated with this view"],
        "sentiment": <0-10, where 0=very negative about topic, 10=very positive>,
        "tone": "aggressive|defensive|neutral|emotional|factual|propaganda",
        "sourceTypes": ["Types of accounts pushing this narrative"],
        "sampleQuotes": ["Direct quote from posts", "Another quote"]
    },
    "narrative2": {
        "id": "perspective_b", 
        "title": "Short title for opposing perspective",
        "perspective": "One paragraph summary of this viewpoint",
        "mainClaims": ["Claim 1", "Claim 2", "Claim 3"],
        "keyEntities": ["People/orgs associated with this view"],
        "sentiment": <0-10>,
        "tone": "aggressive|defensive|neutral|emotional|factual|propaganda",
        "sourceTypes": ["Types of accounts pushing this narrative"],
        "sampleQuotes": ["Direct quote", "Another quote"]
    },
    "commonGround": ["Facts/claims both sides agree on"],
    "keyDifferences": ["Major points of disagreement that aren't contradictions"],
    "directContradictions": ["Claims that directly contradict each other"],
    "tensionPoints": ["Emotionally charged points of conflict"],
    "overlapScore": <0-100, percentage of agreement>,
    "credibilityAssessment": {
        "narrative1Score": <0-100>,
        "narrative2Score": <0-100>,
        "reasoning": "Brief explanation of credibility assessment"
    },
    "verdict": "2-3 sentence balanced assessment of the discourse"
}

If there aren't clearly opposing narratives, identify the dominant narrative vs skeptics/critics.`;

    try {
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
        const content = data.choices?.[0]?.message?.content || '';
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        return JSON.parse(cleanContent);
    } catch (error) {
        console.error('Narrative comparison error:', error);
        return {
            topic,
            narrative1: { id: 'n1', title: 'Perspective A', perspective: '', mainClaims: [], keyEntities: [], sentiment: 5, tone: 'unknown', sourceTypes: [], sampleQuotes: [] },
            narrative2: { id: 'n2', title: 'Perspective B', perspective: '', mainClaims: [], keyEntities: [], sentiment: 5, tone: 'unknown', sourceTypes: [], sampleQuotes: [] },
            commonGround: [],
            keyDifferences: [],
            directContradictions: [],
            tensionPoints: [],
            overlapScore: 0,
            credibilityAssessment: { narrative1Score: 0, narrative2Score: 0, reasoning: 'Error during analysis' },
            verdict: 'Unable to compare narratives due to an error.',
        };
    }
}
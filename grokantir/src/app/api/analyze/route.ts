// ============================================
// GROKANTIR - Analysis API Route
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { analyzeWithGrok, summarizeCluster } from '@/lib/grok';
import { estimateCoordinates } from '@/lib/twitter';
import type { Tweet, AnalyzedTweet, NarrativeCluster, MapMarker, TweetAnalysis } from '@/types';

interface AnalyzeRequestBody {
    tweets: Tweet[];
    query: string;
}

export async function POST(request: NextRequest) {
    const body: AnalyzeRequestBody = await request.json();
    const { tweets, query } = body;

    if (!tweets || tweets.length === 0) {
        return NextResponse.json(
            { error: 'Tweets array is required' },
            { status: 400 }
        );
    }

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
        return NextResponse.json(
            { error: 'xAI API Key not configured' },
            { status: 500 }
        );
    }

    try {
        // Analyze a sample of tweets (to manage API costs)
        const sampleSize = Math.min(tweets.length, 15);
        const sampleTweets = tweets.slice(0, sampleSize);

        // Analyze tweets in parallel (batch of 5 at a time)
        const analyzedTweets: AnalyzedTweet[] = [];
        const batchSize = 5;

        for (let i = 0; i < sampleTweets.length; i += batchSize) {
            const batch = sampleTweets.slice(i, i + batchSize);
            const analysisPromises = batch.map(async (tweet) => {
                try {
                    const { analysis } = await analyzeWithGrok(tweet.text, apiKey, query);

                    // If Grok found a location but no coordinates, try to estimate
                    if (analysis.geolocation && !analysis.geolocation.lat && tweet.location) {
                        const estimated = estimateCoordinates(tweet.location);
                        if (estimated) {
                            analysis.geolocation = {
                                ...estimated,
                                accuracy: 'estimated',
                            };
                        }
                    }

                    // Also try user location if no geolocation found
                    if (!analysis.geolocation?.lat && tweet.location) {
                        const estimated = estimateCoordinates(tweet.location);
                        if (estimated) {
                            analysis.geolocation = {
                                ...estimated,
                                accuracy: 'estimated',
                            };
                        }
                    }

                    return {
                        ...tweet,
                        analysis,
                    } as AnalyzedTweet;
                } catch (error) {
                    console.error('Failed to analyze tweet:', tweet.id, error);
                    // Return tweet with default analysis on error
                    return {
                        ...tweet,
                        analysis: {
                            mainSubject: query,
                            sentiment: 5,
                            sentimentLabel: 'neutral' as const,
                            reliability: 'low' as const,
                            narrativeCategory: 'commentary' as const,
                            entities: [],
                            claimMarkers: [],
                        },
                    } as AnalyzedTweet;
                }
            });

            const batchResults = await Promise.all(analysisPromises);
            analyzedTweets.push(...batchResults);
        }

        // Cluster tweets by narrative category
        const clusters = clusterTweets(analyzedTweets, query, apiKey);

        // Generate map markers from analyzed tweets
        const markers = generateMarkers(analyzedTweets);

        return NextResponse.json({
            analyzedTweets,
            narratives: await clusters,
            markers,
            stats: {
                totalAnalyzed: analyzedTweets.length,
                withLocation: analyzedTweets.filter(t => t.analysis.geolocation?.lat).length,
            },
        });
    } catch (error) {
        console.error('Analysis API error:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Analysis failed' },
            { status: 500 }
        );
    }
}

/**
 * Cluster tweets into narrative groups
 */
async function clusterTweets(
    tweets: AnalyzedTweet[],
    query: string,
    apiKey: string
): Promise<NarrativeCluster[]> {
    // Group by narrative category
    const categoryGroups = new Map<string, AnalyzedTweet[]>();

    for (const tweet of tweets) {
        const category = tweet.analysis.narrativeCategory;
        if (!categoryGroups.has(category)) {
            categoryGroups.set(category, []);
        }
        categoryGroups.get(category)!.push(tweet);
    }

    const clusters: NarrativeCluster[] = [];

    for (const [category, categoryTweets] of categoryGroups) {
        if (categoryTweets.length === 0) continue;

        // Generate structured summary for this cluster
        let summary: string;
        let structuredSummary: {
            summary?: string;
            status?: 'DEVELOPING' | 'STABILIZED' | 'CRITICAL';
            keyEntities?: string[];
            reliabilityScore?: number;
            riskAssessment?: string;
        } = {};

        try {
            const summaryResult = await summarizeCluster(
                categoryTweets.map(t => t.text),
                apiKey
            );
            // summaryResult is now a structured object
            summary = summaryResult.summary || `${categoryTweets.length} posts about ${query}`;
            structuredSummary = summaryResult;
        } catch {
            summary = `${categoryTweets.length} posts about ${query}`;
        }

        // Calculate aggregate sentiment
        const avgSentiment = categoryTweets.reduce((sum, t) => sum + t.analysis.sentiment, 0) / categoryTweets.length;

        // Aggregate entities
        const entityMap = new Map<string, { type: string; count: number }>();
        for (const tweet of categoryTweets) {
            for (const entity of tweet.analysis.entities) {
                const key = entity.name.toLowerCase();
                if (entityMap.has(key)) {
                    entityMap.get(key)!.count += entity.mentions;
                } else {
                    entityMap.set(key, { type: entity.type, count: entity.mentions });
                }
            }
        }

        // Find primary location
        const locationCounts = new Map<string, { coords: { lat: number; lng: number }; count: number }>();
        for (const tweet of categoryTweets) {
            if (tweet.analysis.geolocation?.lat) {
                const key = `${tweet.analysis.geolocation.lat.toFixed(1)},${tweet.analysis.geolocation.lng.toFixed(1)}`;
                if (!locationCounts.has(key)) {
                    locationCounts.set(key, {
                        coords: { lat: tweet.analysis.geolocation.lat, lng: tweet.analysis.geolocation.lng },
                        count: 0,
                    });
                }
                locationCounts.get(key)!.count++;
            }
        }

        // Get top location
        let primaryLocation: { lat: number; lng: number; accuracy: 'exact' | 'estimated' | 'region' } | undefined;
        let maxCount = 0;
        for (const [, data] of locationCounts) {
            if (data.count > maxCount) {
                maxCount = data.count;
                primaryLocation = { ...data.coords, accuracy: 'region' };
            }
        }

        // Determine reliability based on majority
        const reliabilityCounts = { high: 0, medium: 0, low: 0 };
        for (const tweet of categoryTweets) {
            reliabilityCounts[tweet.analysis.reliability]++;
        }
        const reliability = reliabilityCounts.high >= reliabilityCounts.medium && reliabilityCounts.high >= reliabilityCounts.low
            ? 'high'
            : reliabilityCounts.medium >= reliabilityCounts.low
                ? 'medium'
                : 'low';

        clusters.push({
            id: `cluster-${category}-${Date.now()}`,
            summary,
            structuredSummary, // Add structured summary data for RightPane
            category: category as NarrativeCluster['category'],
            tweetCount: categoryTweets.length,
            tweets: categoryTweets,
            sentiment: Math.round(avgSentiment),
            reliability,
            timeRange: {
                start: categoryTweets[categoryTweets.length - 1]?.timestamp || new Date().toISOString(),
                end: categoryTweets[0]?.timestamp || new Date().toISOString(),
            },
            location: primaryLocation,
            entities: Array.from(entityMap.entries())
                .map(([name, data]) => ({
                    name,
                    type: data.type as 'person' | 'organization' | 'location' | 'event',
                    mentions: data.count,
                }))
                .sort((a, b) => b.mentions - a.mentions)
                .slice(0, 10),
            primarySource: categoryTweets.find(t => t.analysis.reliability === 'high'),
        } as any);
    }

    // Sort by tweet count descending
    return clusters.sort((a, b) => b.tweetCount - a.tweetCount);
}

/**
 * Generate map markers from analyzed tweets
 */
function generateMarkers(tweets: AnalyzedTweet[]): MapMarker[] {
    const locationMap = new Map<string, { coords: { lat: number; lng: number }; tweets: AnalyzedTweet[] }>();

    for (const tweet of tweets) {
        if (!tweet.analysis.geolocation?.lat) continue;

        const key = `${tweet.analysis.geolocation.lat.toFixed(1)},${tweet.analysis.geolocation.lng.toFixed(1)}`;

        if (!locationMap.has(key)) {
            locationMap.set(key, {
                coords: {
                    lat: tweet.analysis.geolocation.lat,
                    lng: tweet.analysis.geolocation.lng,
                },
                tweets: [],
            });
        }
        locationMap.get(key)!.tweets.push(tweet);
    }

    return Array.from(locationMap.entries()).map(([key, data], index) => {
        const hasVerified = data.tweets.some(t => t.isVerified || t.analysis.reliability === 'high');
        const hasMedia = data.tweets.some(t => t.mediaUrls && t.mediaUrls.length > 0);

        return {
            id: `marker-${index}`,
            location: {
                lat: data.coords.lat,
                lng: data.coords.lng,
            },
            type: hasMedia ? 'media' : hasVerified ? 'verified' : data.tweets.length > 5 ? 'cluster' : 'unverified',
            count: data.tweets.length,
        };
    });
}

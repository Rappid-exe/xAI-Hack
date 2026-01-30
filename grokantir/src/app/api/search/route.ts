// ============================================
// GROKANTIR - Search API Route
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { searchTweets, aggregateByLocation, aggregateByCountry, buildRelationships, getTimeRangeFromPreset, TimeRangePreset, TimeRange } from '@/lib/twitter';

const COUNTRY_MENTION_THRESHOLD = 10;

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('query');
    const maxResults = parseInt(searchParams.get('maxResults') || '500', 10);
    const timePreset = searchParams.get('timeRange') as TimeRangePreset | null;
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');

    if (!query) {
        return NextResponse.json(
            { error: 'Query parameter is required' },
            { status: 400 }
        );
    }

    const bearerToken = process.env.X_API_BEARER_TOKEN;
    if (!bearerToken) {
        return NextResponse.json(
            { error: 'X API Bearer Token not configured' },
            { status: 500 }
        );
    }

    // Determine time range
    // NOTE: Time range is disabled for now because system date may not match Twitter's real time
    // Twitter API returns no results if dates are in the "future" from its perspective
    let timeRange: TimeRange | undefined = undefined;
    
    // Only use time range if explicitly requested via custom start/end times (not presets)
    // This allows manual override while avoiding system date issues with presets
    if (startTime || endTime) {
        timeRange = { startTime: startTime || undefined, endTime: endTime || undefined };
    }
    
    // Log for debugging
    console.log(`[Search API] Query: ${query}, TimePreset: ${timePreset}, TimeRange:`, timeRange || 'default (no filter)');

    try {
        const tweets = await searchTweets(query, bearerToken, maxResults, timeRange);
        const locationAggregation = aggregateByLocation(tweets);
        const countryAggregation = aggregateByCountry(tweets);
        const relationships = buildRelationships(tweets);

        // Convert location Map to array for heatmap
        const heatmapData = Array.from(locationAggregation.entries()).map(([key, value]) => ({
            key,
            lat: value.coords.lat,
            lng: value.coords.lng,
            count: value.count,
            intensity: Math.min(value.count / 10, 1),
        }));

        // Convert country Map to array for choropleth
        const countryData = Array.from(countryAggregation.entries())
            .map(([countryCode, data]) => ({
                countryCode,
                count: data.count,
                meetsThreshold: data.count >= COUNTRY_MENTION_THRESHOLD,
            }))
            .filter(c => c.meetsThreshold)
            .sort((a, b) => b.count - a.count);

        const maxCount = countryData.length > 0 ? countryData[0].count : 1;

        const countryDataWithIntensity = countryData.map(c => ({
            ...c,
            intensity: c.count / maxCount,
        }));

        // Build GeoJSON for relationship lines
        const relationshipGeoJSON = {
            type: 'FeatureCollection' as const,
            features: relationships.map(rel => ({
                type: 'Feature' as const,
                geometry: {
                    type: 'LineString' as const,
                    coordinates: [rel.origin, rel.destination],
                },
                properties: {
                    originCountry: rel.originCountry,
                    destinationCountry: rel.destinationCountry,
                    count: rel.count,
                },
            })),
        };

        return NextResponse.json({
            tweets,
            heatmapData,
            countryData: countryDataWithIntensity,
            relationshipData: relationshipGeoJSON,
            totalCount: tweets.length,
            locatedCount: heatmapData.reduce((sum, d) => sum + d.count, 0),
            countriesAboveThreshold: countryData.length,
            relationshipCount: relationships.length,
            timeRange: timeRange || { label: '7 Days (default)' },
        });
    } catch (error) {
        console.error('Search API error:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Search failed' },
            { status: 500 }
        );
    }
}

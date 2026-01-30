// ============================================
// GROKANTIR - X (Twitter) API Client
// ============================================

import type { Tweet } from '@/types';

const X_API_BASE = 'https://api.twitter.com/2';

interface TwitterSearchResponse {
    data?: TwitterTweet[];
    includes?: {
        users?: TwitterUser[];
        media?: TwitterMedia[];
    };
    meta?: {
        result_count: number;
        next_token?: string;
    };
}

interface TwitterTweet {
    id: string;
    text: string;
    created_at: string;
    author_id: string;
    public_metrics?: {
        retweet_count: number;
        like_count: number;
        reply_count: number;
    };
    geo?: {
        place_id?: string;
        coordinates?: {
            type: string;
            coordinates: [number, number];
        };
    };
    attachments?: {
        media_keys?: string[];
    };
    referenced_tweets?: Array<{
        type: 'retweeted' | 'quoted' | 'replied_to';
        id: string;
    }>;
}

interface TwitterUser {
    id: string;
    username: string;
    name: string;
    verified?: boolean;
    location?: string;
    profile_image_url?: string;
}

interface TwitterMedia {
    media_key: string;
    type: 'photo' | 'video' | 'animated_gif';
    url?: string;
    preview_image_url?: string;
}

// Common location patterns to coordinate and country code mapping
const LOCATION_DATA: Record<string, { lat: number; lng: number; countryCode: string }> = {
    // Major cities and regions (mapped to their country)
    'new york': { lat: 40.7128, lng: -74.0060, countryCode: 'USA' },
    'nyc': { lat: 40.7128, lng: -74.0060, countryCode: 'USA' },
    'los angeles': { lat: 34.0522, lng: -118.2437, countryCode: 'USA' },
    'la': { lat: 34.0522, lng: -118.2437, countryCode: 'USA' },
    'london': { lat: 51.5074, lng: -0.1278, countryCode: 'GBR' },
    'paris': { lat: 48.8566, lng: 2.3522, countryCode: 'FRA' },
    'tokyo': { lat: 35.6762, lng: 139.6503, countryCode: 'JPN' },
    'berlin': { lat: 52.5200, lng: 13.4050, countryCode: 'DEU' },
    'sydney': { lat: -33.8688, lng: 151.2093, countryCode: 'AUS' },
    'toronto': { lat: 43.6532, lng: -79.3832, countryCode: 'CAN' },
    'dubai': { lat: 25.2048, lng: 55.2708, countryCode: 'ARE' },
    'singapore': { lat: 1.3521, lng: 103.8198, countryCode: 'SGP' },
    'mumbai': { lat: 19.0760, lng: 72.8777, countryCode: 'IND' },
    'delhi': { lat: 28.6139, lng: 77.2090, countryCode: 'IND' },
    'moscow': { lat: 55.7558, lng: 37.6173, countryCode: 'RUS' },
    'beijing': { lat: 39.9042, lng: 116.4074, countryCode: 'CHN' },
    'shanghai': { lat: 31.2304, lng: 121.4737, countryCode: 'CHN' },
    'seoul': { lat: 37.5665, lng: 126.9780, countryCode: 'KOR' },
    'mexico city': { lat: 19.4326, lng: -99.1332, countryCode: 'MEX' },
    'são paulo': { lat: -23.5505, lng: -46.6333, countryCode: 'BRA' },
    'sao paulo': { lat: -23.5505, lng: -46.6333, countryCode: 'BRA' },
    'cairo': { lat: 30.0444, lng: 31.2357, countryCode: 'EGY' },
    'istanbul': { lat: 41.0082, lng: 28.9784, countryCode: 'TUR' },
    'jakarta': { lat: -6.2088, lng: 106.8456, countryCode: 'IDN' },
    'lagos': { lat: 6.5244, lng: 3.3792, countryCode: 'NGA' },
    'johannesburg': { lat: -26.2041, lng: 28.0473, countryCode: 'ZAF' },
    'washington': { lat: 38.9072, lng: -77.0369, countryCode: 'USA' },
    'dc': { lat: 38.9072, lng: -77.0369, countryCode: 'USA' },
    'chicago': { lat: 41.8781, lng: -87.6298, countryCode: 'USA' },
    'san francisco': { lat: 37.7749, lng: -122.4194, countryCode: 'USA' },
    'sf': { lat: 37.7749, lng: -122.4194, countryCode: 'USA' },
    'miami': { lat: 25.7617, lng: -80.1918, countryCode: 'USA' },
    'boston': { lat: 42.3601, lng: -71.0589, countryCode: 'USA' },
    'seattle': { lat: 47.6062, lng: -122.3321, countryCode: 'USA' },
    'denver': { lat: 39.7392, lng: -104.9903, countryCode: 'USA' },
    'atlanta': { lat: 33.7490, lng: -84.3880, countryCode: 'USA' },
    'houston': { lat: 29.7604, lng: -95.3698, countryCode: 'USA' },
    'dallas': { lat: 32.7767, lng: -96.7970, countryCode: 'USA' },
    'phoenix': { lat: 33.4484, lng: -112.0740, countryCode: 'USA' },
    'philadelphia': { lat: 39.9526, lng: -75.1652, countryCode: 'USA' },
    'austin': { lat: 30.2672, lng: -97.7431, countryCode: 'USA' },
    // Countries
    'usa': { lat: 39.8283, lng: -98.5795, countryCode: 'USA' },
    'united states': { lat: 39.8283, lng: -98.5795, countryCode: 'USA' },
    'america': { lat: 39.8283, lng: -98.5795, countryCode: 'USA' },
    'uk': { lat: 55.3781, lng: -3.4360, countryCode: 'GBR' },
    'united kingdom': { lat: 55.3781, lng: -3.4360, countryCode: 'GBR' },
    'england': { lat: 52.3555, lng: -1.1743, countryCode: 'GBR' },
    'canada': { lat: 56.1304, lng: -106.3468, countryCode: 'CAN' },
    'australia': { lat: -25.2744, lng: 133.7751, countryCode: 'AUS' },
    'germany': { lat: 51.1657, lng: 10.4515, countryCode: 'DEU' },
    'france': { lat: 46.2276, lng: 2.2137, countryCode: 'FRA' },
    'japan': { lat: 36.2048, lng: 138.2529, countryCode: 'JPN' },
    'china': { lat: 35.8617, lng: 104.1954, countryCode: 'CHN' },
    'india': { lat: 20.5937, lng: 78.9629, countryCode: 'IND' },
    'brazil': { lat: -14.2350, lng: -51.9253, countryCode: 'BRA' },
    'russia': { lat: 61.5240, lng: 105.3188, countryCode: 'RUS' },
    'ukraine': { lat: 48.3794, lng: 31.1656, countryCode: 'UKR' },
    'kyiv': { lat: 50.4501, lng: 30.5234, countryCode: 'UKR' },
    'kiev': { lat: 50.4501, lng: 30.5234, countryCode: 'UKR' },
    'kharkiv': { lat: 49.9935, lng: 36.2304, countryCode: 'UKR' },
    'odesa': { lat: 46.4825, lng: 30.7233, countryCode: 'UKR' },
    'poland': { lat: 51.9194, lng: 19.1451, countryCode: 'POL' },
    'warsaw': { lat: 52.2297, lng: 21.0122, countryCode: 'POL' },
    'spain': { lat: 40.4637, lng: -3.7492, countryCode: 'ESP' },
    'italy': { lat: 41.8719, lng: 12.5674, countryCode: 'ITA' },
    'rome': { lat: 41.9028, lng: 12.4964, countryCode: 'ITA' },
    'netherlands': { lat: 52.1326, lng: 5.2913, countryCode: 'NLD' },
    'sweden': { lat: 60.1282, lng: 18.6435, countryCode: 'SWE' },
    'norway': { lat: 60.4720, lng: 8.4689, countryCode: 'NOR' },
    'israel': { lat: 31.0461, lng: 34.8516, countryCode: 'ISR' },
    'tel aviv': { lat: 32.0853, lng: 34.7818, countryCode: 'ISR' },
    'jerusalem': { lat: 31.7683, lng: 35.2137, countryCode: 'ISR' },
    'iran': { lat: 32.4279, lng: 53.6880, countryCode: 'IRN' },
    'tehran': { lat: 35.6892, lng: 51.3890, countryCode: 'IRN' },
    'iraq': { lat: 33.2232, lng: 43.6793, countryCode: 'IRQ' },
    'baghdad': { lat: 33.3152, lng: 44.3661, countryCode: 'IRQ' },
    'syria': { lat: 34.8021, lng: 38.9968, countryCode: 'SYR' },
    'damascus': { lat: 33.5138, lng: 36.2765, countryCode: 'SYR' },
    'turkey': { lat: 38.9637, lng: 35.2433, countryCode: 'TUR' },
    'ankara': { lat: 39.9334, lng: 32.8597, countryCode: 'TUR' },
    'egypt': { lat: 26.8206, lng: 30.8025, countryCode: 'EGY' },
    'south africa': { lat: -30.5595, lng: 22.9375, countryCode: 'ZAF' },
    'nigeria': { lat: 9.0820, lng: 8.6753, countryCode: 'NGA' },
    'kenya': { lat: -0.0236, lng: 37.9062, countryCode: 'KEN' },
    'argentina': { lat: -38.4161, lng: -63.6167, countryCode: 'ARG' },
    'mexico': { lat: 23.6345, lng: -102.5528, countryCode: 'MEX' },
    'colombia': { lat: 4.5709, lng: -74.2973, countryCode: 'COL' },
    'chile': { lat: -35.6751, lng: -71.5430, countryCode: 'CHL' },
    'peru': { lat: -9.1900, lng: -75.0152, countryCode: 'PER' },
    'taiwan': { lat: 23.6978, lng: 120.9605, countryCode: 'TWN' },
    'hong kong': { lat: 22.3193, lng: 114.1694, countryCode: 'HKG' },
    'thailand': { lat: 15.8700, lng: 100.9925, countryCode: 'THA' },
    'bangkok': { lat: 13.7563, lng: 100.5018, countryCode: 'THA' },
    'vietnam': { lat: 14.0583, lng: 108.2772, countryCode: 'VNM' },
    'philippines': { lat: 12.8797, lng: 121.7740, countryCode: 'PHL' },
    'manila': { lat: 14.5995, lng: 120.9842, countryCode: 'PHL' },
    'malaysia': { lat: 4.2105, lng: 101.9758, countryCode: 'MYS' },
    'indonesia': { lat: -0.7893, lng: 113.9213, countryCode: 'IDN' },
    'pakistan': { lat: 30.3753, lng: 69.3451, countryCode: 'PAK' },
    'bangladesh': { lat: 23.6850, lng: 90.3563, countryCode: 'BGD' },
    'saudi arabia': { lat: 23.8859, lng: 45.0792, countryCode: 'SAU' },
    'uae': { lat: 23.4241, lng: 53.8478, countryCode: 'ARE' },
    'qatar': { lat: 25.3548, lng: 51.1839, countryCode: 'QAT' },
    'kuwait': { lat: 29.3117, lng: 47.4818, countryCode: 'KWT' },
    'nato': { lat: 50.8477, lng: 4.4066, countryCode: 'BEL' },
    'eu': { lat: 50.8503, lng: 4.3517, countryCode: 'BEL' },
    'europe': { lat: 54.5260, lng: 15.2551, countryCode: 'DEU' },
    'crimea': { lat: 45.3453, lng: 34.4997, countryCode: 'UKR' },
    'donbas': { lat: 48.0159, lng: 37.8028, countryCode: 'UKR' },
    'donetsk': { lat: 48.0159, lng: 37.8028, countryCode: 'UKR' },
    'luhansk': { lat: 48.5740, lng: 39.3078, countryCode: 'UKR' },
};

/**
 * Estimate coordinates from a location string
 */
export function estimateCoordinates(location: string): { lat: number; lng: number } | null {
    if (!location) return null;

    const normalized = location.toLowerCase().trim();

    // Direct match
    if (LOCATION_DATA[normalized]) {
        return { lat: LOCATION_DATA[normalized].lat, lng: LOCATION_DATA[normalized].lng };
    }

    // Partial match
    for (const [key, data] of Object.entries(LOCATION_DATA)) {
        if (normalized.includes(key) || key.includes(normalized)) {
            return { lat: data.lat, lng: data.lng };
        }
    }

    return null;
}

/**
 * Get country code from a location string
 */
export function getCountryCode(location: string): string | null {
    if (!location) return null;

    const normalized = location.toLowerCase().trim();

    // Direct match
    if (LOCATION_DATA[normalized]) {
        return LOCATION_DATA[normalized].countryCode;
    }

    // Partial match
    for (const [key, data] of Object.entries(LOCATION_DATA)) {
        if (normalized.includes(key) || key.includes(normalized)) {
            return data.countryCode;
        }
    }

    return null;
}

/**
 * Extract all country codes mentioned in a text string
 */
export function extractCountriesFromText(text: string): string[] {
    if (!text) return [];

    const normalized = text.toLowerCase();
    const foundCountries = new Set<string>();

    // Only match country/region names, not city names (to avoid US cities inflating USA count)
    const countryKeywords: Record<string, string> = {
        // Countries - prioritize these
        'iran': 'IRN',
        'iranian': 'IRN',
        'tehran': 'IRN',
        'ukraine': 'UKR',
        'ukrainian': 'UKR',
        'kyiv': 'UKR',
        'kiev': 'UKR',
        'russia': 'RUS',
        'russian': 'RUS',
        'moscow': 'RUS',
        'kremlin': 'RUS',
        'putin': 'RUS',
        'china': 'CHN',
        'chinese': 'CHN',
        'beijing': 'CHN',
        'israel': 'ISR',
        'israeli': 'ISR',
        'tel aviv': 'ISR',
        'jerusalem': 'ISR',
        'gaza': 'PSE',
        'palestine': 'PSE',
        'palestinian': 'PSE',
        'syria': 'SYR',
        'syrian': 'SYR',
        'damascus': 'SYR',
        'iraq': 'IRQ',
        'iraqi': 'IRQ',
        'baghdad': 'IRQ',
        'turkey': 'TUR',
        'turkish': 'TUR',
        'ankara': 'TUR',
        'north korea': 'PRK',
        'south korea': 'KOR',
        'korean': 'KOR',
        'japan': 'JPN',
        'japanese': 'JPN',
        'india': 'IND',
        'indian': 'IND',
        'pakistan': 'PAK',
        'pakistani': 'PAK',
        'afghanistan': 'AFG',
        'afghan': 'AFG',
        'saudi': 'SAU',
        'saudi arabia': 'SAU',
        'uae': 'ARE',
        'emirates': 'ARE',
        'qatar': 'QAT',
        'egypt': 'EGY',
        'egyptian': 'EGY',
        'cairo': 'EGY',
        'germany': 'DEU',
        'german': 'DEU',
        'berlin': 'DEU',
        'france': 'FRA',
        'french': 'FRA',
        'paris': 'FRA',
        'uk': 'GBR',
        'britain': 'GBR',
        'british': 'GBR',
        'england': 'GBR',
        'london': 'GBR',
        'poland': 'POL',
        'polish': 'POL',
        'warsaw': 'POL',
        'nato': 'NATO',
        'european union': 'EU',
        'eu ': 'EU',
        'brazil': 'BRA',
        'brazilian': 'BRA',
        'mexico': 'MEX',
        'mexican': 'MEX',
        'canada': 'CAN',
        'canadian': 'CAN',
        'australia': 'AUS',
        'australian': 'AUS',
        'venezuela': 'VEN',
        'cuba': 'CUB',
        'lebanon': 'LBN',
        'lebanese': 'LBN',
        'beirut': 'LBN',
        'yemen': 'YEM',
        'yemeni': 'YEM',
        'houthi': 'YEM',
        'libya': 'LBY',
        'libyan': 'LBY',
        'sudan': 'SDN',
        'nigeria': 'NGA',
        'south africa': 'ZAF',
        'ethiopia': 'ETH',
        'kenya': 'KEN',
        'taiwan': 'TWN',
        'taiwanese': 'TWN',
        'hong kong': 'HKG',
        'philippines': 'PHL',
        'indonesia': 'IDN',
        'vietnam': 'VNM',
        'thailand': 'THA',
        'myanmar': 'MMR',
        'burma': 'MMR',
        'bangladesh': 'BGD',
        'crimea': 'UKR',
        'donbas': 'UKR',
        'donetsk': 'UKR',
        'luhansk': 'UKR',
        'kharkiv': 'UKR',
        'odesa': 'UKR',
        // USA only if explicitly mentioned (not inferred from cities)
        'united states': 'USA',
        'america': 'USA',
        'american': 'USA',
        'washington dc': 'USA',
        'white house': 'USA',
        'pentagon': 'USA',
        'congress': 'USA',
        'biden': 'USA',
        'trump': 'USA',
    };

    for (const [keyword, code] of Object.entries(countryKeywords)) {
        // Use word boundary matching for short keywords to avoid false positives
        if (keyword.length <= 3) {
            const regex = new RegExp(`\\b${keyword}\\b`, 'i');
            if (regex.test(normalized)) {
                foundCountries.add(code);
            }
        } else if (normalized.includes(keyword)) {
            foundCountries.add(code);
        }
    }

    return Array.from(foundCountries);
}

/**
 * Aggregate tweets by country code for choropleth
 * Extracts countries MENTIONED in tweet text, not user location
 */
export function aggregateByCountry(tweets: Tweet[]): Map<string, { count: number; tweets: Tweet[] }> {
    const countryMap = new Map<string, { count: number; tweets: Tweet[] }>();

    for (const tweet of tweets) {
        // Extract countries mentioned in the tweet TEXT
        const mentionedCountries = extractCountriesFromText(tweet.text);

        for (const countryCode of mentionedCountries) {
            if (countryMap.has(countryCode)) {
                const existing = countryMap.get(countryCode)!;
                existing.count++;
                existing.tweets.push(tweet);
            } else {
                countryMap.set(countryCode, {
                    count: 1,
                    tweets: [tweet],
                });
            }
        }
    }

    return countryMap;
}

/**
 * Calculate OSINT relevance score for a tweet
 */
function calculateTweetScore(tweet: Tweet): number {
    let score = 0;

    // Media = high value (eyewitness potential)
    if (tweet.mediaUrls && tweet.mediaUrls.length > 0) score += 50;

    // Verified accounts = authority
    if (tweet.isVerified) score += 30;

    // User has location = potential geolocation
    if (tweet.location) score += 20;

    // Engagement signals
    score += Math.log10((tweet.retweetCount || 0) + 1) * 5;
    score += Math.log10((tweet.likeCount || 0) + 1) * 2;

    // Recency bonus (tweets from last 2 hours get boost)
    const tweetAge = Date.now() - new Date(tweet.timestamp).getTime();
    const twoHours = 2 * 60 * 60 * 1000;
    if (tweetAge < twoHours) score += 15;

    return score;
}

/**
 * Time range options for search
 */
export interface TimeRange {
    startTime?: string; // ISO 8601 format
    endTime?: string;   // ISO 8601 format
}

/**
 * Predefined time range presets
 */
export const TIME_RANGE_PRESETS = {
    '1h': { label: '1 Hour', hours: 1 },
    '6h': { label: '6 Hours', hours: 6 },
    '24h': { label: '24 Hours', hours: 24 },
    '3d': { label: '3 Days', hours: 72 },
    '7d': { label: '7 Days', hours: 168 },
} as const;

export type TimeRangePreset = keyof typeof TIME_RANGE_PRESETS;

/**
 * Calculate time range from preset
 */
export function getTimeRangeFromPreset(preset: TimeRangePreset): TimeRange {
    const now = new Date();
    const hoursAgo = TIME_RANGE_PRESETS[preset].hours;
    const startTime = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
    
    return {
        startTime: startTime.toISOString(),
        endTime: now.toISOString(),
    };
}

/**
 * Fetch tweets from a single stream with pagination support
 */
async function fetchStream(
    query: string,
    bearerToken: string,
    maxResults: number = 100,
    useRelevancy: boolean = false,
    maxPages: number = 1,
    timeRange?: TimeRange
): Promise<Tweet[]> {
    const allTweets: Tweet[] = [];
    let nextToken: string | undefined;
    let pagesLoaded = 0;

    while (pagesLoaded < maxPages) {
        const params = new URLSearchParams({
            query,
            max_results: String(Math.min(maxResults, 100)),
            'tweet.fields': 'created_at,public_metrics,geo,author_id,attachments,referenced_tweets',
            'user.fields': 'username,name,verified,location,profile_image_url',
            'media.fields': 'url,preview_image_url,type',
            expansions: 'author_id,attachments.media_keys,referenced_tweets.id,referenced_tweets.id.author_id',
        });

        // Add time range if specified
        if (timeRange?.startTime) {
            params.set('start_time', timeRange.startTime);
        }
        if (timeRange?.endTime) {
            params.set('end_time', timeRange.endTime);
        }

        // Use relevancy sorting to get more engaged tweets
        if (useRelevancy) {
            params.set('sort_order', 'relevancy');
        }

        // Add pagination token if we have one
        if (nextToken) {
            params.set('pagination_token', nextToken);
        }

        const response = await fetch(`${X_API_BASE}/tweets/search/recent?${params}`, {
            headers: { 'Authorization': `Bearer ${bearerToken}` },
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Stream query failed: ${query}`);
            console.error(`Status: ${response.status}, Error: ${errorText}`);
            break;
        }

        const data: TwitterSearchResponse = await response.json();
        if (!data.data || data.data.length === 0) break;

        const userMap = new Map<string, TwitterUser>();
        if (data.includes?.users) {
            for (const user of data.includes.users) {
                userMap.set(user.id, user);
            }
        }

        const mediaMap = new Map<string, TwitterMedia>();
        if (data.includes?.media) {
            for (const media of data.includes.media) {
                mediaMap.set(media.media_key, media);
            }
        }

        const tweets = data.data.map((tweet): Tweet => {
            const user = userMap.get(tweet.author_id);

            const mediaUrls: string[] = [];
            if (tweet.attachments?.media_keys) {
                for (const key of tweet.attachments.media_keys) {
                    const media = mediaMap.get(key);
                    if (media) {
                        const url = media.url || media.preview_image_url;
                        if (url) mediaUrls.push(url);
                    }
                }
            }

            // Extract referenced tweet info for network graph
            let referencedTweetId: string | undefined;
            let referenceType: 'retweet' | 'quote' | 'reply' | undefined;
            if (tweet.referenced_tweets && tweet.referenced_tweets.length > 0) {
                const ref = tweet.referenced_tweets[0];
                referencedTweetId = ref.id;
                referenceType = ref.type === 'retweeted' ? 'retweet' 
                    : ref.type === 'quoted' ? 'quote' 
                    : ref.type === 'replied_to' ? 'reply' : undefined;
            }

            return {
                id: tweet.id,
                text: tweet.text,
                timestamp: tweet.created_at,
                userId: tweet.author_id,
                username: user?.username || 'unknown',
                displayName: user?.name || 'Unknown User',
                isVerified: user?.verified || false,
                location: user?.location,
                mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
                profileImageUrl: user?.profile_image_url,
                retweetCount: tweet.public_metrics?.retweet_count || 0,
                likeCount: tweet.public_metrics?.like_count || 0,
                replyCount: tweet.public_metrics?.reply_count || 0,
                referencedTweetId,
                referenceType,
            };
        });

        allTweets.push(...tweets);
        pagesLoaded++;

        // Check if there's more data
        nextToken = data.meta?.next_token;
        if (!nextToken) break;

        // Small delay to avoid rate limiting
        if (pagesLoaded < maxPages) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    return allTweets;
}

/**
 * Multi-stream tweet search with OSINT prioritization
 * 
 * Fetches from multiple parallel streams with pagination:
 * 1. Eyewitness: tweets with media (photos/videos)
 * 2. Authority: verified accounts
 * 3. General: recent tweets for coverage
 * 4. Chronological: for timeline spread
 * 5. Quotes: for network graph connections
 * 6. Replies: for network graph connections
 * 
 * Then deduplicates, scores, and returns top results
 */
export async function searchTweets(
    query: string,
    bearerToken: string,
    maxResults: number = 500,
    timeRange?: TimeRange
): Promise<Tweet[]> {
    const baseQuery = `${query} -is:retweet lang:en`;

    // Determine pages based on desired results (each page = ~100 tweets)
    // With X credits, we can fetch more aggressively
    const pagesPerStream = Math.max(2, Math.ceil(maxResults / 250));

    console.log(`[Twitter] Searching with time range:`, timeRange || 'default (7 days)');

    // Parallel stream queries with pagination for more coverage
    const streams = await Promise.all([
        // Stream 1: Eyewitness content (has media) - highest priority
        fetchStream(`${baseQuery} has:media`, bearerToken, 100, true, pagesPerStream, timeRange),

        // Stream 2: Verified/authority sources
        fetchStream(`${baseQuery} is:verified`, bearerToken, 100, true, pagesPerStream, timeRange),

        // Stream 3: General coverage by relevancy
        fetchStream(baseQuery, bearerToken, 100, true, pagesPerStream, timeRange),

        // Stream 4: Recent tweets (chronological) for timeline spread
        fetchStream(baseQuery, bearerToken, 100, false, pagesPerStream, timeRange),

        // Stream 5: Quotes for network graph connections
        fetchStream(`${query} lang:en is:quote`, bearerToken, 100, true, 1, timeRange),

        // Stream 6: Replies for network graph connections  
        fetchStream(`${query} lang:en is:reply`, bearerToken, 100, true, 1, timeRange),
    ]);

    // Flatten and deduplicate by tweet ID
    const seenIds = new Set<string>();
    const allTweets: Tweet[] = [];

    for (const stream of streams) {
        for (const tweet of stream) {
            if (!seenIds.has(tweet.id)) {
                seenIds.add(tweet.id);
                allTweets.push(tweet);
            }
        }
    }

    console.log(`[Twitter] Fetched ${allTweets.length} unique tweets from ${streams.length} streams`);

    // Score and sort by OSINT relevance
    const scoredTweets = allTweets.map(tweet => ({
        tweet,
        score: calculateTweetScore(tweet),
    }));

    scoredTweets.sort((a, b) => b.score - a.score);

    // Return top N tweets
    return scoredTweets.slice(0, maxResults).map(s => s.tweet);
}

/**
 * Aggregate tweets by geographic region for heatmap
 */
export function aggregateByLocation(tweets: Tweet[]): Map<string, { coords: { lat: number; lng: number }; count: number; tweets: Tweet[] }> {
    const locationMap = new Map<string, { coords: { lat: number; lng: number }; count: number; tweets: Tweet[] }>();

    for (const tweet of tweets) {
        if (!tweet.location) continue;

        const coords = estimateCoordinates(tweet.location);
        if (!coords) continue;

        // Use rounded coordinates as key for clustering
        const key = `${coords.lat.toFixed(1)},${coords.lng.toFixed(1)}`;

        if (locationMap.has(key)) {
            const existing = locationMap.get(key)!;
            existing.count++;
            existing.tweets.push(tweet);
        } else {
            locationMap.set(key, {
                coords,
                count: 1,
                tweets: [tweet],
            });
        }
    }

    return locationMap;
}

/**
 * Build origin-destination relationships
 * Links user location (origin) to countries mentioned in tweet (destination)
 */
export interface RelationshipLine {
    origin: [number, number]; // [lng, lat]
    destination: [number, number]; // [lng, lat]
    originCountry: string;
    destinationCountry: string;
    count: number;
}

export function buildRelationships(tweets: Tweet[]): RelationshipLine[] {
    const relationshipMap = new Map<string, RelationshipLine>();

    // Import centroids inline to avoid circular dependencies
    const COUNTRY_CENTROIDS: Record<string, [number, number]> = {
        'USA': [-95.7129, 37.0902],
        'CAN': [-106.3468, 56.1304],
        'MEX': [-102.5528, 23.6345],
        'GBR': [-3.4360, 55.3781],
        'FRA': [2.2137, 46.2276],
        'DEU': [10.4515, 51.1657],
        'ITA': [12.5674, 41.8719],
        'ESP': [-3.7492, 40.4637],
        'POL': [19.1451, 51.9194],
        'NLD': [5.2913, 52.1326],
        'RUS': [105.3188, 61.5240],
        'UKR': [31.1656, 48.3794],
        'IRN': [53.6880, 32.4279],
        'IRQ': [43.6793, 33.2232],
        'SYR': [38.9968, 34.8021],
        'ISR': [34.8516, 31.0461],
        'PSE': [35.2332, 31.9522],
        'LBN': [35.8623, 33.8547],
        'SAU': [45.0792, 23.8859],
        'ARE': [53.8478, 23.4241],
        'TUR': [35.2433, 38.9637],
        'CHN': [104.1954, 35.8617],
        'JPN': [138.2529, 36.2048],
        'KOR': [127.7669, 35.9078],
        'PRK': [127.5101, 40.3399],
        'IND': [78.9629, 20.5937],
        'PAK': [69.3451, 30.3753],
        'AFG': [67.7100, 33.9391],
        'TWN': [120.9605, 23.6978],
        'EGY': [30.8025, 26.8206],
        'NGA': [8.6753, 9.0820],
        'ZAF': [22.9375, -30.5595],
        'BRA': [-51.9253, -14.2350],
        'ARG': [-63.6167, -38.4161],
        'VEN': [-66.5897, 6.4238],
        'AUS': [133.7751, -25.2744],
        'YEM': [48.5164, 15.5527],
        'LBY': [17.2283, 26.3351],
    };

    for (const tweet of tweets) {
        // Get user's origin country from profile location
        const originCountry = getCountryCode(tweet.location || '');
        if (!originCountry) continue;

        const originCoords = COUNTRY_CENTROIDS[originCountry];
        if (!originCoords) continue;

        // Get destination countries mentioned in tweet text
        const destinationCountries = extractCountriesFromText(tweet.text);

        for (const destCountry of destinationCountries) {
            // Skip self-references (user in USA talking about USA)
            if (destCountry === originCountry) continue;

            const destCoords = COUNTRY_CENTROIDS[destCountry];
            if (!destCoords) continue;

            const key = `${originCountry}->${destCountry}`;

            if (relationshipMap.has(key)) {
                relationshipMap.get(key)!.count++;
            } else {
                relationshipMap.set(key, {
                    origin: originCoords,
                    destination: destCoords,
                    originCountry,
                    destinationCountry: destCountry,
                    count: 1,
                });
            }
        }
    }

    return Array.from(relationshipMap.values());
}


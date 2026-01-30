import { NextRequest, NextResponse } from 'next/server';
import { extractClaims } from '@/lib/grok';

export async function POST(request: NextRequest) {
    const XAI_API_KEY = process.env.XAI_API_KEY;

    if (!XAI_API_KEY) {
        return NextResponse.json(
            { error: 'xAI API key not configured' },
            { status: 500 }
        );
    }

    try {
        const body = await request.json();
        const { tweets, topic } = body;

        if (!tweets || !Array.isArray(tweets) || tweets.length === 0) {
            return NextResponse.json(
                { error: 'No tweets provided for analysis' },
                { status: 400 }
            );
        }

        if (!topic) {
            return NextResponse.json(
                { error: 'Topic is required for claim extraction' },
                { status: 400 }
            );
        }

        // Format tweets for the extraction function
        const formattedTweets = tweets.map((t: any) => ({
            id: t.id,
            text: t.text,
            timestamp: t.timestamp,
            username: t.username,
            isVerified: t.isVerified || false,
        }));

        console.log(`Extracting claims from ${formattedTweets.length} tweets for topic: "${topic}"`);

        const claimsResult = await extractClaims(formattedTweets, XAI_API_KEY, topic);

        console.log(`Extracted ${claimsResult.totalClaimsFound} claims`);

        return NextResponse.json(claimsResult);
    } catch (error) {
        console.error('Claims extraction error:', error);
        return NextResponse.json(
            { error: 'Failed to extract claims', details: String(error) },
            { status: 500 }
        );
    }
}




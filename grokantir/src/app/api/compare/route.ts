import { NextRequest, NextResponse } from 'next/server';
import { compareNarratives } from '@/lib/grok';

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

        if (!tweets || tweets.length === 0) {
            return NextResponse.json(
                { error: 'Tweets are required for narrative comparison' },
                { status: 400 }
            );
        }

        const formatted = tweets.map((t: any) => ({
            id: t.id,
            text: t.text,
            username: t.username,
            isVerified: t.isVerified,
        }));

        console.log(`Comparing narratives for "${topic}" from ${formatted.length} tweets`);

        const result = await compareNarratives(formatted, topic || 'this topic', XAI_API_KEY);

        return NextResponse.json(result);
    } catch (error) {
        console.error('Narrative comparison error:', error);
        return NextResponse.json(
            { error: 'Failed to compare narratives', details: String(error) },
            { status: 500 }
        );
    }
}
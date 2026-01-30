'use client';

import React, { useState, useMemo } from 'react';
import { Tweet } from '@/types';
import { ExtractedClaim, ClaimExtractionResult } from '@/lib/grok';

interface ClaimsViewProps {
    tweets: Tweet[];
    claimsData: ClaimExtractionResult | null;
    isLoading: boolean;
    onExtractClaims: () => void;
    onTweetSelect: (tweet: Tweet) => void;
}

const ClaimTypeIcon = ({ type }: { type: ExtractedClaim['type'] }) => {
    switch (type) {
        case 'fact':
            return (
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <span className="text-emerald-400 text-xs">✓</span>
                </div>
            );
        case 'allegation':
            return (
                <div className="w-6 h-6 rounded-full bg-orange-500/20 flex items-center justify-center">
                    <span className="text-orange-400 text-xs">!</span>
                </div>
            );
        case 'opinion':
            return (
                <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <span className="text-blue-400 text-xs">💭</span>
                </div>
            );
        case 'prediction':
            return (
                <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <span className="text-purple-400 text-xs">🔮</span>
                </div>
            );
        case 'rumor':
            return (
                <div className="w-6 h-6 rounded-full bg-rose-500/20 flex items-center justify-center">
                    <span className="text-rose-400 text-xs">?</span>
                </div>
            );
    }
};

const ConfidenceBadge = ({ confidence }: { confidence: ExtractedClaim['confidence'] }) => {
    const styles = {
        high: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
        low: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
        contradicted: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    };

    return (
        <span className={`px-2 py-0.5 text-xs rounded border ${styles[confidence]}`}>
            {confidence.toUpperCase()}
        </span>
    );
};

const ClaimCard = ({ 
    claim, 
    tweets, 
    isExpanded, 
    onToggle,
    onTweetSelect 
}: { 
    claim: ExtractedClaim; 
    tweets: Tweet[];
    isExpanded: boolean;
    onToggle: () => void;
    onTweetSelect: (tweet: Tweet) => void;
}) => {
    const sourceTweets = tweets.filter(t => claim.sampleTweetIds.includes(t.id));

    return (
        <div 
            className="bg-slate-800/50 rounded-lg border border-slate-700/50 overflow-hidden transition-all hover:border-slate-600/50"
        >
            <div 
                className="p-4 cursor-pointer"
                onClick={onToggle}
            >
                <div className="flex items-start gap-3">
                    <ClaimTypeIcon type={claim.type} />
                    <div className="flex-1 min-w-0">
                        <p className="text-slate-200 font-medium leading-tight">
                            {claim.claim}
                        </p>
                        <div className="flex items-center gap-3 mt-2">
                            <ConfidenceBadge confidence={claim.confidence} />
                            <span className="text-xs text-slate-500 capitalize">{claim.type}</span>
                            <span className="text-xs text-slate-500">
                                {claim.sourceCount} source{claim.sourceCount !== 1 ? 's' : ''}
                            </span>
                        </div>
                    </div>
                    <div className="text-slate-500">
                        <svg 
                            className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                </div>
            </div>

            {isExpanded && (
                <div className="px-4 pb-4 border-t border-slate-700/50 pt-3 space-y-3">
                    {/* Evidence */}
                    {claim.evidence.length > 0 && (
                        <div>
                            <h5 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                                Supporting Evidence
                            </h5>
                            <ul className="space-y-1">
                                {claim.evidence.map((ev, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                                        <span className="text-emerald-400">•</span>
                                        {ev}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Contradictions */}
                    {claim.contradictions.length > 0 && (
                        <div>
                            <h5 className="text-xs font-medium text-rose-400 uppercase tracking-wider mb-2">
                                Contradictions
                            </h5>
                            <ul className="space-y-1">
                                {claim.contradictions.map((con, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                                        <span className="text-rose-400">⚠</span>
                                        {con}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Source Tweets */}
                    {sourceTweets.length > 0 && (
                        <div>
                            <h5 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                                Source Posts ({sourceTweets.length})
                            </h5>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {sourceTweets.map((tweet) => (
                                    <div 
                                        key={tweet.id}
                                        onClick={() => onTweetSelect(tweet)}
                                        className="p-2 bg-slate-900/50 rounded text-xs text-slate-400 cursor-pointer hover:bg-slate-800/50 transition-colors"
                                    >
                                        <span className="text-cyan-400">@{tweet.username}</span>
                                        {tweet.isVerified && <span className="text-blue-400 ml-1">✓</span>}
                                        <p className="mt-1 text-slate-300 line-clamp-2">{tweet.text}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default function ClaimsView({ 
    tweets, 
    claimsData, 
    isLoading, 
    onExtractClaims,
    onTweetSelect 
}: ClaimsViewProps) {
    const [expandedClaim, setExpandedClaim] = useState<string | null>(null);
    const [filterType, setFilterType] = useState<ExtractedClaim['type'] | 'all'>('all');
    const [filterConfidence, setFilterConfidence] = useState<ExtractedClaim['confidence'] | 'all'>('all');
    const [sortBy, setSortBy] = useState<'confidence' | 'sources'>('confidence');

    const filteredClaims = useMemo(() => {
        if (!claimsData?.claims) return [];
        
        let claims = [...claimsData.claims];
        
        if (filterType !== 'all') {
            claims = claims.filter(c => c.type === filterType);
        }
        
        if (filterConfidence !== 'all') {
            claims = claims.filter(c => c.confidence === filterConfidence);
        }
        
        // Sort
        const confidenceOrder = { high: 0, medium: 1, low: 2, contradicted: 3 };
        claims.sort((a, b) => {
            if (sortBy === 'confidence') {
                return confidenceOrder[a.confidence] - confidenceOrder[b.confidence];
            }
            return b.sourceCount - a.sourceCount;
        });
        
        return claims;
    }, [claimsData, filterType, filterConfidence, sortBy]);

    if (tweets.length === 0) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="text-center text-slate-500">
                    <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-lg font-medium">No data to analyze</p>
                    <p className="text-sm mt-2">Search for a topic to extract claims</p>
                </div>
            </div>
        );
    }

    if (!claimsData && !isLoading) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="text-center max-w-md">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                        <svg className="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-200 mb-2">Claim Extraction</h3>
                    <p className="text-slate-400 mb-6">
                        Analyze {tweets.length} posts to identify factual claims, allegations, and rumors.
                        Grok AI will assess confidence and find contradictions.
                    </p>
                    <button
                        onClick={onExtractClaims}
                        className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-medium hover:from-cyan-400 hover:to-blue-400 transition-all shadow-lg shadow-cyan-500/20"
                    >
                        Extract Claims
                    </button>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="h-full flex items-center justify-center">
                <div className="text-center">
                    <div className="relative w-20 h-20 mx-auto mb-6">
                        <div className="absolute inset-0 rounded-full border-2 border-slate-700"></div>
                        <div className="absolute inset-0 rounded-full border-2 border-cyan-500 border-t-transparent animate-spin"></div>
                        <div className="absolute inset-3 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
                    </div>
                    <h3 className="text-lg font-medium text-slate-200 mb-2">Analyzing Claims</h3>
                    <p className="text-slate-500 text-sm">Grok is extracting and verifying claims...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col overflow-hidden bg-slate-900/30">
            {/* Header Stats */}
            <div className="p-4 border-b border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-200">
                        Extracted Claims
                    </h3>
                    <button
                        onClick={onExtractClaims}
                        className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                        ↻ Re-analyze
                    </button>
                </div>

                {/* Summary */}
                {claimsData?.summary && (
                    <p className="text-sm text-slate-400 mb-4 leading-relaxed">
                        {claimsData.summary}
                    </p>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-4 gap-2">
                    <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                        <div className="text-2xl font-bold text-slate-200">
                            {claimsData?.totalClaimsFound || 0}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">Total Claims</div>
                    </div>
                    <div className="bg-emerald-500/10 rounded-lg p-3 text-center border border-emerald-500/20">
                        <div className="text-2xl font-bold text-emerald-400">
                            {claimsData?.verifiedCount || 0}
                        </div>
                        <div className="text-xs text-emerald-500/70 mt-1">High Confidence</div>
                    </div>
                    <div className="bg-amber-500/10 rounded-lg p-3 text-center border border-amber-500/20">
                        <div className="text-2xl font-bold text-amber-400">
                            {claimsData?.unverifiedCount || 0}
                        </div>
                        <div className="text-xs text-amber-500/70 mt-1">Unverified</div>
                    </div>
                    <div className="bg-rose-500/10 rounded-lg p-3 text-center border border-rose-500/20">
                        <div className="text-2xl font-bold text-rose-400">
                            {claimsData?.contradictedCount || 0}
                        </div>
                        <div className="text-xs text-rose-500/70 mt-1">Contradicted</div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="p-3 border-b border-slate-700/50 flex items-center gap-3 text-xs">
                <span className="text-slate-500">Filter:</span>
                <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="bg-slate-800 text-slate-300 rounded px-2 py-1 border border-slate-700 focus:outline-none focus:border-cyan-500"
                >
                    <option value="all">All Types</option>
                    <option value="fact">Facts</option>
                    <option value="allegation">Allegations</option>
                    <option value="opinion">Opinions</option>
                    <option value="prediction">Predictions</option>
                    <option value="rumor">Rumors</option>
                </select>
                <select
                    value={filterConfidence}
                    onChange={(e) => setFilterConfidence(e.target.value as any)}
                    className="bg-slate-800 text-slate-300 rounded px-2 py-1 border border-slate-700 focus:outline-none focus:border-cyan-500"
                >
                    <option value="all">All Confidence</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                    <option value="contradicted">Contradicted</option>
                </select>
                <span className="text-slate-500 ml-auto">Sort:</span>
                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-slate-800 text-slate-300 rounded px-2 py-1 border border-slate-700 focus:outline-none focus:border-cyan-500"
                >
                    <option value="confidence">Confidence</option>
                    <option value="sources">Sources</option>
                </select>
            </div>

            {/* Claims List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {filteredClaims.length === 0 ? (
                    <div className="text-center text-slate-500 py-8">
                        No claims match your filters
                    </div>
                ) : (
                    filteredClaims.map((claim) => (
                        <ClaimCard
                            key={claim.id}
                            claim={claim}
                            tweets={tweets}
                            isExpanded={expandedClaim === claim.id}
                            onToggle={() => setExpandedClaim(
                                expandedClaim === claim.id ? null : claim.id
                            )}
                            onTweetSelect={onTweetSelect}
                        />
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-700/50 text-xs text-slate-500 text-center">
                Showing {filteredClaims.length} of {claimsData?.claims.length || 0} claims • 
                Analyzed from {tweets.length} posts
            </div>
        </div>
    );
}




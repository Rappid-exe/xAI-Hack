'use client';

import type { NarrativeCluster, AnalyzedTweet, Entity } from '@/types';
import { formatTimestamp, getCategoryLabel, getCategoryBadgeClass, getSentimentColor, getReliabilityColor } from '@/lib/utils';

interface RightPaneProps {
    selectedNarrative: NarrativeCluster | null;
    selectedTweet: AnalyzedTweet | null;
    onSelectTweet: (tweet: AnalyzedTweet | null) => void;
    isAnalyzing?: boolean;
}

export default function RightPane({
    selectedNarrative,
    selectedTweet,
    onSelectTweet,
    isAnalyzing = false,
}: RightPaneProps) {
    // Show tweet detail or narrative detail
    if (selectedTweet) {
        return (
            <div className="panel">
                <div className="panel-header">
                    <span className="panel-title">Analysis</span>
                    <button
                        onClick={() => onSelectTweet(null)}
                        className="btn-ghost"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                    >
                        ← Back
                    </button>
                </div>
                <div className="panel-content">
                    <TweetDetail tweet={selectedTweet} />
                </div>
            </div>
        );
    }

    if (selectedNarrative) {
        return (
            <div className="panel">
                <div className="panel-header">
                    <span className="panel-title">Narrative Details</span>
                </div>
                <div className="panel-content">
                    <NarrativeDetail
                        narrative={selectedNarrative}
                        onSelectTweet={onSelectTweet}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="panel">
            <div className="panel-header">
                <span className="panel-title">Details</span>
            </div>
            <div className="panel-content" style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                textAlign: 'center',
                color: 'var(--text-muted)',
            }}>
                {isAnalyzing ? (
                    <>
                        <div className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '50%', marginBottom: '16px' }} />
                        <p style={{ fontSize: '13px' }}>Analyzing with Grok...</p>
                    </>
                ) : (
                    <>
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" style={{ marginBottom: '16px', opacity: 0.3 }}>
                            <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z" />
                        </svg>
                        <p style={{ fontSize: '13px' }}>Select a narrative from the stream to view detailed analysis</p>
                    </>
                )}
            </div>
        </div>
    );
}

interface NarrativeDetailProps {
    narrative: NarrativeCluster;
    onSelectTweet: (tweet: AnalyzedTweet) => void;
}

function NarrativeDetail({ narrative, onSelectTweet }: NarrativeDetailProps) {
    return (
        <div>
            {/* Summary Section */}
            <div className="glass-card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span className={`badge ${getCategoryBadgeClass(narrative.category)}`}>
                        {getCategoryLabel(narrative.category)}
                    </span>
                    <span className="badge" style={{
                        background: `${getReliabilityColor(narrative.reliability)}20`,
                        color: getReliabilityColor(narrative.reliability),
                        border: `1px solid ${getReliabilityColor(narrative.reliability)}40`,
                    }}>
                        {narrative.reliability.toUpperCase()} RELIABILITY
                    </span>
                </div>
                <p style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--text-primary)' }}>
                    {narrative.summary}
                </p>
            </div>

            {/* Stats Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                marginBottom: '16px',
            }}>
                <StatCard label="Posts" value={narrative.tweetCount.toString()} />
                <StatCard
                    label="Sentiment"
                    value={`${narrative.sentiment}/10`}
                    color={getSentimentColor(narrative.sentiment)}
                />
                <StatCard
                    label="Time Span"
                    value={formatTimestamp(narrative.timeRange.start)}
                />
            </div>

            {/* Entities */}
            {narrative.entities.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>
                        Entities Mentioned
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {narrative.entities.map((entity) => (
                            <EntityBadge key={entity.name} entity={entity} />
                        ))}
                    </div>
                </div>
            )}

            {/* Primary Source */}
            {narrative.primarySource && (
                <div style={{ marginBottom: '16px' }}>
                    <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>
                        Primary Source
                    </div>
                    <TweetCard
                        tweet={narrative.primarySource}
                        onClick={() => onSelectTweet(narrative.primarySource!)}
                    />
                </div>
            )}

            {/* Related Tweets */}
            <div>
                <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>
                    Related Posts ({narrative.tweets.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {narrative.tweets.slice(0, 5).map((tweet) => (
                        <TweetCard
                            key={tweet.id}
                            tweet={tweet}
                            onClick={() => onSelectTweet(tweet)}
                            compact
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

function TweetDetail({ tweet }: { tweet: AnalyzedTweet }) {
    return (
        <div>
            {/* Tweet Content */}
            <div className="glass-card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'var(--bg-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        fontWeight: '600',
                        color: 'var(--text-secondary)',
                    }}>
                        {tweet.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {tweet.displayName}
                            {tweet.isVerified && (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--verified)">
                                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                                </svg>
                            )}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            @{tweet.username} · {formatTimestamp(tweet.timestamp)}
                        </div>
                    </div>
                </div>
                <p style={{ fontSize: '15px', lineHeight: 1.6 }}>{tweet.text}</p>
            </div>

            {/* Analysis */}
            <div style={{ marginBottom: '16px' }}>
                <div className="panel-title" style={{ marginBottom: '12px', fontSize: '11px' }}>
                    Grok Analysis
                </div>

                <div className="glass-card" style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                        MAIN SUBJECT
                    </div>
                    <div style={{ fontSize: '14px' }}>{tweet.analysis.mainSubject}</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                    <div className="glass-card">
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            SENTIMENT
                        </div>
                        <div style={{
                            fontSize: '20px',
                            fontWeight: '700',
                            color: getSentimentColor(tweet.analysis.sentiment),
                        }}>
                            {tweet.analysis.sentiment}/10
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            {tweet.analysis.sentimentLabel}
                        </div>
                    </div>
                    <div className="glass-card">
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            RELIABILITY
                        </div>
                        <div style={{
                            fontSize: '14px',
                            fontWeight: '600',
                            color: getReliabilityColor(tweet.analysis.reliability),
                            textTransform: 'uppercase',
                        }}>
                            {tweet.analysis.reliability}
                        </div>
                    </div>
                </div>

                {tweet.analysis.geolocation && (
                    <div className="glass-card" style={{ marginBottom: '8px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                            GEOLOCATION
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                            {tweet.analysis.geolocation.lat.toFixed(4)}, {tweet.analysis.geolocation.lng.toFixed(4)}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            Accuracy: {tweet.analysis.geolocation.accuracy}
                        </div>
                    </div>
                )}

                {tweet.analysis.claimMarkers.length > 0 && (
                    <div className="glass-card">
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                            CLAIMS DETECTED
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '16px' }}>
                            {tweet.analysis.claimMarkers.map((claim, i) => (
                                <li key={i} style={{ fontSize: '13px', marginBottom: '4px', color: 'var(--text-secondary)' }}>
                                    {claim}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            {/* Entities */}
            {tweet.analysis.entities.length > 0 && (
                <div>
                    <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>
                        Extracted Entities
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {tweet.analysis.entities.map((entity) => (
                            <EntityBadge key={entity.name} entity={entity} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function TweetCard({
    tweet,
    onClick,
    compact = false
}: {
    tweet: AnalyzedTweet;
    onClick?: () => void;
    compact?: boolean;
}) {
    return (
        <div
            className="narrative-block"
            onClick={onClick}
            style={compact ? { padding: '10px' } : {}}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <span style={{ fontWeight: '600', fontSize: '13px' }}>
                    {tweet.displayName}
                </span>
                {tweet.isVerified && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--verified)">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                    </svg>
                )}
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    @{tweet.username}
                </span>
            </div>
            <p style={{
                fontSize: compact ? '12px' : '13px',
                color: 'var(--text-secondary)',
                lineHeight: 1.4,
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: compact ? 2 : 3,
                WebkitBoxOrient: 'vertical',
            }}>
                {tweet.text}
            </p>
        </div>
    );
}

function StatCard({
    label,
    value,
    color
}: {
    label: string;
    value: string;
    color?: string;
}) {
    return (
        <div className="glass-card" style={{ textAlign: 'center', padding: '10px' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                {label.toUpperCase()}
            </div>
            <div style={{
                fontSize: '16px',
                fontWeight: '700',
                color: color || 'var(--text-primary)',
            }}>
                {value}
            </div>
        </div>
    );
}

function EntityBadge({ entity }: { entity: Entity }) {
    const colors: Record<string, string> = {
        person: 'var(--breaking)',
        organization: 'var(--verified)',
        location: 'var(--official)',
        event: 'var(--unverified)',
    };

    const icons: Record<string, string> = {
        person: '👤',
        organization: '🏢',
        location: '📍',
        event: '📅',
    };

    return (
        <span
            className="badge"
            style={{
                background: `${colors[entity.type]}15`,
                color: colors[entity.type],
                border: `1px solid ${colors[entity.type]}30`,
            }}
        >
            {icons[entity.type]} {entity.name}
            {entity.mentions > 1 && ` (${entity.mentions})`}
        </span>
    );
}

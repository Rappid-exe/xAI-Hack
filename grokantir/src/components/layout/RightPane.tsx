'use client';

import { useState } from 'react';
import type { NarrativeCluster, AnalyzedTweet, Entity } from '@/types';
import { formatTimestamp, getCategoryLabel, getCategoryBadgeClass, getSentimentColor, getReliabilityColor } from '@/lib/utils';

interface RightPaneProps {
    selectedNarrative: NarrativeCluster | null;
    selectedTweet: AnalyzedTweet | null;
    onSelectTweet: (tweet: AnalyzedTweet | null) => void;
    isAnalyzing?: boolean;
    onEntityClick?: (entity: string) => void;
}

export default function RightPane({
    selectedNarrative,
    selectedTweet,
    onSelectTweet,
    isAnalyzing = false,
    onEntityClick,
}: RightPaneProps) {
    const [viewMode, setViewMode] = useState<'summary' | 'media'>('summary');

    if (selectedTweet) {
        return (
            <div className="panel">
                <div className="panel-header">
                    <span className="panel-title">Analysis</span>
                    <button onClick={() => onSelectTweet(null)} className="btn-ghost" style={{ padding: '4px 8px', fontSize: '12px' }}>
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
        // Collect all media URLs from tweets in this narrative
        const allMediaUrls: { url: string; tweet: AnalyzedTweet }[] = [];
        for (const tweet of selectedNarrative.tweets) {
            if (tweet.mediaUrls) {
                for (const url of tweet.mediaUrls) {
                    allMediaUrls.push({ url, tweet });
                }
            }
        }

        return (
            <div className="panel">
                <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="panel-title">Intelligence Summary</span>
                    {/* View Mode Toggle */}
                    <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                            onClick={() => setViewMode('summary')}
                            style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                fontSize: '11px',
                                background: viewMode === 'summary' ? 'var(--accent-primary)' : 'transparent',
                                color: viewMode === 'summary' ? 'white' : 'var(--text-muted)',
                                border: viewMode === 'summary' ? 'none' : '1px solid var(--border-subtle)',
                                cursor: 'pointer',
                            }}
                        >
                            📝 Summary
                        </button>
                        <button
                            onClick={() => setViewMode('media')}
                            style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                fontSize: '11px',
                                background: viewMode === 'media' ? 'var(--accent-primary)' : 'transparent',
                                color: viewMode === 'media' ? 'white' : 'var(--text-muted)',
                                border: viewMode === 'media' ? 'none' : '1px solid var(--border-subtle)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                            }}
                        >
                            📷 Media
                            {allMediaUrls.length > 0 && (
                                <span style={{
                                    background: 'rgba(239, 68, 68, 0.8)',
                                    borderRadius: '10px',
                                    padding: '1px 6px',
                                    fontSize: '10px',
                                    fontWeight: '700',
                                }}>{allMediaUrls.length}</span>
                            )}
                        </button>
                    </div>
                </div>
                <div className="panel-content">
                    {viewMode === 'summary' ? (
                        <NarrativeDetail narrative={selectedNarrative} onSelectTweet={onSelectTweet} onEntityClick={onEntityClick} />
                    ) : (
                        <MediaGrid mediaItems={allMediaUrls} onSelectTweet={onSelectTweet} />
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="panel">
            <div className="panel-header">
                <span className="panel-title">Details</span>
            </div>
            <div className="panel-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', color: 'var(--text-muted)' }}>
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

// Media Grid Component
function MediaGrid({ mediaItems, onSelectTweet }: { mediaItems: { url: string; tweet: AnalyzedTweet }[]; onSelectTweet: (tweet: AnalyzedTweet) => void }) {
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    if (mediaItems.length === 0) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" style={{ marginBottom: '16px', opacity: 0.3 }}>
                    <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
                </svg>
                <p style={{ fontSize: '13px' }}>No media found in this narrative</p>
                <p style={{ fontSize: '11px', marginTop: '8px', opacity: 0.6 }}>Tweets with images/videos will appear here</p>
            </div>
        );
    }

    return (
        <div>
            {/* Lightbox */}
            {selectedImage && (
                <div
                    onClick={() => setSelectedImage(null)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(0,0,0,0.9)',
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'zoom-out',
                    }}
                >
                    <img
                        src={selectedImage}
                        alt="Fullscreen media"
                        style={{ maxWidth: '90%', maxHeight: '90%', borderRadius: '8px', boxShadow: '0 0 40px rgba(0,0,0,0.5)' }}
                    />
                    <button
                        style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            background: 'rgba(255,255,255,0.1)',
                            border: 'none',
                            borderRadius: '50%',
                            width: '40px',
                            height: '40px',
                            cursor: 'pointer',
                            color: 'white',
                            fontSize: '20px',
                        }}
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Grid Header */}
            <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>
                    📷 Eyewitness Media
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {mediaItems.length} items
                </span>
            </div>

            {/* Media Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '8px',
            }}>
                {mediaItems.map((item, index) => (
                    <div
                        key={`${item.url}-${index}`}
                        style={{
                            position: 'relative',
                            aspectRatio: '1',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            cursor: 'pointer',
                            background: 'var(--bg-elevated)',
                        }}
                        onClick={() => setSelectedImage(item.url)}
                    >
                        <img
                            src={item.url}
                            alt={`Media from @${item.tweet.username}`}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                transition: 'transform 0.2s',
                            }}
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                            }}
                            onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                            onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                        />
                        {/* Overlay with username */}
                        <div style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            padding: '6px 8px',
                            background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                            fontSize: '10px',
                            color: 'white',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {item.tweet.isVerified && <span>✓</span>}
                                @{item.tweet.username}
                            </div>
                        </div>
                        {/* View tweet button */}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onSelectTweet(item.tweet);
                            }}
                            style={{
                                position: 'absolute',
                                top: '6px',
                                right: '6px',
                                background: 'rgba(0,0,0,0.6)',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '4px 8px',
                                fontSize: '9px',
                                color: 'white',
                                cursor: 'pointer',
                            }}
                        >
                            View
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

interface NarrativeDetailProps {
    narrative: NarrativeCluster;
    onSelectTweet: (tweet: AnalyzedTweet) => void;
    onEntityClick?: (entity: string) => void;
}

function NarrativeDetail({ narrative, onSelectTweet, onEntityClick }: NarrativeDetailProps) {
    const structuredSummary = (narrative as any).structuredSummary as {
        summary?: string;
        status?: 'DEVELOPING' | 'STABILIZED' | 'CRITICAL';
        keyEntities?: string[];
        reliabilityScore?: number;
        riskAssessment?: string;
    } | undefined;

    const status = structuredSummary?.status || 'DEVELOPING';
    const reliabilityScore = structuredSummary?.reliabilityScore ?? 50;
    const riskAssessment = structuredSummary?.riskAssessment;
    const keyEntities = structuredSummary?.keyEntities || [];

    const statusColors = {
        CRITICAL: { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.4)', text: '#ef4444' },
        DEVELOPING: { bg: 'rgba(234, 179, 8, 0.15)', border: 'rgba(234, 179, 8, 0.4)', text: '#eab308' },
        STABILIZED: { bg: 'rgba(34, 197, 94, 0.15)', border: 'rgba(34, 197, 94, 0.4)', text: '#22c55e' },
    };

    const statusStyle = statusColors[status];

    return (
        <div>
            {/* Status Badge + Header */}
            <div className="glass-card" style={{ marginBottom: '16px', padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{
                        padding: '4px 10px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.5px',
                        background: statusStyle.bg, color: statusStyle.text, border: `1px solid ${statusStyle.border}`,
                    }}>
                        {status}
                    </span>
                    <span className={`badge ${getCategoryBadgeClass(narrative.category)}`}>
                        {getCategoryLabel(narrative.category)}
                    </span>
                </div>
                <p style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--text-primary)', marginBottom: '12px' }}>
                    {structuredSummary?.summary || narrative.summary}
                </p>
                {riskAssessment && (
                    <div style={{ padding: '10px 12px', background: 'rgba(239, 68, 68, 0.08)', borderRadius: '6px', borderLeft: '3px solid rgba(239, 68, 68, 0.6)', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>Risk: </span>{riskAssessment}
                    </div>
                )}
            </div>

            {/* Reliability Meter */}
            <div className="glass-card" style={{ marginBottom: '16px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>RELIABILITY SCORE</span>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: reliabilityScore >= 70 ? '#22c55e' : reliabilityScore >= 40 ? '#eab308' : '#ef4444' }}>{reliabilityScore}%</span>
                </div>
                <div style={{ height: '8px', background: 'var(--bg-elevated)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                        height: '100%', width: `${reliabilityScore}%`,
                        background: reliabilityScore >= 70 ? 'linear-gradient(90deg, #22c55e, #4ade80)' : reliabilityScore >= 40 ? 'linear-gradient(90deg, #eab308, #facc15)' : 'linear-gradient(90deg, #ef4444, #f87171)',
                        borderRadius: '4px', transition: 'width 0.5s ease',
                    }} />
                </div>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '16px' }}>
                <StatCard label="Posts" value={narrative.tweetCount.toString()} />
                <StatCard label="Sentiment" value={`${narrative.sentiment}/10`} color={getSentimentColor(narrative.sentiment)} />
                <StatCard label="Sources" value={narrative.tweets.length.toString()} />
            </div>

            {/* Key Entities */}
            {keyEntities.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>Key Entities</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {keyEntities.map((entity) => (
                            <span key={entity} onClick={() => onEntityClick?.(entity)} style={{ padding: '4px 10px', borderRadius: '16px', fontSize: '11px', background: 'var(--accent-primary)', color: 'white', cursor: onEntityClick ? 'pointer' : 'default' }}>
                                {entity}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Entities */}
            {narrative.entities.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>Entities Mentioned</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {narrative.entities.map((entity) => <EntityBadge key={entity.name} entity={entity} onClick={() => onEntityClick?.(entity.name)} />)}
                    </div>
                </div>
            )}

            {/* Related Tweets */}
            <div>
                <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>Related Posts ({narrative.tweets.length})</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {narrative.tweets.slice(0, 5).map((tweet) => <TweetCard key={tweet.id} tweet={tweet} onClick={() => onSelectTweet(tweet)} compact />)}
                </div>
            </div>
        </div>
    );
}

function TweetDetail({ tweet }: { tweet: AnalyzedTweet }) {
    return (
        <div>
            <div className="glass-card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                        {tweet.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {tweet.displayName}
                            {tweet.isVerified && <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--verified)"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{tweet.username} · {formatTimestamp(tweet.timestamp)}</div>
                    </div>
                </div>
                <p style={{ fontSize: '15px', lineHeight: 1.6 }}>{tweet.text}</p>

                {/* Show media if available */}
                {tweet.mediaUrls && tweet.mediaUrls.length > 0 && (
                    <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: tweet.mediaUrls.length === 1 ? '1fr' : 'repeat(2, 1fr)', gap: '8px' }}>
                        {tweet.mediaUrls.map((url, i) => (
                            <img key={i} src={url} alt="Tweet media" style={{ width: '100%', borderRadius: '8px', maxHeight: '200px', objectFit: 'cover' }} />
                        ))}
                    </div>
                )}
            </div>

            <div style={{ marginBottom: '16px' }}>
                <div className="panel-title" style={{ marginBottom: '12px', fontSize: '11px' }}>Grok Analysis</div>
                <div className="glass-card" style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>MAIN SUBJECT</div>
                    <div style={{ fontSize: '14px' }}>{tweet.analysis.mainSubject}</div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div className="glass-card">
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>SENTIMENT</div>
                        <div style={{ fontSize: '20px', fontWeight: '700', color: getSentimentColor(tweet.analysis.sentiment) }}>{tweet.analysis.sentiment}/10</div>
                    </div>
                    <div className="glass-card">
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>RELIABILITY</div>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: getReliabilityColor(tweet.analysis.reliability), textTransform: 'uppercase' }}>{tweet.analysis.reliability}</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function TweetCard({ tweet, onClick, compact = false }: { tweet: AnalyzedTweet; onClick?: () => void; compact?: boolean }) {
    return (
        <div className="narrative-block" onClick={onClick} style={compact ? { padding: '10px' } : {}}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <span style={{ fontWeight: '600', fontSize: '13px' }}>{tweet.displayName}</span>
                {tweet.isVerified && <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--verified)"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>}
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>@{tweet.username}</span>
                {tweet.mediaUrls && tweet.mediaUrls.length > 0 && <span style={{ fontSize: '10px', color: 'var(--accent-primary)' }}>📷</span>}
            </div>
            <p style={{ fontSize: compact ? '12px' : '13px', color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: compact ? 2 : 3, WebkitBoxOrient: 'vertical' }}>{tweet.text}</p>
        </div>
    );
}

function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
    return (
        <div className="glass-card" style={{ textAlign: 'center', padding: '10px' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px' }}>{label.toUpperCase()}</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: color || 'var(--text-primary)' }}>{value}</div>
        </div>
    );
}

function EntityBadge({ entity, onClick }: { entity: Entity; onClick?: () => void }) {
    const colors: Record<string, string> = { person: 'var(--breaking)', organization: 'var(--verified)', location: 'var(--official)', event: 'var(--unverified)' };
    const icons: Record<string, string> = { person: '👤', organization: '🏢', location: '📍', event: '📅' };
    return (
        <span className="badge" onClick={onClick} style={{ background: `${colors[entity.type]}15`, color: colors[entity.type], border: `1px solid ${colors[entity.type]}30`, cursor: onClick ? 'pointer' : 'default' }}>
            {icons[entity.type]} {entity.name}{entity.mentions > 1 && ` (${entity.mentions})`}
        </span>
    );
}

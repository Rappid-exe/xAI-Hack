'use client';

import { useState } from 'react';
import type { NarrativeCluster, AnalyzedTweet } from '@/types';
import { formatTimestamp, getCategoryLabel, getCategoryBadgeClass } from '@/lib/utils';

interface LeftPanelProps {
    keywords: string[];
    onAddKeyword: (keyword: string) => void;
    onRemoveKeyword: (keyword: string) => void;
    narratives: NarrativeCluster[];
    selectedNarrative: NarrativeCluster | null;
    onSelectNarrative: (narrative: NarrativeCluster) => void;
    isLive: boolean;
    onToggleLive: () => void;
}

export default function LeftPanel({
    keywords,
    onAddKeyword,
    onRemoveKeyword,
    narratives,
    selectedNarrative,
    onSelectNarrative,
    isLive,
    onToggleLive,
}: LeftPanelProps) {
    const [searchInput, setSearchInput] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchInput.trim()) {
            onAddKeyword(searchInput.trim());
            setSearchInput('');
        }
    };

    return (
        <div className="panel">
            {/* Header */}
            <div className="panel-header">
                <span className="panel-title">Control Panel</span>
                <button
                    onClick={onToggleLive}
                    className={`live-indicator ${!isLive ? 'opacity-50' : ''}`}
                    style={{ cursor: 'pointer', background: 'none', border: 'none' }}
                >
                    <span className="live-dot" />
                    {isLive ? 'LIVE' : 'PAUSED'}
                </button>
            </div>

            <div className="panel-content">
                {/* Search Input */}
                <form onSubmit={handleSubmit} style={{ marginBottom: '16px' }}>
                    <input
                        type="text"
                        className="search-input"
                        placeholder="Track keyword or topic..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </form>

                {/* Active Keywords */}
                {keywords.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                        <div className="panel-title" style={{ marginBottom: '8px', fontSize: '11px' }}>
                            Tracking
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {keywords.map((keyword) => (
                                <button
                                    key={keyword}
                                    onClick={() => onRemoveKeyword(keyword)}
                                    className="badge badge-verified"
                                    style={{ cursor: 'pointer' }}
                                    title="Click to remove"
                                >
                                    {keyword}
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                    </svg>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Narrative Stream */}
                <div>
                    <div className="panel-title" style={{ marginBottom: '12px', fontSize: '11px' }}>
                        Narrative Stream
                    </div>

                    {narratives.length === 0 ? (
                        <div style={{
                            textAlign: 'center',
                            padding: '40px 20px',
                            color: 'var(--text-muted)'
                        }}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor" style={{ marginBottom: '12px', opacity: 0.3 }}>
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                            </svg>
                            <p style={{ fontSize: '13px' }}>Enter a keyword to start tracking narratives</p>
                        </div>
                    ) : (
                        <div>
                            {narratives.map((narrative) => (
                                <NarrativeBlock
                                    key={narrative.id}
                                    narrative={narrative}
                                    isSelected={selectedNarrative?.id === narrative.id}
                                    onClick={() => onSelectNarrative(narrative)}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

interface NarrativeBlockProps {
    narrative: NarrativeCluster;
    isSelected: boolean;
    onClick: () => void;
}

function NarrativeBlock({ narrative, isSelected, onClick }: NarrativeBlockProps) {
    return (
        <div
            className={`narrative-block ${isSelected ? 'active' : ''}`}
            onClick={onClick}
        >
            <div className="narrative-meta">
                <span className="narrative-time">
                    {formatTimestamp(narrative.timeRange.start)}
                </span>
                <span className={`badge ${getCategoryBadgeClass(narrative.category)}`}>
                    {getCategoryLabel(narrative.category)}
                </span>
                <span className="narrative-count">
                    {narrative.tweetCount} posts
                </span>
            </div>
            <div className="narrative-summary">
                {narrative.summary}
            </div>
            <div className="sentiment-bar">
                <div
                    className={`sentiment-fill ${narrative.sentiment <= 3 ? 'sentiment-negative' :
                            narrative.sentiment <= 6 ? 'sentiment-neutral' : 'sentiment-positive'
                        }`}
                    style={{ width: `${narrative.sentiment * 10}%` }}
                />
            </div>
        </div>
    );
}

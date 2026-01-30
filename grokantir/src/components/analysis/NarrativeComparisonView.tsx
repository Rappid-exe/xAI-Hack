'use client';

import React from 'react';
import { Tweet, NarrativeCluster } from '@/types';
import { NarrativeComparisonResult, NarrativeAnalysis } from '@/lib/grok';

interface NarrativeComparisonViewProps {
    tweets: Tweet[];
    narratives: NarrativeCluster[];
    comparisonData: NarrativeComparisonResult | null;
    isLoading: boolean;
    onCompare: () => void;
}

const ToneTag = ({ tone }: { tone: string }) => {
    const styles: Record<string, { bg: string; text: string }> = {
        aggressive: { bg: '#dc2626', text: 'white' },
        defensive: { bg: '#ea580c', text: 'white' },
        neutral: { bg: '#64748b', text: 'white' },
        emotional: { bg: '#a855f7', text: 'white' },
        factual: { bg: '#22c55e', text: 'white' },
        propaganda: { bg: '#ef4444', text: 'white' },
    };
    const style = styles[tone] || styles.neutral;
    
    return (
        <span style={{
            padding: '3px 10px',
            borderRadius: 12,
            fontSize: 10,
            fontWeight: 600,
            background: style.bg,
            color: style.text,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
        }}>
            {tone}
        </span>
    );
};

const CredibilityMeter = ({ score, label }: { score: number; label: string }) => {
    const color = score > 70 ? '#22c55e' : score > 40 ? '#f59e0b' : '#ef4444';
    return (
        <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color }}>{score}%</span>
            </div>
            <div style={{ height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: 3 }} />
            </div>
        </div>
    );
};

const NarrativeCard = ({ 
    narrative, 
    color,
    isLeft,
}: { 
    narrative: NarrativeAnalysis; 
    color: string;
    isLeft: boolean;
}) => {
    return (
        <div style={{
            flex: 1,
            background: `linear-gradient(${isLeft ? '135deg' : '225deg'}, ${color}15 0%, transparent 50%)`,
            borderRadius: 16,
            border: `1px solid ${color}40`,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
        }}>
            {/* Header */}
            <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                    <div style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 18,
                    }}>
                        {isLeft ? '🅰️' : '🅱️'}
                    </div>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
                            {narrative.title}
                        </h3>
                    </div>
                    <ToneTag tone={narrative.tone} />
                </div>
                <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
                    {narrative.perspective}
                </p>
            </div>

            {/* Claims */}
            <div>
                <h4 style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
                    Key Claims
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {narrative.mainClaims.slice(0, 4).map((claim, i) => (
                        <div key={i} style={{
                            display: 'flex',
                            gap: 10,
                            padding: '10px 12px',
                            background: 'rgba(0,0,0,0.3)',
                            borderRadius: 8,
                            borderLeft: `3px solid ${color}`,
                        }}>
                            <span style={{ color, fontWeight: 700, fontSize: 12 }}>{i + 1}</span>
                            <span style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.5 }}>{claim}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Sample Quotes */}
            {narrative.sampleQuotes && narrative.sampleQuotes.length > 0 && (
                <div>
                    <h4 style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
                        Sample Quotes
                    </h4>
                    {narrative.sampleQuotes.slice(0, 2).map((quote, i) => (
                        <blockquote key={i} style={{
                            margin: '0 0 8px 0',
                            padding: '10px 14px',
                            background: 'rgba(0,0,0,0.2)',
                            borderRadius: 8,
                            fontStyle: 'italic',
                            fontSize: 12,
                            color: '#94a3b8',
                            borderLeft: `2px solid ${color}50`,
                        }}>
                            "{quote}"
                        </blockquote>
                    ))}
                </div>
            )}

            {/* Key Entities */}
            {narrative.keyEntities.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {narrative.keyEntities.slice(0, 5).map((entity, i) => (
                        <span key={i} style={{
                            padding: '4px 10px',
                            background: `${color}20`,
                            border: `1px solid ${color}40`,
                            borderRadius: 20,
                            fontSize: 11,
                            color: '#cbd5e1',
                        }}>
                            {entity}
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

export default function NarrativeComparisonView({ 
    tweets, 
    narratives,
    comparisonData, 
    isLoading, 
    onCompare
}: NarrativeComparisonViewProps) {

    if (tweets.length === 0) {
        return (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0f' }}>
                <div style={{ textAlign: 'center', color: '#64748b' }}>
                    <span style={{ fontSize: 64, display: 'block', marginBottom: 16, opacity: 0.5 }}>⚖️</span>
                    <p style={{ fontSize: 18, fontWeight: 500 }}>No data to compare</p>
                    <p style={{ fontSize: 13, marginTop: 8 }}>Search for a topic first</p>
                </div>
            </div>
        );
    }

    if (!comparisonData && !isLoading) {
        return (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0a0a0f 0%, #0f172a 100%)' }}>
                <div style={{ textAlign: 'center', maxWidth: 450 }}>
                    <div style={{
                        width: 120,
                        height: 120,
                        margin: '0 auto 24px',
                        borderRadius: 24,
                        background: 'linear-gradient(135deg, #3b82f620 0%, #8b5cf620 50%, #06b6d420 100%)',
                        border: '1px solid #334155',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                    }}>
                        <span style={{ fontSize: 36, position: 'absolute', left: 20 }}>🅰️</span>
                        <span style={{ fontSize: 24, fontWeight: 800, color: '#64748b' }}>VS</span>
                        <span style={{ fontSize: 36, position: 'absolute', right: 20 }}>🅱️</span>
                    </div>
                    <h3 style={{ fontSize: 24, fontWeight: 700, color: '#f1f5f9', marginBottom: 12 }}>
                        Narrative Comparison
                    </h3>
                    <p style={{ fontSize: 14, color: '#94a3b8', lineHeight: 1.7, marginBottom: 28 }}>
                        Grok will analyze {tweets.length} posts to identify <strong style={{ color: '#3b82f6' }}>two opposing perspectives</strong> in the discourse. 
                        Find common ground, key differences, and direct contradictions.
                    </p>
                    <button
                        onClick={onCompare}
                        style={{
                            padding: '14px 36px',
                            fontSize: 15,
                            fontWeight: 600,
                            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                            border: 'none',
                            borderRadius: 12,
                            color: 'white',
                            cursor: 'pointer',
                            boxShadow: '0 4px 20px rgba(59, 130, 246, 0.4)',
                            transition: 'all 0.2s',
                        }}
                        onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                        onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    >
                        Analyze Opposing Views
                    </button>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a0f' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        gap: 40,
                        marginBottom: 32,
                    }}>
                        <div style={{
                            width: 60,
                            height: 60,
                            borderRadius: '50%',
                            background: '#3b82f6',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 24,
                            animation: 'pulse 1.5s ease-in-out infinite',
                        }}>🅰️</div>
                        <div style={{ color: '#64748b', fontSize: 20, fontWeight: 700 }}>⚔️</div>
                        <div style={{
                            width: 60,
                            height: 60,
                            borderRadius: '50%',
                            background: '#8b5cf6',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 24,
                            animation: 'pulse 1.5s ease-in-out infinite',
                            animationDelay: '0.5s',
                        }}>🅱️</div>
                    </div>
                    <h3 style={{ fontSize: 18, fontWeight: 600, color: '#f1f5f9', marginBottom: 8 }}>
                        Analyzing Perspectives
                    </h3>
                    <p style={{ fontSize: 13, color: '#64748b' }}>
                        Grok is identifying opposing narratives...
                    </p>
                </div>
                <style>{`@keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.7; transform: scale(0.95); } }`}</style>
            </div>
        );
    }

    // Results View
    return (
        <div style={{ 
            height: '100%', 
            overflow: 'auto', 
            background: 'linear-gradient(180deg, #0a0a0f 0%, #0f172a 100%)',
            padding: 24,
        }}>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9', margin: 0 }}>
                    Narrative Analysis: {comparisonData?.topic}
                </h2>
                <button
                    onClick={onCompare}
                    style={{
                        marginTop: 12,
                        padding: '6px 16px',
                        background: 'transparent',
                        border: '1px solid #334155',
                        borderRadius: 20,
                        color: '#64748b',
                        fontSize: 12,
                        cursor: 'pointer',
                    }}
                >
                    ↻ Re-analyze
                </button>
            </div>

            {/* Side by Side Narratives */}
            <div style={{ display: 'flex', gap: 20, marginBottom: 24 }}>
                {comparisonData?.narrative1 && (
                    <NarrativeCard narrative={comparisonData.narrative1} color="#3b82f6" isLeft={true} />
                )}
                {comparisonData?.narrative2 && (
                    <NarrativeCard narrative={comparisonData.narrative2} color="#8b5cf6" isLeft={false} />
                )}
            </div>

            {/* Overlap Score & Credibility */}
            <div style={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr 2fr', 
                gap: 20, 
                marginBottom: 24,
            }}>
                {/* Overlap Score */}
                <div style={{
                    background: 'rgba(15, 23, 42, 0.8)',
                    borderRadius: 16,
                    padding: 24,
                    textAlign: 'center',
                    border: '1px solid #1e293b',
                }}>
                    <div style={{
                        fontSize: 48,
                        fontWeight: 800,
                        background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        lineHeight: 1,
                    }}>
                        {comparisonData?.overlapScore || 0}%
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 8, textTransform: 'uppercase', letterSpacing: 1 }}>
                        Narrative Overlap
                    </div>
                    <p style={{ fontSize: 11, color: '#475569', marginTop: 8 }}>
                        {(comparisonData?.overlapScore || 0) > 50 ? 'Significant common ground' : 'Highly divergent views'}
                    </p>
                </div>

                {/* Credibility Assessment */}
                <div style={{
                    background: 'rgba(15, 23, 42, 0.8)',
                    borderRadius: 16,
                    padding: 24,
                    border: '1px solid #1e293b',
                }}>
                    <h4 style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>
                        Credibility Assessment
                    </h4>
                    <div style={{ display: 'flex', gap: 32 }}>
                        <CredibilityMeter 
                            score={comparisonData?.credibilityAssessment?.narrative1Score || 0} 
                            label={comparisonData?.narrative1?.title || 'Perspective A'} 
                        />
                        <CredibilityMeter 
                            score={comparisonData?.credibilityAssessment?.narrative2Score || 0} 
                            label={comparisonData?.narrative2?.title || 'Perspective B'} 
                        />
                    </div>
                    {comparisonData?.credibilityAssessment?.reasoning && (
                        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 16, lineHeight: 1.5 }}>
                            {comparisonData.credibilityAssessment.reasoning}
                        </p>
                    )}
                </div>
            </div>

            {/* Comparison Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
                {/* Common Ground */}
                <div style={{
                    background: 'linear-gradient(135deg, #22c55e10 0%, transparent 100%)',
                    borderRadius: 16,
                    padding: 20,
                    border: '1px solid #22c55e30',
                }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: '#22c55e', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>✓</span> Common Ground
                    </h4>
                    {(comparisonData?.commonGround || []).length > 0 ? (
                        <ul style={{ margin: 0, paddingLeft: 16 }}>
                            {comparisonData?.commonGround.map((item, i) => (
                                <li key={i} style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 8, lineHeight: 1.5 }}>{item}</li>
                            ))}
                        </ul>
                    ) : (
                        <p style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>No common ground identified</p>
                    )}
                </div>

                {/* Key Differences */}
                <div style={{
                    background: 'linear-gradient(135deg, #f59e0b10 0%, transparent 100%)',
                    borderRadius: 16,
                    padding: 20,
                    border: '1px solid #f59e0b30',
                }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: '#f59e0b', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>≠</span> Key Differences
                    </h4>
                    {(comparisonData?.keyDifferences || []).length > 0 ? (
                        <ul style={{ margin: 0, paddingLeft: 16 }}>
                            {comparisonData?.keyDifferences.map((item, i) => (
                                <li key={i} style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 8, lineHeight: 1.5 }}>{item}</li>
                            ))}
                        </ul>
                    ) : (
                        <p style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>No major differences</p>
                    )}
                </div>

                {/* Contradictions */}
                <div style={{
                    background: 'linear-gradient(135deg, #ef444410 0%, transparent 100%)',
                    borderRadius: 16,
                    padding: 20,
                    border: '1px solid #ef444430',
                }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: '#ef4444', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>⚠</span> Contradictions
                    </h4>
                    {(comparisonData?.directContradictions || []).length > 0 ? (
                        <ul style={{ margin: 0, paddingLeft: 16 }}>
                            {comparisonData?.directContradictions.map((item, i) => (
                                <li key={i} style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 8, lineHeight: 1.5 }}>{item}</li>
                            ))}
                        </ul>
                    ) : (
                        <p style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>No direct contradictions</p>
                    )}
                </div>
            </div>

            {/* Verdict */}
            {comparisonData?.verdict && (
                <div style={{
                    background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
                    borderRadius: 16,
                    padding: 24,
                    border: '1px solid #334155',
                    textAlign: 'center',
                }}>
                    <h4 style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                        ⚖️ Analysis Verdict
                    </h4>
                    <p style={{ fontSize: 15, color: '#f1f5f9', lineHeight: 1.7, maxWidth: 700, margin: '0 auto' }}>
                        {comparisonData.verdict}
                    </p>
                </div>
            )}
        </div>
    );
}
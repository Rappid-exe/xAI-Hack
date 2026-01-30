'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { MapMarker, NarrativeCluster, Tweet } from '@/types';
import TimelinePlayback from '@/components/timeline/TimelinePlayback';
import ClaimsView from '@/components/analysis/ClaimsView';
import EntityTrackingView from '@/components/analysis/EntityTrackingView';
import NarrativeComparisonView from '@/components/analysis/NarrativeComparisonView';
import { ClaimExtractionResult, EntityExtractionResult, NarrativeComparisonResult } from '@/lib/grok';

// Dynamic import for ReactFlow (SSR issues)
const SourceNetworkGraph = dynamic(
    () => import('@/components/graph/SourceNetworkGraph'),
    { ssr: false, loading: () => <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#0a0a0a' }}><div className="skeleton" style={{ width: '100%', height: '100%' }} /></div> }
);

interface HeatmapPoint {
    key: string;
    lat: number;
    lng: number;
    count: number;
    intensity: number;
}

interface CountryData {
    countryCode: string;
    count: number;
    intensity: number;
    meetsThreshold: boolean;
}

interface RelationshipGeoJSON {
    type: 'FeatureCollection';
    features: Array<{
        type: 'Feature';
        geometry: {
            type: 'LineString';
            coordinates: [[number, number], [number, number]];
        };
        properties: {
            originCountry: string;
            destinationCountry: string;
            count: number;
        };
    }>;
}

interface CenterViewProps {
    viewMode: 'map' | 'graph' | 'media' | 'network' | 'claims' | 'entities' | 'compare';
    onViewModeChange: (mode: 'map' | 'graph' | 'media' | 'network' | 'claims' | 'entities' | 'compare') => void;
    markers: MapMarker[];
    heatmapData?: HeatmapPoint[];
    countryData?: CountryData[];
    relationshipData?: RelationshipGeoJSON | null;
    selectedNarrative: NarrativeCluster | null;
    onMarkerClick: (marker: MapMarker) => void;
    isLoading?: boolean;
    error?: string | null;
    timeWindow?: number;
    minTime?: number;
    maxTime?: number;
    onTimeChange?: (time: number) => void;
    tweetCount?: number;
    totalTweetCount?: number;
    allTweets?: Tweet[];
    narratives?: NarrativeCluster[];
    // Playback props
    isPlaying?: boolean;
    onPlayPause?: () => void;
    playbackSpeed?: number;
    onSpeedChange?: (speed: number) => void;
    // Claims props
    claimsData?: ClaimExtractionResult | null;
    isClaimsLoading?: boolean;
    onExtractClaims?: () => void;
    onTweetSelect?: (tweet: Tweet) => void;
    currentKeyword?: string;
    // Entity props
    entityData?: EntityExtractionResult | null;
    isEntityLoading?: boolean;
    onExtractEntities?: () => void;
    // Comparison props
    comparisonData?: NarrativeComparisonResult | null;
    isComparisonLoading?: boolean;
    onCompareNarratives?: () => void;
}

// Country code to flag emoji mapping
const countryToFlag = (countryCode: string): string => {
    const flags: Record<string, string> = {
        'USA': '🇺🇸', 'GBR': '🇬🇧', 'CAN': '🇨🇦', 'AUS': '🇦🇺', 'DEU': '🇩🇪',
        'FRA': '🇫🇷', 'ITA': '🇮🇹', 'ESP': '🇪🇸', 'NLD': '🇳🇱', 'BEL': '🇧🇪',
        'CHE': '🇨🇭', 'AUT': '🇦🇹', 'SWE': '🇸🇪', 'NOR': '🇳🇴', 'FIN': '🇫🇮',
        'POL': '🇵🇱', 'UKR': '🇺🇦', 'RUS': '🇷🇺', 'CHN': '🇨🇳', 'JPN': '🇯🇵',
        'KOR': '🇰🇷', 'IND': '🇮🇳', 'PAK': '🇵🇰', 'IRN': '🇮🇷', 'IRQ': '🇮🇶',
        'SAU': '🇸🇦', 'ARE': '🇦🇪', 'ISR': '🇮🇱', 'PSE': '🇵🇸', 'TUR': '🇹🇷',
        'EGY': '🇪🇬', 'ZAF': '🇿🇦', 'NGA': '🇳🇬', 'BRA': '🇧🇷', 'ARG': '🇦🇷',
        'MEX': '🇲🇽', 'COL': '🇨🇴', 'VEN': '🇻🇪', 'CHL': '🇨🇱', 'PER': '🇵🇪',
    };
    return flags[countryCode] || '🌍';
};

export default function CenterView({
    viewMode,
    onViewModeChange,
    markers,
    heatmapData = [],
    countryData = [],
    relationshipData,
    selectedNarrative,
    onMarkerClick,
    isLoading,
    error,
    timeWindow,
    minTime,
    maxTime,
    onTimeChange,
    tweetCount = 0,
    totalTweetCount = 0,
    allTweets = [],
    narratives = [],
    isPlaying = false,
    onPlayPause,
    playbackSpeed = 1,
    onSpeedChange,
    claimsData,
    isClaimsLoading = false,
    onExtractClaims,
    onTweetSelect,
    currentKeyword,
    entityData,
    isEntityLoading = false,
    onExtractEntities,
    comparisonData,
    isComparisonLoading = false,
    onCompareNarratives,
}: CenterViewProps) {
    // Filter tweets by current time window for time-based visualization
    const timeFilteredTweets = useMemo(() => {
        if (!timeWindow) return allTweets;
        return allTweets.filter(t => new Date(t.timestamp).getTime() <= timeWindow);
    }, [allTweets, timeWindow]);
    return (
        <div className="panel" style={{ position: 'relative' }}>
            {/* View Toggle */}
            <div className="map-overlay">
                <button className={`map-toggle ${viewMode === 'map' ? 'active' : ''}`} onClick={() => onViewModeChange('map')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z" />
                    </svg>
                    Map
                </button>
                <button className={`map-toggle ${viewMode === 'media' ? 'active' : ''}`} onClick={() => onViewModeChange('media')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
                    </svg>
                    Media
                </button>
                <button className={`map-toggle ${viewMode === 'graph' ? 'active' : ''}`} onClick={() => onViewModeChange('graph')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                    </svg>
                    Voices
                </button>
                <button className={`map-toggle ${viewMode === 'network' ? 'active' : ''}`} onClick={() => onViewModeChange('network')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                    </svg>
                    Network
                </button>
                <button className={`map-toggle ${viewMode === 'claims' ? 'active' : ''}`} onClick={() => onViewModeChange('claims')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
                    </svg>
                    Claims
                </button>
                <button className={`map-toggle ${viewMode === 'entities' ? 'active' : ''}`} onClick={() => onViewModeChange('entities')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
                    </svg>
                    Entities
                </button>
                <button className={`map-toggle ${viewMode === 'compare' ? 'active' : ''}`} onClick={() => onViewModeChange('compare')}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M10 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h5v2h2V1h-2v2zm0 15H5l5-6v6zm9-15h-5v2h5v13l-5-6v9h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
                    </svg>
                    Compare
                </button>
            </div>

            {/* Loading Overlay */}
            {isLoading && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div style={{ width: '40px', height: '40px', border: '3px solid var(--border-subtle)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>Analyzing 200 tweets with Grok AI...</p>
                </div>
            )}

            {error && (
                <div style={{ position: 'absolute', top: '60px', left: '50%', transform: 'translateX(-50%)', background: 'var(--hostile)', color: 'white', padding: '8px 16px', borderRadius: '4px', zIndex: 50, fontSize: '12px' }}>
                    {error}
                </div>
            )}

            {viewMode === 'map' && (
                <MapView
                    markers={markers}
                    heatmapData={heatmapData}
                    countryData={countryData}
                    relationshipData={relationshipData}
                    selectedNarrative={selectedNarrative}
                    onMarkerClick={onMarkerClick}
                    timeWindow={timeWindow}
                    minTime={minTime}
                    maxTime={maxTime}
                    onTimeChange={onTimeChange}
                    tweetCount={tweetCount}
                    totalTweetCount={totalTweetCount}
                    allTweets={allTweets}
                    isPlaying={isPlaying}
                    onPlayPause={onPlayPause}
                    playbackSpeed={playbackSpeed}
                    onSpeedChange={onSpeedChange}
                />
            )}

            {viewMode === 'media' && (
                <MediaView allTweets={allTweets} />
            )}

            {viewMode === 'graph' && (
                <GraphView allTweets={allTweets} />
            )}

            {viewMode === 'network' && (
                <SourceNetworkGraph tweets={allTweets} />
            )}

            {viewMode === 'claims' && onExtractClaims && onTweetSelect && (
                <ClaimsView
                    tweets={allTweets}
                    claimsData={claimsData || null}
                    isLoading={isClaimsLoading}
                    onExtractClaims={onExtractClaims}
                    onTweetSelect={onTweetSelect}
                />
            )}

            {viewMode === 'entities' && onExtractEntities && onTweetSelect && (
                <EntityTrackingView
                    tweets={allTweets}
                    entityData={entityData || null}
                    isLoading={isEntityLoading}
                    onExtractEntities={onExtractEntities}
                    onTweetSelect={onTweetSelect}
                />
            )}

            {viewMode === 'compare' && (
                <NarrativeComparisonView
                    tweets={allTweets}
                    narratives={narratives}
                    comparisonData={comparisonData || null}
                    isLoading={isComparisonLoading}
                    onCompare={onCompareNarratives || (() => {})}
                />
            )}

            <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}

// ================== MEDIA VIEW ==================
function MediaView({ allTweets }: { allTweets: Tweet[] }) {
    const [selectedImage, setSelectedImage] = useState<{ url: string; tweet: Tweet } | null>(null);

    // Collect all media items with their tweets
    const mediaItems = allTweets
        .filter(t => t.mediaUrls && t.mediaUrls.length > 0)
        .flatMap(t => (t.mediaUrls || []).map(url => ({ url, tweet: t })));

    // Get country code from location string
    const getCountryFromLocation = (location?: string): string => {
        if (!location) return '';
        const loc = location.toLowerCase();
        if (loc.includes('usa') || loc.includes('united states') || loc.includes('america')) return 'USA';
        if (loc.includes('uk') || loc.includes('britain') || loc.includes('england') || loc.includes('london')) return 'GBR';
        if (loc.includes('canada')) return 'CAN';
        if (loc.includes('australia')) return 'AUS';
        if (loc.includes('germany') || loc.includes('deutschland')) return 'DEU';
        if (loc.includes('france') || loc.includes('paris')) return 'FRA';
        if (loc.includes('ukraine') || loc.includes('kyiv')) return 'UKR';
        if (loc.includes('russia') || loc.includes('moscow')) return 'RUS';
        if (loc.includes('iran') || loc.includes('tehran')) return 'IRN';
        if (loc.includes('israel') || loc.includes('tel aviv')) return 'ISR';
        if (loc.includes('palestine') || loc.includes('gaza')) return 'PSE';
        if (loc.includes('china') || loc.includes('beijing')) return 'CHN';
        if (loc.includes('india')) return 'IND';
        if (loc.includes('pakistan')) return 'PAK';
        if (loc.includes('turkey') || loc.includes('istanbul')) return 'TUR';
        if (loc.includes('brazil')) return 'BRA';
        if (loc.includes('japan') || loc.includes('tokyo')) return 'JPN';
        return '';
    };

    if (mediaItems.length === 0) {
        return (
            <div className="map-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)' }}>
                <svg width="80" height="80" viewBox="0 0 24 24" fill="var(--text-muted)" style={{ marginBottom: '16px', opacity: 0.4 }}>
                    <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
                </svg>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>No Media Found</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Search for a topic to see related images and videos</p>
            </div>
        );
    }

    return (
        <div className="map-container" style={{ overflow: 'auto', padding: '20px', background: 'linear-gradient(135deg, #0a0a0a 0%, #0d1117 50%, #0a0a0a 100%)' }}>
            {/* Lightbox */}
            {selectedImage && (
                <div onClick={() => setSelectedImage(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out', padding: '40px' }}>
                    <div style={{ maxWidth: '90%', maxHeight: '90%' }}>
                        <img src={selectedImage.url} alt="Media" style={{ maxWidth: '100%', maxHeight: '75vh', borderRadius: '12px', boxShadow: '0 0 60px rgba(0,0,0,0.5)' }} />
                        <div style={{ marginTop: '16px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                                <span style={{ fontSize: '24px' }}>{countryToFlag(getCountryFromLocation(selectedImage.tweet.location))}</span>
                                <span style={{ color: 'white', fontWeight: '600' }}>@{selectedImage.tweet.username}</span>
                                {selectedImage.tweet.isVerified && <span style={{ color: 'var(--verified)' }}>✓</span>}
                            </div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '8px', maxWidth: '600px' }}>{selectedImage.tweet.text.slice(0, 200)}...</p>
                        </div>
                    </div>
                    <button style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: '50px', height: '50px', cursor: 'pointer', color: 'white', fontSize: '24px' }}>✕</button>
                </div>
            )}

            {/* Header */}
            <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                    <h2 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '18px', fontWeight: '700' }}>📷 Eyewitness Media</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>{mediaItems.length} images from {allTweets.filter(t => t.mediaUrls?.length).length} sources</p>
                </div>
            </div>

            {/* Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                {mediaItems.map((item, index) => {
                    const countryCode = getCountryFromLocation(item.tweet.location);
                    const flag = countryToFlag(countryCode);

                    return (
                        <div
                            key={`${item.url}-${index}`}
                            onClick={() => setSelectedImage(item)}
                            style={{
                                position: 'relative',
                                borderRadius: '12px',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                background: 'var(--bg-elevated)',
                                aspectRatio: '1',
                                transition: 'transform 0.2s, box-shadow 0.2s',
                            }}
                            onMouseOver={(e) => {
                                e.currentTarget.style.transform = 'scale(1.02)';
                                e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.4)';
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.transform = 'scale(1)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            <img
                                src={item.url}
                                alt={`Media from @${item.tweet.username}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />

                            {/* Overlay */}
                            <div style={{
                                position: 'absolute',
                                inset: 0,
                                background: 'linear-gradient(transparent 50%, rgba(0,0,0,0.9))',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-end',
                                padding: '12px',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '20px' }}>{flag}</span>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'white', fontWeight: '600', fontSize: '13px' }}>
                                            @{item.tweet.username}
                                            {item.tweet.isVerified && <span style={{ color: 'var(--verified)' }}>✓</span>}
                                        </div>
                                        {item.tweet.location && (
                                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)' }}>
                                                {item.tweet.location.slice(0, 25)}{item.tweet.location.length > 25 ? '...' : ''}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// Simple coordinate estimation for timeline markers
const LOCATION_COORDS: Record<string, { lat: number; lng: number }> = {
    'new york': { lat: 40.7128, lng: -74.0060 }, 'nyc': { lat: 40.7128, lng: -74.0060 },
    'los angeles': { lat: 34.0522, lng: -118.2437 }, 'la': { lat: 34.0522, lng: -118.2437 },
    'london': { lat: 51.5074, lng: -0.1278 }, 'paris': { lat: 48.8566, lng: 2.3522 },
    'tokyo': { lat: 35.6762, lng: 139.6503 }, 'berlin': { lat: 52.5200, lng: 13.4050 },
    'sydney': { lat: -33.8688, lng: 151.2093 }, 'toronto': { lat: 43.6532, lng: -79.3832 },
    'dubai': { lat: 25.2048, lng: 55.2708 }, 'singapore': { lat: 1.3521, lng: 103.8198 },
    'mumbai': { lat: 19.0760, lng: 72.8777 }, 'delhi': { lat: 28.6139, lng: 77.2090 },
    'moscow': { lat: 55.7558, lng: 37.6173 }, 'beijing': { lat: 39.9042, lng: 116.4074 },
    'shanghai': { lat: 31.2304, lng: 121.4737 }, 'seoul': { lat: 37.5665, lng: 126.9780 },
    'usa': { lat: 39.8283, lng: -98.5795 }, 'united states': { lat: 39.8283, lng: -98.5795 },
    'uk': { lat: 55.3781, lng: -3.4360 }, 'united kingdom': { lat: 55.3781, lng: -3.4360 },
    'canada': { lat: 56.1304, lng: -106.3468 }, 'australia': { lat: -25.2744, lng: 133.7751 },
    'germany': { lat: 51.1657, lng: 10.4515 }, 'france': { lat: 46.2276, lng: 2.2137 },
    'japan': { lat: 36.2048, lng: 138.2529 }, 'china': { lat: 35.8617, lng: 104.1954 },
    'india': { lat: 20.5937, lng: 78.9629 }, 'brazil': { lat: -14.2350, lng: -51.9253 },
    'russia': { lat: 61.5240, lng: 105.3188 }, 'ukraine': { lat: 48.3794, lng: 31.1656 },
    'kyiv': { lat: 50.4501, lng: 30.5234 }, 'iran': { lat: 32.4279, lng: 53.6880 },
    'tehran': { lat: 35.6892, lng: 51.3890 }, 'israel': { lat: 31.0461, lng: 34.8516 },
    'tel aviv': { lat: 32.0853, lng: 34.7818 }, 'washington': { lat: 38.9072, lng: -77.0369 },
    'dc': { lat: 38.9072, lng: -77.0369 }, 'chicago': { lat: 41.8781, lng: -87.6298 },
    'san francisco': { lat: 37.7749, lng: -122.4194 }, 'sf': { lat: 37.7749, lng: -122.4194 },
};

function estimateCoords(location: string): { lat: number; lng: number } | null {
    if (!location) return null;
    const normalized = location.toLowerCase().trim();
    if (LOCATION_COORDS[normalized]) return LOCATION_COORDS[normalized];
    for (const [key, coords] of Object.entries(LOCATION_COORDS)) {
        if (normalized.includes(key) || key.includes(normalized)) return coords;
    }
    return null;
}

// ================== MAP VIEW ==================
interface MapViewProps {
    markers: MapMarker[];
    heatmapData: HeatmapPoint[];
    countryData: CountryData[];
    relationshipData?: RelationshipGeoJSON | null;
    selectedNarrative: NarrativeCluster | null;
    onMarkerClick: (marker: MapMarker) => void;
    timeWindow?: number;
    minTime?: number;
    maxTime?: number;
    onTimeChange?: (time: number) => void;
    tweetCount?: number;
    totalTweetCount?: number;
    // Playback props
    allTweets?: Tweet[];
    isPlaying?: boolean;
    onPlayPause?: () => void;
    playbackSpeed?: number;
    onSpeedChange?: (speed: number) => void;
}

function MapView({ markers, heatmapData, countryData, relationshipData, selectedNarrative, onMarkerClick, timeWindow, minTime, maxTime, onTimeChange, tweetCount = 0, totalTweetCount = 0, allTweets = [], isPlaying = false, onPlayPause, playbackSpeed = 1, onSpeedChange }: MapViewProps) {
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const markersRef = useRef<mapboxgl.Marker[]>([]);
    const tweetMarkersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
    const [mapLoaded, setMapLoaded] = useState(false);
    const [mapError, setMapError] = useState<string | null>(null);
    const [latestTweet, setLatestTweet] = useState<Tweet | null>(null);
    const latestTweetTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Filter tweets visible at current time
    const visibleTweets = useMemo(() => {
        if (!timeWindow) return allTweets;
        return allTweets.filter(t => new Date(t.timestamp).getTime() <= timeWindow);
    }, [allTweets, timeWindow]);

    // Track which tweets are "new" (appeared in last 2 seconds of playback)
    const newTweetIds = useMemo(() => {
        if (!timeWindow || !isPlaying) return new Set<string>();
        const twoSecondsAgo = timeWindow - (2000 * playbackSpeed * 10); // Scaled to playback
        return new Set(
            allTweets
                .filter(t => {
                    const time = new Date(t.timestamp).getTime();
                    return time <= timeWindow && time > twoSecondsAgo;
                })
                .map(t => t.id)
        );
    }, [allTweets, timeWindow, isPlaying, playbackSpeed]);

    // Show latest tweet popup during playback
    useEffect(() => {
        if (!isPlaying || newTweetIds.size === 0) return;

        // Find the most recent new tweet with media or from verified user
        const newTweets = allTweets.filter(t => newTweetIds.has(t.id));
        const priorityTweet = newTweets.find(t => t.mediaUrls?.length || t.isVerified) || newTweets[0];

        if (priorityTweet && priorityTweet.id !== latestTweet?.id) {
            setLatestTweet(priorityTweet);

            // Clear previous timeout
            if (latestTweetTimeoutRef.current) {
                clearTimeout(latestTweetTimeoutRef.current);
            }

            // Hide after 3 seconds
            latestTweetTimeoutRef.current = setTimeout(() => {
                setLatestTweet(null);
            }, 3000);
        }
    }, [newTweetIds, allTweets, isPlaying, latestTweet?.id]);

    // Clear latest tweet when playback stops
    useEffect(() => {
        if (!isPlaying) {
            setLatestTweet(null);
        }
    }, [isPlaying]);

    useEffect(() => {
        if (!mapContainer.current || mapRef.current) return;

        const initMap = async () => {
            try {
                const mapboxgl = (await import('mapbox-gl')).default;
                const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
                if (!token) { setMapError('Mapbox token not configured'); return; }

                mapboxgl.accessToken = token;
                const map = new mapboxgl.Map({
                    container: mapContainer.current!,
                    style: 'mapbox://styles/mapbox/dark-v11',
                    center: [25, 40],
                    zoom: 2,
                    projection: 'globe',
                });

                map.on('load', () => {
                    setMapLoaded(true);
                    map.setFog({ color: 'rgb(10, 10, 10)', 'high-color': 'rgb(30, 30, 40)', 'horizon-blend': 0.1 });

                    map.addSource('country-fills', { type: 'vector', url: 'mapbox://mapbox.country-boundaries-v1' });
                    map.addLayer({ id: 'country-fills-layer', type: 'fill', source: 'country-fills', 'source-layer': 'country_boundaries', paint: { 'fill-color': 'rgba(0, 0, 0, 0)', 'fill-opacity': 0 } }, 'country-label');
                    map.addLayer({ id: 'country-outline-layer', type: 'line', source: 'country-fills', 'source-layer': 'country_boundaries', paint: { 'line-color': 'rgba(0, 0, 0, 0)', 'line-width': 0 } }, 'country-label');

                    map.addSource('relationships', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
                    map.addLayer({ id: 'relationship-lines', type: 'line', source: 'relationships', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#0ea5e9', 'line-width': ['interpolate', ['linear'], ['get', 'count'], 1, 1, 10, 3], 'line-opacity': 0.5 } });

                    map.addSource('heatmap-source', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
                    map.addLayer({
                        id: 'heatmap-layer', type: 'heatmap', source: 'heatmap-source',
                        paint: {
                            'heatmap-weight': ['interpolate', ['linear'], ['get', 'count'], 0, 0, 10, 1],
                            'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 0.6, 9, 1.2],
                            'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.1, 'rgba(147, 197, 253, 0.3)', 0.3, 'rgba(96, 165, 250, 0.5)', 0.5, 'rgba(59, 130, 246, 0.7)', 0.7, 'rgba(37, 99, 235, 0.85)', 1, 'rgba(29, 78, 216, 1)'],
                            'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 20, 9, 35],
                            'heatmap-opacity': 0.7,
                        },
                    });
                });

                mapRef.current = map;
            } catch (error) {
                setMapError('Failed to initialize map');
            }
        };

        initMap();
        return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
    }, []);

    useEffect(() => {
        if (!mapRef.current || !mapLoaded) return;
        const map = mapRef.current;

        if (countryData.length > 0) {
            const colorExpression: any[] = ['match', ['get', 'iso_3166_1_alpha_3']];
            countryData.forEach(country => {
                const r = Math.round(252 - (country.intensity * 67));
                const g = Math.round(165 - (country.intensity * 137));
                const b = Math.round(165 - (country.intensity * 137));
                const opacity = 0.3 + (country.intensity * 0.55);
                colorExpression.push(country.countryCode, `rgba(${r}, ${g}, ${b}, ${opacity})`);
            });
            colorExpression.push('rgba(0, 0, 0, 0)');
            map.setPaintProperty('country-fills-layer', 'fill-color', colorExpression);
            map.setPaintProperty('country-fills-layer', 'fill-opacity', 1);

            const outlineExpression: any[] = ['match', ['get', 'iso_3166_1_alpha_3']];
            countryData.forEach(c => outlineExpression.push(c.countryCode, 'rgba(239, 68, 68, 0.8)'));
            outlineExpression.push('rgba(0, 0, 0, 0)');
            map.setPaintProperty('country-outline-layer', 'line-color', outlineExpression);

            const widthExpression: any[] = ['match', ['get', 'iso_3166_1_alpha_3']];
            countryData.forEach(c => widthExpression.push(c.countryCode, 1.5));
            widthExpression.push(0);
            map.setPaintProperty('country-outline-layer', 'line-width', widthExpression);
        } else {
            map.setPaintProperty('country-fills-layer', 'fill-color', 'rgba(0, 0, 0, 0)');
            map.setPaintProperty('country-fills-layer', 'fill-opacity', 0);
        }
    }, [countryData, mapLoaded]);

    useEffect(() => {
        if (!mapRef.current || !mapLoaded) return;
        const source = mapRef.current.getSource('relationships') as mapboxgl.GeoJSONSource;
        if (source) source.setData(relationshipData || { type: 'FeatureCollection', features: [] });
    }, [relationshipData, mapLoaded]);

    useEffect(() => {
        if (!mapRef.current || !mapLoaded) return;
        const source = mapRef.current.getSource('heatmap-source') as mapboxgl.GeoJSONSource;
        if (source) {
            const features = heatmapData.map(p => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] }, properties: { count: p.count } }));
            source.setData({ type: 'FeatureCollection', features });
        }
    }, [heatmapData, mapLoaded]);

    useEffect(() => {
        if (!mapRef.current || !mapLoaded) return;
        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];

        const mapboxgl = require('mapbox-gl');
        markers.forEach((marker) => {
            const el = document.createElement('div');
            const size = Math.min(16 + (marker.count || 1) * 1.5, 40);
            el.style.cssText = `width: ${size}px; height: ${size}px; background: ${marker.type === 'verified' ? 'var(--verified)' : marker.type === 'media' ? 'var(--accent-primary)' : 'rgba(239, 68, 68, 0.9)'}; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; color: white; font-size: 9px; font-weight: bold; box-shadow: 0 0 12px rgba(239, 68, 68, 0.6); animation: pulse 2s ease-in-out infinite; border: 2px solid rgba(255,255,255,0.4);`;
            el.textContent = String(marker.count || '');
            el.onclick = () => onMarkerClick(marker);
            const m = new mapboxgl.Marker(el).setLngLat([marker.location.lng, marker.location.lat]).addTo(mapRef.current!);
            markersRef.current.push(m);
        });
    }, [markers, mapLoaded, onMarkerClick]);

    // Animated tweet markers based on time window
    useEffect(() => {
        if (!mapRef.current || !mapLoaded) return;

        const mapboxgl = require('mapbox-gl');
        const currentMarkerIds = new Set(visibleTweets.map(t => t.id));

        // Remove markers for tweets no longer visible
        tweetMarkersRef.current.forEach((marker, id) => {
            if (!currentMarkerIds.has(id)) {
                marker.remove();
                tweetMarkersRef.current.delete(id);
            }
        });

        // Add/update markers for visible tweets
        visibleTweets.forEach((tweet) => {
            if (!tweet.location) return;

            // Simple location estimation (reuse existing logic)
            const coords = estimateCoords(tweet.location);
            if (!coords) return;

            // Check if marker already exists
            if (tweetMarkersRef.current.has(tweet.id)) return;

            // Create new marker
            const el = document.createElement('div');
            const isNew = newTweetIds.has(tweet.id);
            const hasMedia = tweet.mediaUrls && tweet.mediaUrls.length > 0;
            const isVerified = tweet.isVerified;

            // Determine marker style
            let bgColor = 'rgba(59, 130, 246, 0.8)'; // Default blue
            let size = 10;
            let glow = 'rgba(59, 130, 246, 0.4)';

            if (hasMedia) {
                bgColor = '#8b5cf6'; // Purple for media
                size = 14;
                glow = 'rgba(139, 92, 246, 0.5)';
            } else if (isVerified) {
                bgColor = '#22c55e'; // Green for verified
                size = 12;
                glow = 'rgba(34, 197, 94, 0.5)';
            }

            el.className = `tweet-marker ${isNew ? 'tweet-marker-new' : ''}`;
            el.style.cssText = `
                width: ${size}px;
                height: ${size}px;
                background: ${bgColor};
                border-radius: 50%;
                cursor: pointer;
                box-shadow: 0 0 ${isNew ? '20px' : '8px'} ${glow};
                border: 2px solid rgba(255,255,255,${isNew ? '0.8' : '0.3'});
                transition: all 0.3s ease;
                ${isNew ? 'animation: markerPop 0.5s ease-out;' : ''}
            `;

            // Add ripple effect for new markers
            if (isNew) {
                const ripple = document.createElement('div');
                ripple.style.cssText = `
                    position: absolute;
                    width: ${size * 3}px;
                    height: ${size * 3}px;
                    background: ${bgColor};
                    border-radius: 50%;
                    opacity: 0;
                    transform: translate(-50%, -50%) scale(0);
                    left: 50%;
                    top: 50%;
                    animation: ripple 1s ease-out;
                    pointer-events: none;
                `;
                el.style.position = 'relative';
                el.appendChild(ripple);
            }

            const marker = new mapboxgl.Marker(el)
                .setLngLat([coords.lng, coords.lat])
                .addTo(mapRef.current!);

            tweetMarkersRef.current.set(tweet.id, marker);
        });
    }, [visibleTweets, mapLoaded, newTweetIds]);

    // Cleanup tweet markers on unmount
    useEffect(() => {
        return () => {
            tweetMarkersRef.current.forEach(m => m.remove());
            tweetMarkersRef.current.clear();
        };
    }, []);

    if (mapError) {
        return <div className="map-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><p style={{ color: 'var(--text-muted)' }}>{mapError}</p></div>;
    }

    return (
        <div ref={mapContainer} className="map-container">
            {!mapLoaded && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-secondary)' }}><div className="skeleton" style={{ width: '100%', height: '100%' }} /></div>}

            {mapLoaded && (
                <div style={{ position: 'absolute', bottom: '180px', left: '20px', background: 'rgba(0,0,0,0.9)', padding: '12px 16px', borderRadius: '10px', fontSize: '10px', zIndex: 10, border: '1px solid rgba(255,255,255,0.15)' }}>
                    <div style={{ fontWeight: '600', marginBottom: '4px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '8px', height: '8px', background: 'rgba(239, 68, 68, 0.8)', borderRadius: '2px' }}></span> Topic Mentions
                    </div>
                    <div style={{ fontWeight: '600', marginTop: '8px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '8px', height: '8px', background: 'rgba(59, 130, 246, 0.8)', borderRadius: '50%' }}></span> User Locations
                    </div>
                    <div style={{ fontWeight: '600', marginTop: '8px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '12px', height: '2px', background: '#0ea5e9' }}></span> Origin → Topic
                    </div>
                </div>
            )}

            {/* Latest Tweet Popup */}
            {latestTweet && isPlaying && (
                <div style={{
                    position: 'absolute',
                    top: '70px',
                    right: '20px',
                    width: '320px',
                    background: 'rgba(0, 0, 0, 0.95)',
                    border: '1px solid rgba(59, 130, 246, 0.5)',
                    borderRadius: '12px',
                    padding: '14px',
                    zIndex: 50,
                    animation: 'slideIn 0.3s ease-out',
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(59, 130, 246, 0.2)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                        <div style={{
                            width: '8px',
                            height: '8px',
                            background: '#22c55e',
                            borderRadius: '50%',
                            animation: 'pulse 1s ease-in-out infinite',
                        }} />
                        <span style={{ fontSize: '10px', color: '#22c55e', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            New Post
                        </span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                            {new Date(latestTweet.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                        <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px',
                            fontWeight: '700',
                            color: 'white',
                            flexShrink: 0,
                        }}>
                            {latestTweet.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                                <span style={{ fontWeight: '600', fontSize: '13px', color: 'var(--text-primary)' }}>
                                    {latestTweet.displayName.slice(0, 20)}
                                </span>
                                {latestTweet.isVerified && (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#3b82f6">
                                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                                    </svg>
                                )}
                            </div>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>@{latestTweet.username}</span>
                            {latestTweet.location && (
                                <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                                    📍 {latestTweet.location.slice(0, 20)}
                                </span>
                            )}
                        </div>
                    </div>

                    <p style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        lineHeight: 1.5,
                        marginTop: '10px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                    }}>
                        {latestTweet.text}
                    </p>

                    {latestTweet.mediaUrls && latestTweet.mediaUrls.length > 0 && (
                        <div style={{
                            marginTop: '10px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            border: '1px solid rgba(255,255,255,0.1)',
                        }}>
                            <img
                                src={latestTweet.mediaUrls[0]}
                                alt="Tweet media"
                                style={{
                                    width: '100%',
                                    height: '120px',
                                    objectFit: 'cover',
                                }}
                            />
                        </div>
                    )}

                    <div style={{
                        display: 'flex',
                        gap: '16px',
                        marginTop: '10px',
                        fontSize: '11px',
                        color: 'var(--text-muted)',
                    }}>
                        <span>💬 {latestTweet.replyCount || 0}</span>
                        <span>🔄 {latestTweet.retweetCount || 0}</span>
                        <span>❤️ {latestTweet.likeCount || 0}</span>
                    </div>
                </div>
            )}

            <style jsx>{`
                @keyframes slideIn {
                    from {
                        opacity: 0;
                        transform: translateX(20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(0);
                    }
                }
            `}</style>

            {mapLoaded && minTime && maxTime && onTimeChange && totalTweetCount > 0 && onPlayPause && onSpeedChange && (
                <div style={{ position: 'absolute', bottom: '20px', left: '20px', right: '20px', zIndex: 10 }}>
                    <TimelinePlayback
                        tweets={allTweets}
                        currentTime={timeWindow || maxTime}
                        minTime={minTime}
                        maxTime={maxTime}
                        onTimeChange={onTimeChange}
                        isPlaying={isPlaying}
                        onPlayPause={onPlayPause}
                        playbackSpeed={playbackSpeed}
                        onSpeedChange={onSpeedChange}
                    />
                </div>
            )}
        </div>
    );
}

// ================== GRAPH VIEW (Influence Graph) ==================
interface InfluencerData {
    username: string;
    displayName: string;
    isVerified: boolean;
    totalEngagement: number;
    tweetCount: number;
    topTweet: Tweet;
    profileImageUrl?: string;
}

function GraphView({ allTweets }: { allTweets: Tweet[] }) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    // Aggregate engagement by user
    const userEngagement = new Map<string, InfluencerData>();

    for (const tweet of allTweets) {
        const engagement = (tweet.retweetCount || 0) + (tweet.likeCount || 0) + (tweet.replyCount || 0);
        const existing = userEngagement.get(tweet.username);

        if (existing) {
            existing.totalEngagement += engagement;
            existing.tweetCount++;
            if (tweet.isVerified) existing.isVerified = true;
            if (tweet.profileImageUrl && !existing.profileImageUrl) {
                existing.profileImageUrl = tweet.profileImageUrl;
            }
        } else {
            userEngagement.set(tweet.username, {
                username: tweet.username,
                displayName: tweet.displayName,
                isVerified: tweet.isVerified,
                totalEngagement: engagement,
                tweetCount: 1,
                topTweet: tweet,
                profileImageUrl: tweet.profileImageUrl,
            });
        }
    }

    // Filter for qualified influencers
    const MIN_ENGAGEMENT = 100;
    let influencers = Array.from(userEngagement.values())
        .filter(u => u.isVerified || u.totalEngagement >= MIN_ENGAGEMENT)
        .sort((a, b) => b.totalEngagement - a.totalEngagement)
        .slice(0, 10);

    // Fallback if no qualified
    if (influencers.length === 0) {
        influencers = Array.from(userEngagement.values())
            .sort((a, b) => b.totalEngagement - a.totalEngagement)
            .slice(0, 5);
    }

    if (influencers.length === 0) {
        return (
            <div className="map-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle at center, #0f172a 0%, #000 100%)' }}>
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" style={{ marginBottom: '16px', opacity: 0.3 }}>
                        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                    </svg>
                    <p style={{ fontSize: '13px' }}>Search for a topic to see top influencers</p>
                </div>
            </div>
        );
    }

    const hero = influencers[0];
    const orbiters = influencers.slice(1);
    const maxEngagement = hero.totalEngagement || 1;

    return (
        <div className="map-container" style={{
            overflow: 'hidden',
            background: 'radial-gradient(ellipse at center, #0f172a 0%, #020617 50%, #000 100%)',
            position: 'relative',
        }}>
            {/* Background Grid */}
            <div style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: 'radial-gradient(circle at center, rgba(59, 130, 246, 0.08) 1px, transparent 1px)',
                backgroundSize: '50px 50px',
            }} />

            {/* Orbital Rings */}
            {[300, 420].map((size, i) => (
                <div key={i} style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: `${size}px`,
                    height: `${size}px`,
                    border: `1px solid rgba(59, 130, 246, ${0.2 - i * 0.05})`,
                    borderRadius: '50%',
                    pointerEvents: 'none',
                }} />
            ))}

            {/* Header */}
            <div style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', textAlign: 'center', zIndex: 10 }}>
                <h2 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '18px', fontWeight: '700' }}>🎯 Top Voices</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px' }}>Click to view profile</p>
            </div>

            {/* Center Hero (#1) */}
            <div
                onClick={() => window.open(`https://x.com/${hero.username}`, '_blank')}
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '140px',
                    height: '140px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 0 60px rgba(59, 130, 246, 0.6)',
                    border: hero.isVerified ? '4px solid #60a5fa' : '3px solid rgba(255,255,255,0.3)',
                    zIndex: 20,
                    overflow: 'hidden',
                }}
            >
                <div style={{ position: 'absolute', top: '-20px', fontSize: '24px' }}>👑</div>

                {/* Profile Image or Initial */}
                {hero.profileImageUrl ? (
                    <img
                        src={hero.profileImageUrl.replace('_normal', '_200x200')}
                        alt={hero.username}
                        style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', marginBottom: '6px' }}
                    />
                ) : (
                    <div style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '26px',
                        fontWeight: '700',
                        color: 'white',
                        marginBottom: '6px',
                    }}>
                        {hero.displayName.charAt(0).toUpperCase()}
                    </div>
                )}

                <div style={{ color: 'white', fontWeight: '600', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    @{hero.username.slice(0, 14)}
                    {hero.isVerified && <span style={{ color: '#60a5fa' }}>✓</span>}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px' }}>
                    {formatEngagement(hero.totalEngagement)} 🔥
                </div>
            </div>

            {/* Orbiting Influencers */}
            {orbiters.map((influencer, i) => {
                const angle = (i / Math.max(orbiters.length, 1)) * 2 * Math.PI - Math.PI / 2;
                const radius = 160 + (i % 2) * 60;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                const sizeRatio = influencer.totalEngagement / maxEngagement;
                const size = 55 + sizeRatio * 30;
                const isHovered = hoveredIndex === i;

                return (
                    <div
                        key={influencer.username}
                        onClick={() => window.open(`https://x.com/${influencer.username}`, '_blank')}
                        onMouseEnter={() => setHoveredIndex(i)}
                        onMouseLeave={() => setHoveredIndex(null)}
                        style={{
                            position: 'absolute',
                            top: `calc(50% + ${y}px)`,
                            left: `calc(50% + ${x}px)`,
                            transform: `translate(-50%, -50%) ${isHovered ? 'scale(1.15)' : 'scale(1)'}`,
                            width: `${size}px`,
                            height: `${size}px`,
                            borderRadius: '50%',
                            background: `linear-gradient(135deg, hsl(${220 - i * 15}, 60%, 45%) 0%, hsl(${230 - i * 15}, 50%, 30%) 100%)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: isHovered ? '0 0 30px rgba(59, 130, 246, 0.5)' : '0 4px 15px rgba(0,0,0,0.4)',
                            border: influencer.isVerified ? '3px solid #60a5fa' : '2px solid rgba(255,255,255,0.2)',
                            zIndex: isHovered ? 15 : 10,
                            transition: 'transform 0.2s, box-shadow 0.2s',
                            overflow: 'hidden',
                        }}
                    >
                        {/* Rank Badge */}
                        <div style={{
                            position: 'absolute',
                            top: '-4px',
                            left: '-4px',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            background: i === 0 ? '#c0c0c0' : i === 1 ? '#cd7f32' : '#374151',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '9px',
                            fontWeight: '700',
                            color: i < 2 ? '#000' : '#fff',
                            border: '2px solid rgba(0,0,0,0.3)',
                            zIndex: 5,
                        }}>
                            {i + 2}
                        </div>

                        {/* Profile Image or Initial */}
                        {influencer.profileImageUrl ? (
                            <img
                                src={influencer.profileImageUrl.replace('_normal', '_200x200')}
                                alt={influencer.username}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        ) : (
                            <span style={{ fontSize: `${size * 0.35}px`, fontWeight: '700', color: 'white' }}>
                                {influencer.displayName.charAt(0).toUpperCase()}
                            </span>
                        )}

                        {/* Hover Tooltip */}
                        {isHovered && (
                            <div style={{
                                position: 'absolute',
                                bottom: '-35px',
                                background: 'rgba(0,0,0,0.95)',
                                padding: '5px 10px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                color: 'white',
                                whiteSpace: 'nowrap',
                                zIndex: 100,
                            }}>
                                @{influencer.username} • {formatEngagement(influencer.totalEngagement)}
                                {influencer.isVerified && <span style={{ color: '#60a5fa', marginLeft: '4px' }}>✓</span>}
                            </div>
                        )}
                    </div>
                );
            })}

            {/* Legend */}
            <div style={{
                position: 'absolute',
                bottom: '15px',
                left: '50%',
                transform: 'translateX(-50%)',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '10px',
            }}>
                <span style={{ color: '#60a5fa' }}>🔵 Verified</span>
                <span style={{ margin: '0 10px' }}>•</span>
                <span>Bigger = More Engagement</span>
            </div>
        </div>
    );
}

function formatEngagement(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
}




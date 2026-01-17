'use client';

import { useState, useEffect, useRef } from 'react';
import type { MapMarker, NarrativeCluster } from '@/types';

interface CenterViewProps {
    viewMode: 'map' | 'graph';
    onViewModeChange: (mode: 'map' | 'graph') => void;
    markers: MapMarker[];
    selectedNarrative: NarrativeCluster | null;
    onMarkerClick: (marker: MapMarker) => void;
}

export default function CenterView({
    viewMode,
    onViewModeChange,
    markers,
    selectedNarrative,
    onMarkerClick,
}: CenterViewProps) {
    return (
        <div className="panel" style={{ position: 'relative' }}>
            {/* View Toggle */}
            <div className="map-overlay">
                <button
                    className={`map-toggle ${viewMode === 'map' ? 'active' : ''}`}
                    onClick={() => onViewModeChange('map')}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z" />
                    </svg>
                    Map
                </button>
                <button
                    className={`map-toggle ${viewMode === 'graph' ? 'active' : ''}`}
                    onClick={() => onViewModeChange('graph')}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '4px' }}>
                        <path d="M15 7v12.97l-4.21-1.81-.79-.34V5.03L15 7zm6-1c-.55 0-1 .45-1 1v13c0 .55.45 1 1 1s1-.45 1-1V7c0-.55-.45-1-1-1zm-8 1L8.94 5.37C8.68 5.14 8.35 5 8 5c-.16 0-.32.03-.48.08L3.22 6.7C2.49 6.95 2 7.63 2 8.41v11.27c0 1.04 1.06 1.75 2.02 1.36L8 19.15l4.06 1.73c.16.07.33.12.51.12.39 0 .75-.17 1-.44l.41-.47L14 5l-.95 1.58L13 7z" />
                    </svg>
                    Graph
                </button>
            </div>

            {/* Map View */}
            {viewMode === 'map' && (
                <MapView
                    markers={markers}
                    selectedNarrative={selectedNarrative}
                    onMarkerClick={onMarkerClick}
                />
            )}

            {/* Graph View */}
            {viewMode === 'graph' && (
                <GraphView
                    selectedNarrative={selectedNarrative}
                />
            )}
        </div>
    );
}

interface MapViewProps {
    markers: MapMarker[];
    selectedNarrative: NarrativeCluster | null;
    onMarkerClick: (marker: MapMarker) => void;
}

function MapView({ markers, selectedNarrative, onMarkerClick }: MapViewProps) {
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const [mapLoaded, setMapLoaded] = useState(false);
    const [mapError, setMapError] = useState<string | null>(null);

    useEffect(() => {
        if (!mapContainer.current || mapRef.current) return;

        const initMap = async () => {
            try {
                const mapboxgl = (await import('mapbox-gl')).default;

                // Note: For production, use environment variable
                // mapbox-gl is free for low usage, but needs a token
                // For demo purposes, we'll show the map container with a note

                // Check if token exists
                const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

                if (!token) {
                    setMapError('Mapbox token not configured');
                    return;
                }

                mapboxgl.accessToken = token;

                const map = new mapboxgl.Map({
                    container: mapContainer.current!,
                    style: 'mapbox://styles/mapbox/dark-v11',
                    center: [0, 20],
                    zoom: 1.5,
                    projection: 'globe',
                });

                map.on('load', () => {
                    setMapLoaded(true);

                    // Add atmosphere effect
                    map.setFog({
                        color: 'rgb(10, 10, 10)',
                        'high-color': 'rgb(30, 30, 40)',
                        'horizon-blend': 0.1,
                    });
                });

                mapRef.current = map;
            } catch (error) {
                console.error('Map initialization error:', error);
                setMapError('Failed to initialize map');
            }
        };

        initMap();

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    // Show placeholder when no token
    if (mapError) {
        return (
            <div className="map-container" style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)',
                position: 'relative',
                overflow: 'hidden',
            }}>
                {/* Animated Globe Placeholder */}
                <div style={{
                    position: 'absolute',
                    width: '400px',
                    height: '400px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 30% 30%, #1e3a5f 0%, #0d1b2a 50%, #0a0a0a 100%)',
                    opacity: 0.5,
                    animation: 'pulse 4s ease-in-out infinite',
                }} />

                {/* Grid Overlay */}
                <div style={{
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    backgroundImage: `
            linear-gradient(rgba(59, 130, 246, 0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59, 130, 246, 0.05) 1px, transparent 1px)
          `,
                    backgroundSize: '50px 50px',
                }} />

                <div style={{
                    position: 'relative',
                    zIndex: 10,
                    textAlign: 'center',
                    padding: '40px',
                }}>
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="var(--accent-primary)" style={{ marginBottom: '16px', opacity: 0.8 }}>
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                    </svg>
                    <h3 style={{
                        color: 'var(--text-primary)',
                        marginBottom: '8px',
                        fontSize: '16px',
                        fontWeight: '600',
                    }}>
                        Global Intelligence Map
                    </h3>
                    <p style={{
                        color: 'var(--text-muted)',
                        fontSize: '13px',
                        maxWidth: '300px',
                        lineHeight: 1.5,
                    }}>
                        {mapError === 'Mapbox token not configured'
                            ? 'Add NEXT_PUBLIC_MAPBOX_TOKEN to .env.local to enable the interactive map'
                            : mapError
                        }
                    </p>

                    {/* Sample Markers Visualization */}
                    {markers.length > 0 && (
                        <div style={{
                            marginTop: '24px',
                            display: 'flex',
                            gap: '8px',
                            justifyContent: 'center',
                        }}>
                            {markers.slice(0, 5).map((marker, i) => (
                                <div
                                    key={marker.id}
                                    onClick={() => onMarkerClick(marker)}
                                    style={{
                                        width: '12px',
                                        height: '12px',
                                        borderRadius: '50%',
                                        background: marker.type === 'verified' ? 'var(--verified)' : 'var(--unverified)',
                                        cursor: 'pointer',
                                        animation: `pulse 2s ease-in-out infinite ${i * 0.3}s`,
                                    }}
                                    title={`${marker.count || 1} posts`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div ref={mapContainer} className="map-container">
            {!mapLoaded && (
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--bg-secondary)',
                }}>
                    <div className="skeleton" style={{ width: '100%', height: '100%' }} />
                </div>
            )}
        </div>
    );
}

interface GraphViewProps {
    selectedNarrative: NarrativeCluster | null;
}

function GraphView({ selectedNarrative }: GraphViewProps) {
    // ReactFlow requires client-side rendering
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return (
            <div className="map-container" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            }}>
                <div className="skeleton" style={{ width: '100%', height: '100%' }} />
            </div>
        );
    }

    return (
        <div className="map-container" style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle at center, #1a1a2e 0%, #0a0a0a 100%)',
            position: 'relative',
        }}>
            {/* Connection Lines Background */}
            <svg style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.1 }}>
                <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <circle cx="20" cy="20" r="1" fill="var(--accent-primary)" />
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>

            {selectedNarrative ? (
                <div style={{ position: 'relative', zIndex: 10 }}>
                    {/* Central Event Node */}
                    <div style={{
                        width: '150px',
                        height: '150px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--accent-primary) 0%, #1e40af 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: 'var(--shadow-glow)',
                        animation: 'pulse 3s ease-in-out infinite',
                    }}>
                        <div style={{ textAlign: 'center', padding: '20px' }}>
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="white" style={{ marginBottom: '8px' }}>
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                            </svg>
                            <div style={{ fontSize: '11px', color: 'white', fontWeight: '600' }}>
                                {selectedNarrative.tweetCount} posts
                            </div>
                        </div>
                    </div>

                    {/* Orbiting Nodes */}
                    {selectedNarrative.entities.slice(0, 6).map((entity, index) => {
                        const angle = (index / 6) * Math.PI * 2;
                        const radius = 140;
                        const x = Math.cos(angle) * radius;
                        const y = Math.sin(angle) * radius;

                        return (
                            <div
                                key={entity.name}
                                style={{
                                    position: 'absolute',
                                    left: `calc(50% + ${x}px - 30px)`,
                                    top: `calc(50% + ${y}px - 30px)`,
                                    width: '60px',
                                    height: '60px',
                                    borderRadius: '50%',
                                    background: 'var(--bg-elevated)',
                                    border: '2px solid var(--border-subtle)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '10px',
                                    color: 'var(--text-secondary)',
                                    textAlign: 'center',
                                    padding: '4px',
                                    boxShadow: 'var(--shadow-md)',
                                }}
                                title={`${entity.type}: ${entity.name}`}
                            >
                                {entity.name.substring(0, 10)}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" style={{ marginBottom: '16px', opacity: 0.3 }}>
                        <path d="M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3z" />
                    </svg>
                    <p style={{ fontSize: '13px' }}>Select a narrative to view source graph</p>
                </div>
            )}
        </div>
    );
}

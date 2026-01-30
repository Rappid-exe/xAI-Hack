'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { Tweet } from '@/types';

interface TimelinePlaybackProps {
    tweets: Tweet[];
    currentTime: number;
    minTime: number;
    maxTime: number;
    onTimeChange: (time: number) => void;
    isPlaying: boolean;
    onPlayPause: () => void;
    playbackSpeed: number;
    onSpeedChange: (speed: number) => void;
}

// Generate activity buckets for the sparkline - use fewer buckets for better visualization
function generateActivityData(tweets: Tweet[], minTime: number, maxTime: number, bucketCount: number = 50) {
    const buckets: number[] = new Array(bucketCount).fill(0);
    const timeRange = maxTime - minTime;
    if (timeRange === 0) return buckets;
    const bucketSize = timeRange / bucketCount;

    for (const tweet of tweets) {
        const tweetTime = new Date(tweet.timestamp).getTime();
        const bucketIndex = Math.min(
            Math.floor((tweetTime - minTime) / bucketSize),
            bucketCount - 1
        );
        if (bucketIndex >= 0 && bucketIndex < bucketCount) {
            buckets[bucketIndex]++;
        }
    }

    return buckets;
}

// Detect spikes - find local maxima that stand out
function detectSpikes(activityData: number[]): { index: number; intensity: number }[] {
    const spikes: { index: number; intensity: number }[] = [];
    if (activityData.length < 3) return spikes;
    
    // Calculate rolling average and standard deviation
    const nonZero = activityData.filter(v => v > 0);
    if (nonZero.length === 0) return spikes;
    
    const avg = nonZero.reduce((a, b) => a + b, 0) / nonZero.length;
    const stdDev = Math.sqrt(nonZero.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / nonZero.length);
    const threshold = avg + stdDev * 0.5; // Lower threshold for more spikes
    
    for (let i = 1; i < activityData.length - 1; i++) {
        const current = activityData[i];
        const prev = activityData[i - 1];
        const next = activityData[i + 1];
        
        // Local maximum that exceeds threshold
        if (current > threshold && current >= prev && current >= next && current > 0) {
            const intensity = Math.min((current - avg) / (stdDev || 1), 3); // Normalize intensity
            spikes.push({ index: i, intensity });
        }
    }
    
    // Limit to top 5 most intense spikes
    return spikes.sort((a, b) => b.intensity - a.intensity).slice(0, 5);
}

// Find Patient Zero (first high-engagement tweet)
function findPatientZero(tweets: Tweet[]): Tweet | null {
    if (tweets.length === 0) return null;

    // Sort by timestamp
    const sorted = [...tweets].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    // Find first tweet with media or from verified account (more likely original source)
    const primarySource = sorted.find(t => t.mediaUrls?.length || t.isVerified);
    return primarySource || sorted[0];
}

export default function TimelinePlayback({
    tweets,
    currentTime,
    minTime,
    maxTime,
    onTimeChange,
    isPlaying,
    onPlayPause,
    playbackSpeed,
    onSpeedChange,
}: TimelinePlaybackProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [hoverPosition, setHoverPosition] = useState<number | null>(null);
    const [hoverTime, setHoverTime] = useState<Date | null>(null);

    // Memoized calculations
    const activityData = useMemo(
        () => generateActivityData(tweets, minTime, maxTime),
        [tweets, minTime, maxTime]
    );

    const spikes = useMemo(
        () => detectSpikes(activityData),
        [activityData]
    );

    // Calculate activity density for visual feedback
    const activityStats = useMemo(() => {
        const total = activityData.reduce((a, b) => a + b, 0);
        const nonZeroCount = activityData.filter(v => v > 0).length;
        return {
            total,
            density: nonZeroCount / activityData.length,
            hasActivity: total > 0,
        };
    }, [activityData]);

    const patientZero = useMemo(
        () => findPatientZero(tweets),
        [tweets]
    );

    const maxActivity = useMemo(
        () => Math.max(...activityData, 1),
        [activityData]
    );

    // Calculate progress percentage
    const progress = useMemo(() => {
        if (maxTime === minTime) return 100;
        return ((currentTime - minTime) / (maxTime - minTime)) * 100;
    }, [currentTime, minTime, maxTime]);

    // Visible tweets count
    const visibleCount = useMemo(() => {
        return tweets.filter(t => new Date(t.timestamp).getTime() <= currentTime).length;
    }, [tweets, currentTime]);

    // Format time for display
    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
    };

    const formatDate = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        });
    };

    // Handle scrubber interaction
    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        setIsDragging(true);
        updateTimeFromPosition(e);
    }, []);

    const updateTimeFromPosition = useCallback((e: React.MouseEvent | MouseEvent) => {
        if (!containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        const percentage = x / rect.width;
        const newTime = minTime + percentage * (maxTime - minTime);
        onTimeChange(newTime);
    }, [minTime, maxTime, onTimeChange]);

    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (!containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        const percentage = x / rect.width;
        setHoverPosition(percentage * 100);
        setHoverTime(new Date(minTime + percentage * (maxTime - minTime)));

        if (isDragging) {
            updateTimeFromPosition(e as any);
        }
    }, [isDragging, minTime, maxTime, updateTimeFromPosition]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    const handleMouseLeave = useCallback(() => {
        setHoverPosition(null);
        setHoverTime(null);
        setIsDragging(false);
    }, []);

    // Global mouse up listener for drag release
    useEffect(() => {
        if (isDragging) {
            const handleGlobalMouseUp = () => setIsDragging(false);
            window.addEventListener('mouseup', handleGlobalMouseUp);
            return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
        }
    }, [isDragging]);

    // Patient Zero position
    const patientZeroPosition = useMemo(() => {
        if (!patientZero) return null;
        const time = new Date(patientZero.timestamp).getTime();
        return ((time - minTime) / (maxTime - minTime)) * 100;
    }, [patientZero, minTime, maxTime]);

    const speeds = [0.5, 1, 2, 4];

    return (
        <div className="timeline-playback">
            {/* Header Row */}
            <div className="timeline-header">
                <div className="timeline-stats">
                    <span className="stat-value">{visibleCount}</span>
                    <span className="stat-label">/ {tweets.length} tweets</span>
                </div>

                <div className="timeline-controls">
                    {/* Rewind Button */}
                    <button
                        className="control-button"
                        onClick={() => onTimeChange(minTime)}
                        title="Rewind to start"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
                        </svg>
                    </button>

                    {/* Play/Pause Button */}
                    <button
                        className={`play-button ${isPlaying ? 'playing' : ''}`}
                        onClick={onPlayPause}
                        title={isPlaying ? 'Pause' : 'Play'}
                    >
                        {isPlaying ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                            </svg>
                        ) : (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                        )}
                    </button>

                    {/* Skip to End Button */}
                    <button
                        className="control-button"
                        onClick={() => onTimeChange(maxTime)}
                        title="Skip to end"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                        </svg>
                    </button>

                    {/* Speed Controls */}
                    <div className="speed-controls">
                        {speeds.map((speed) => (
                            <button
                                key={speed}
                                className={`speed-btn ${playbackSpeed === speed ? 'active' : ''}`}
                                onClick={() => onSpeedChange(speed)}
                            >
                                {speed}x
                            </button>
                        ))}
                    </div>
                </div>

                <div className="timeline-time">
                    <span className="current-time">{formatTime(currentTime)}</span>
                    <span className="current-date">{formatDate(currentTime)}</span>
                </div>
            </div>

            {/* Activity Sparkline + Scrubber */}
            <div
                ref={containerRef}
                className="timeline-track"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseLeave}
            >
                {/* Activity Bars (Sparkline) - Enhanced visibility */}
                <div className="activity-bars">
                    {activityData.map((count, i) => {
                        const height = maxActivity > 0 ? (count / maxActivity) * 100 : 0;
                        const isSpike = spikes.some(s => s.index === i);
                        const position = (i / activityData.length) * 100;
                        const isPast = position <= progress;
                        const barWidth = 100 / activityData.length;

                        return (
                            <div
                                key={i}
                                className={`activity-bar ${isSpike ? 'spike' : ''} ${isPast ? 'past' : ''} ${count > 0 ? 'has-activity' : ''}`}
                                style={{
                                    height: `${Math.max(height, count > 0 ? 15 : 3)}%`,
                                    left: `${position}%`,
                                    width: `${Math.max(barWidth - 0.5, 1)}%`,
                                }}
                            />
                        );
                    })}
                </div>

                {/* Patient Zero Marker */}
                {patientZeroPosition !== null && (
                    <div
                        className="patient-zero-marker"
                        style={{ left: `${patientZeroPosition}%` }}
                        title={`Patient Zero: @${patientZero?.username}`}
                    >
                        <div className="pz-icon">P0</div>
                        <div className="pz-line" />
                    </div>
                )}

                {/* Spike Markers */}
                {spikes.map((spike, idx) => {
                    const position = (spike.index / activityData.length) * 100;
                    const size = 10 + spike.intensity * 4;
                    return (
                        <div
                            key={`spike-${spike.index}`}
                            className="spike-marker"
                            style={{ 
                                left: `${position}%`,
                                fontSize: `${size}px`,
                                opacity: 0.7 + spike.intensity * 0.1,
                            }}
                            title={`Activity Spike #${idx + 1}`}
                        >
                            🔥
                        </div>
                    );
                })}

                {/* Progress Fill */}
                <div className="progress-fill" style={{ width: `${progress}%` }} />

                {/* Scrubber Handle */}
                <div
                    className={`scrubber-handle ${isDragging ? 'dragging' : ''}`}
                    style={{ left: `${progress}%` }}
                >
                    <div className="handle-line" />
                    <div className="handle-dot" />
                </div>

                {/* Hover Preview */}
                {hoverPosition !== null && hoverTime && !isDragging && (
                    <div
                        className="hover-preview"
                        style={{ left: `${hoverPosition}%` }}
                    >
                        <div className="hover-line" />
                        <div className="hover-tooltip">
                            {hoverTime.toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </div>
                    </div>
                )}

                {/* Time Labels */}
                <div className="time-labels">
                    <span>{formatTime(minTime)}</span>
                    <span>{formatTime(maxTime)}</span>
                </div>
            </div>

            {/* Legend */}
            <div className="timeline-legend">
                <div className="legend-item">
                    <span className="legend-dot pz" />
                    <span>Patient Zero</span>
                </div>
                <div className="legend-item">
                    <span className="legend-icon">⚡</span>
                    <span>Activity Spike</span>
                </div>
                <div className="legend-item">
                    <div className="legend-bar" />
                    <span>Tweet Volume</span>
                </div>
            </div>

            <style jsx>{`
                .timeline-playback {
                    background: rgba(0, 0, 0, 0.95);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 12px;
                    padding: 16px 20px;
                    backdrop-filter: blur(20px);
                }

                .timeline-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 16px;
                }

                .timeline-stats {
                    display: flex;
                    align-items: baseline;
                    gap: 4px;
                }

                .stat-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #3b82f6;
                    font-variant-numeric: tabular-nums;
                }

                .stat-label {
                    font-size: 12px;
                    color: var(--text-muted);
                }

                .timeline-controls {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .play-button {
                    width: 44px;
                    height: 44px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
                    border: none;
                    color: white;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s;
                    box-shadow: 0 4px 15px rgba(59, 130, 246, 0.4);
                }

                .play-button:hover {
                    transform: scale(1.05);
                    box-shadow: 0 6px 20px rgba(59, 130, 246, 0.5);
                }

                .play-button.playing {
                    background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
                    box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
                }

                .control-button {
                    width: 32px;
                    height: 32px;
                    border-radius: 6px;
                    background: rgba(255, 255, 255, 0.1);
                    border: none;
                    color: var(--text-secondary);
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s;
                }

                .control-button:hover {
                    background: rgba(255, 255, 255, 0.2);
                    color: white;
                }

                .speed-controls {
                    display: flex;
                    gap: 4px;
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 8px;
                    padding: 4px;
                }

                .speed-btn {
                    padding: 6px 10px;
                    border: none;
                    background: transparent;
                    color: var(--text-muted);
                    font-size: 11px;
                    font-weight: 600;
                    cursor: pointer;
                    border-radius: 4px;
                    transition: all 0.15s;
                }

                .speed-btn:hover {
                    color: var(--text-primary);
                    background: rgba(255, 255, 255, 0.1);
                }

                .speed-btn.active {
                    background: #3b82f6;
                    color: white;
                }

                .timeline-time {
                    text-align: right;
                }

                .current-time {
                    display: block;
                    font-size: 18px;
                    font-weight: 600;
                    color: var(--text-primary);
                    font-variant-numeric: tabular-nums;
                }

                .current-date {
                    font-size: 11px;
                    color: var(--text-muted);
                }

                .timeline-track {
                    position: relative;
                    height: 60px;
                    background: rgba(255, 255, 255, 0.03);
                    border-radius: 8px;
                    cursor: pointer;
                    overflow: visible;
                    margin-bottom: 8px;
                }

                .activity-bars {
                    position: absolute;
                    bottom: 20px;
                    left: 0;
                    right: 0;
                    height: 36px;
                    display: flex;
                    align-items: flex-end;
                }

                .activity-bar {
                    position: absolute;
                    min-width: 3px;
                    background: rgba(59, 130, 246, 0.15);
                    border-radius: 2px 2px 0 0;
                    transition: all 0.2s;
                }

                .activity-bar.has-activity {
                    background: rgba(59, 130, 246, 0.4);
                    box-shadow: 0 0 4px rgba(59, 130, 246, 0.3);
                }

                .activity-bar.past {
                    background: rgba(59, 130, 246, 0.8);
                    box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
                }

                .activity-bar.spike {
                    background: rgba(251, 146, 60, 0.6);
                    box-shadow: 0 0 8px rgba(251, 146, 60, 0.4);
                }

                .activity-bar.spike.past {
                    background: rgba(251, 146, 60, 1);
                    box-shadow: 0 0 12px rgba(251, 146, 60, 0.6);
                }

                .patient-zero-marker {
                    position: absolute;
                    top: 0;
                    transform: translateX(-50%);
                    z-index: 10;
                }

                .pz-icon {
                    background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
                    color: white;
                    font-size: 9px;
                    font-weight: 700;
                    padding: 2px 6px;
                    border-radius: 4px;
                    white-space: nowrap;
                }

                .pz-line {
                    position: absolute;
                    left: 50%;
                    top: 100%;
                    width: 2px;
                    height: 40px;
                    background: linear-gradient(to bottom, #22c55e, transparent);
                    transform: translateX(-50%);
                }

                .spike-marker {
                    position: absolute;
                    top: -2px;
                    transform: translateX(-50%);
                    font-size: 12px;
                    z-index: 5;
                    filter: drop-shadow(0 0 4px rgba(250, 204, 21, 0.5));
                }

                .progress-fill {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    height: 4px;
                    background: linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%);
                    border-radius: 2px;
                    transition: width 0.1s linear;
                }

                .scrubber-handle {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    transform: translateX(-50%);
                    z-index: 20;
                    pointer-events: none;
                }

                .handle-line {
                    position: absolute;
                    left: 50%;
                    top: 0;
                    bottom: 4px;
                    width: 2px;
                    background: #3b82f6;
                    transform: translateX(-50%);
                    box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
                }

                .handle-dot {
                    position: absolute;
                    left: 50%;
                    bottom: 0;
                    width: 14px;
                    height: 14px;
                    background: #3b82f6;
                    border: 3px solid white;
                    border-radius: 50%;
                    transform: translateX(-50%);
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
                    transition: transform 0.15s;
                }

                .scrubber-handle.dragging .handle-dot {
                    transform: translateX(-50%) scale(1.2);
                }

                .hover-preview {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    transform: translateX(-50%);
                    pointer-events: none;
                    z-index: 15;
                }

                .hover-line {
                    position: absolute;
                    left: 50%;
                    top: 0;
                    bottom: 0;
                    width: 1px;
                    background: rgba(255, 255, 255, 0.3);
                    transform: translateX(-50%);
                }

                .hover-tooltip {
                    position: absolute;
                    left: 50%;
                    top: -28px;
                    transform: translateX(-50%);
                    background: rgba(0, 0, 0, 0.9);
                    color: white;
                    font-size: 11px;
                    padding: 4px 8px;
                    border-radius: 4px;
                    white-space: nowrap;
                }

                .time-labels {
                    position: absolute;
                    bottom: 4px;
                    left: 8px;
                    right: 8px;
                    display: flex;
                    justify-content: space-between;
                    font-size: 10px;
                    color: var(--text-muted);
                    pointer-events: none;
                }

                .timeline-legend {
                    display: flex;
                    gap: 16px;
                    justify-content: center;
                    margin-top: 8px;
                }

                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 10px;
                    color: var(--text-muted);
                }

                .legend-dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 2px;
                }

                .legend-dot.pz {
                    background: #22c55e;
                }

                .legend-icon {
                    font-size: 10px;
                }

                .legend-bar {
                    width: 16px;
                    height: 8px;
                    background: linear-gradient(90deg, rgba(59, 130, 246, 0.3), rgba(59, 130, 246, 0.7));
                    border-radius: 2px;
                }
            `}</style>
        </div>
    );
}


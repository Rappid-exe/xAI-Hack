'use client';

import { useState } from 'react';

export type TimeRangePreset = '1h' | '6h' | '24h' | '3d' | '7d';

interface TimeRangeSelectorProps {
    value: TimeRangePreset;
    onChange: (preset: TimeRangePreset) => void;
    disabled?: boolean;
}

const PRESETS: { key: TimeRangePreset; label: string; description: string }[] = [
    { key: '1h', label: '1H', description: 'Last hour - Breaking news' },
    { key: '6h', label: '6H', description: 'Last 6 hours - Developing' },
    { key: '24h', label: '24H', description: 'Last 24 hours - Full cycle' },
    { key: '3d', label: '3D', description: 'Last 3 days - Extended' },
    { key: '7d', label: '7D', description: 'Last 7 days - Full archive' },
];

export default function TimeRangeSelector({ value, onChange, disabled }: TimeRangeSelectorProps) {
    const [showTooltip, setShowTooltip] = useState<TimeRangePreset | null>(null);

    const selectedPreset = PRESETS.find(p => p.key === value);

    return (
        <div className="time-range-selector">
            <div className="selector-header">
                <span className="selector-label">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '6px' }}>
                        <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
                    </svg>
                    Time Range
                </span>
                {selectedPreset && (
                    <span className="selector-value">{selectedPreset.description}</span>
                )}
            </div>

            <div className="preset-buttons">
                {PRESETS.map((preset) => (
                    <button
                        key={preset.key}
                        className={`preset-btn ${value === preset.key ? 'active' : ''}`}
                        onClick={() => onChange(preset.key)}
                        onMouseEnter={() => setShowTooltip(preset.key)}
                        onMouseLeave={() => setShowTooltip(null)}
                        disabled={disabled}
                        title={preset.description}
                    >
                        {preset.label}
                        {showTooltip === preset.key && (
                            <div className="tooltip">{preset.description}</div>
                        )}
                    </button>
                ))}
            </div>
            <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'center', opacity: 0.7 }}>
                Using Twitter's default (last 7 days)
            </div>

            <style jsx>{`
                .time-range-selector {
                    margin-bottom: 16px;
                }

                .selector-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 8px;
                }

                .selector-label {
                    display: flex;
                    align-items: center;
                    font-size: 11px;
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    color: var(--text-secondary);
                }

                .selector-value {
                    font-size: 10px;
                    color: var(--text-muted);
                }

                .preset-buttons {
                    display: flex;
                    gap: 4px;
                    background: var(--bg-tertiary);
                    padding: 4px;
                    border-radius: 8px;
                }

                .preset-btn {
                    flex: 1;
                    padding: 8px 4px;
                    border: none;
                    background: transparent;
                    color: var(--text-muted);
                    font-size: 11px;
                    font-weight: 600;
                    cursor: pointer;
                    border-radius: 6px;
                    transition: all 0.15s ease;
                    position: relative;
                }

                .preset-btn:hover:not(:disabled) {
                    color: var(--text-primary);
                    background: rgba(255, 255, 255, 0.05);
                }

                .preset-btn.active {
                    background: var(--accent-primary);
                    color: white;
                    box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
                }

                .preset-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .tooltip {
                    position: absolute;
                    bottom: calc(100% + 8px);
                    left: 50%;
                    transform: translateX(-50%);
                    background: rgba(0, 0, 0, 0.95);
                    color: white;
                    font-size: 10px;
                    font-weight: 400;
                    padding: 6px 10px;
                    border-radius: 6px;
                    white-space: nowrap;
                    z-index: 100;
                    pointer-events: none;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }

                .tooltip::after {
                    content: '';
                    position: absolute;
                    top: 100%;
                    left: 50%;
                    transform: translateX(-50%);
                    border: 5px solid transparent;
                    border-top-color: rgba(0, 0, 0, 0.95);
                }
            `}</style>
        </div>
    );
}


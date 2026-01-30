'use client';

import React, { useState, useMemo, useCallback } from 'react';
import ReactFlow, {
    Node,
    Edge,
    Background,
    Controls,
    MiniMap,
    useNodesState,
    useEdgesState,
    MarkerType,
    Handle,
    Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Tweet } from '@/types';
import { TrackedEntity, EntityExtractionResult } from '@/lib/grok';

interface EntityTrackingViewProps {
    tweets: Tweet[];
    entityData: EntityExtractionResult | null;
    isLoading: boolean;
    onExtractEntities: () => void;
    onTweetSelect: (tweet: Tweet) => void;
}

// Custom Node Component
const EntityNode = ({ data }: { data: any }) => {
    const typeStyles: Record<string, { bg: string; border: string; icon: string }> = {
        person: { bg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', border: '#60a5fa', icon: '👤' },
        organization: { bg: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', border: '#a78bfa', icon: '🏢' },
        location: { bg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', border: '#34d399', icon: '📍' },
        event: { bg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', border: '#fbbf24', icon: '📅' },
        concept: { bg: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)', border: '#22d3ee', icon: '💡' },
    };

    const style = typeStyles[data.type] || typeStyles.concept;
    const size = data.importance === 'critical' ? 90 : data.importance === 'high' ? 75 : 60;
    const sentimentColor = data.sentiment > 0.2 ? '#22c55e' : data.sentiment < -0.2 ? '#ef4444' : '#94a3b8';

    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                background: style.bg,
                border: `3px solid ${style.border}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: data.selected 
                    ? `0 0 30px ${style.border}` 
                    : `0 4px 20px rgba(0,0,0,0.3)`,
                transition: 'all 0.2s',
                position: 'relative',
            }}
        >
            <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
            <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
            <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
            <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
            
            <span style={{ fontSize: size * 0.3 }}>{style.icon}</span>
            <span style={{ 
                fontSize: Math.max(8, size * 0.12), 
                fontWeight: 600, 
                color: 'white', 
                textAlign: 'center',
                maxWidth: size - 10,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                marginTop: 2,
            }}>
                {data.label.length > 12 ? data.label.slice(0, 10) + '...' : data.label}
            </span>
            
            {/* Mention count badge */}
            <div style={{
                position: 'absolute',
                top: -5,
                right: -5,
                background: '#1e293b',
                border: `2px solid ${style.border}`,
                borderRadius: '50%',
                width: 22,
                height: 22,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 9,
                fontWeight: 700,
                color: 'white',
            }}>
                {data.mentions}
            </div>

            {/* Sentiment indicator */}
            <div style={{
                position: 'absolute',
                bottom: -3,
                left: '50%',
                transform: 'translateX(-50%)',
                width: size * 0.6,
                height: 4,
                background: '#1e293b',
                borderRadius: 2,
                overflow: 'hidden',
            }}>
                <div style={{
                    width: `${50 + data.sentiment * 50}%`,
                    height: '100%',
                    background: sentimentColor,
                }} />
            </div>
        </div>
    );
};

const nodeTypes = { entity: EntityNode };

// Generate graph layout
function generateEntityGraph(entityData: EntityExtractionResult): { nodes: Node[]; edges: Edge[] } {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    
    if (!entityData?.entities || entityData.entities.length === 0) {
        return { nodes, edges };
    }

    // Sort entities by importance
    const sortedEntities = [...entityData.entities].sort((a, b) => {
        const order = { critical: 0, high: 1, medium: 2, low: 3 };
        return order[a.importance] - order[b.importance];
    });

    // Layout entities in a force-directed-like pattern
    const centerX = 400;
    const centerY = 300;
    
    sortedEntities.forEach((entity, i) => {
        // Spiral layout
        const angle = (i / sortedEntities.length) * 2 * Math.PI;
        const radius = 150 + (i % 3) * 80;
        
        // Critical entities near center
        const importance = entity.importance;
        const radiusMultiplier = importance === 'critical' ? 0.5 : importance === 'high' ? 0.8 : 1;
        
        const x = centerX + Math.cos(angle) * radius * radiusMultiplier;
        const y = centerY + Math.sin(angle) * radius * radiusMultiplier;

        nodes.push({
            id: entity.id,
            type: 'entity',
            position: { x, y },
            data: {
                label: entity.name,
                type: entity.type,
                importance: entity.importance,
                mentions: entity.mentionCount,
                sentiment: entity.sentiment.average,
                entity,
            },
        });
    });

    // Create edges from relationships
    if (entityData.relationships) {
        entityData.relationships.forEach((rel, i) => {
            const sourceNode = nodes.find(n => n.data.label.toLowerCase().includes(rel.source.toLowerCase()) || rel.source.toLowerCase().includes(n.data.label.toLowerCase()));
            const targetNode = nodes.find(n => n.data.label.toLowerCase().includes(rel.target.toLowerCase()) || rel.target.toLowerCase().includes(n.data.label.toLowerCase()));
            
            if (sourceNode && targetNode && sourceNode.id !== targetNode.id) {
                edges.push({
                    id: `edge-${i}`,
                    source: sourceNode.id,
                    target: targetNode.id,
                    type: 'default',
                    animated: true,
                    label: rel.relationship,
                    labelStyle: { 
                        fontSize: 10, 
                        fontWeight: 500,
                        fill: '#94a3b8',
                    },
                    labelBgStyle: {
                        fill: '#0f172a',
                        fillOpacity: 0.8,
                    },
                    labelBgPadding: [4, 2] as [number, number],
                    style: { 
                        stroke: '#475569', 
                        strokeWidth: Math.max(1, rel.strength / 3),
                    },
                    markerEnd: {
                        type: MarkerType.ArrowClosed,
                        width: 15,
                        height: 15,
                        color: '#475569',
                    },
                });
            }
        });
    }

    return { nodes, edges };
}

export default function EntityTrackingView({ 
    tweets, 
    entityData, 
    isLoading, 
    onExtractEntities,
    onTweetSelect 
}: EntityTrackingViewProps) {
    const [selectedEntity, setSelectedEntity] = useState<TrackedEntity | null>(null);

    const { initialNodes, initialEdges } = useMemo(() => {
        const { nodes, edges } = generateEntityGraph(entityData!);
        return { initialNodes: nodes, initialEdges: edges };
    }, [entityData]);

    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

    const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
        setSelectedEntity(node.data.entity);
    }, []);

    if (tweets.length === 0) {
        return (
            <div className="h-full flex items-center justify-center bg-slate-900/30">
                <div className="text-center text-slate-500">
                    <span className="text-6xl mb-4 block opacity-50">🔍</span>
                    <p className="text-lg font-medium">No data to analyze</p>
                    <p className="text-sm mt-2">Search for a topic to track entities</p>
                </div>
            </div>
        );
    }

    if (!entityData && !isLoading) {
        return (
            <div className="h-full flex items-center justify-center bg-slate-900/30">
                <div className="text-center max-w-md">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-emerald-500/20 flex items-center justify-center border border-slate-700/50">
                        <span className="text-5xl">🎯</span>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-200 mb-2">Entity Network</h3>
                    <p className="text-slate-400 mb-6 leading-relaxed">
                        Visualize key players, organizations, and locations as an interactive network graph.
                        See how entities relate to each other.
                    </p>
                    <button
                        onClick={onExtractEntities}
                        className="px-6 py-3 bg-gradient-to-r from-blue-500 via-purple-500 to-emerald-500 text-white rounded-lg font-medium hover:opacity-90 transition-all shadow-lg"
                    >
                        Build Entity Network
                    </button>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="h-full flex items-center justify-center bg-slate-900/30">
                <div className="text-center">
                    <div className="relative w-24 h-24 mx-auto mb-6">
                        <div className="absolute inset-0 rounded-full border-2 border-slate-700"></div>
                        <div className="absolute inset-0 rounded-full border-2 border-blue-500 border-t-transparent animate-spin"></div>
                        <div className="absolute inset-4 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" style={{ animationDirection: 'reverse' }}></div>
                    </div>
                    <h3 className="text-lg font-medium text-slate-200 mb-2">Building Entity Network</h3>
                    <p className="text-slate-500 text-sm">Grok is identifying key players...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full relative" style={{ background: '#0a0a0f' }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                nodeTypes={nodeTypes}
                fitView
                attributionPosition="bottom-left"
                style={{ background: 'transparent' }}
            >
                <Background color="#1e293b" gap={20} size={1} />
                <Controls 
                    style={{ 
                        background: '#1e293b', 
                        borderRadius: 8, 
                        border: '1px solid #334155' 
                    }} 
                />
                <MiniMap 
                    style={{ 
                        background: '#0f172a', 
                        border: '1px solid #334155',
                        borderRadius: 8,
                    }}
                    nodeColor={(node) => {
                        const colors: Record<string, string> = {
                            person: '#3b82f6',
                            organization: '#8b5cf6',
                            location: '#10b981',
                            event: '#f59e0b',
                            concept: '#06b6d4',
                        };
                        return colors[node.data?.type] || '#64748b';
                    }}
                />
            </ReactFlow>

            {/* Legend */}
            <div style={{
                position: 'absolute',
                top: 16,
                left: 16,
                background: 'rgba(15, 23, 42, 0.95)',
                border: '1px solid #334155',
                borderRadius: 12,
                padding: 16,
                zIndex: 10,
            }}>
                <h4 style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Entity Types
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                        { type: 'person', icon: '👤', label: 'People', color: '#3b82f6' },
                        { type: 'organization', icon: '🏢', label: 'Organizations', color: '#8b5cf6' },
                        { type: 'location', icon: '📍', label: 'Locations', color: '#10b981' },
                        { type: 'event', icon: '📅', label: 'Events', color: '#f59e0b' },
                    ].map(item => (
                        <div key={item.type} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                background: item.color,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 10,
                            }}>
                                {item.icon}
                            </div>
                            <span style={{ fontSize: 11, color: '#cbd5e1' }}>{item.label}</span>
                        </div>
                    ))}
                </div>
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #334155' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: '#64748b' }}>
                        <span>→</span>
                        <span>Arrows show relationships</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: '#64748b', marginTop: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e' }} />
                        <span>Positive sentiment</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: '#64748b', marginTop: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
                        <span>Negative sentiment</span>
                    </div>
                </div>
            </div>

            {/* Stats Panel */}
            <div style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: 'rgba(15, 23, 42, 0.95)',
                border: '1px solid #334155',
                borderRadius: 12,
                padding: 16,
                zIndex: 10,
                minWidth: 180,
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h4 style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>
                        Network Stats
                    </h4>
                    <button
                        onClick={onExtractEntities}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#06b6d4',
                            fontSize: 11,
                            cursor: 'pointer',
                        }}
                    >
                        ↻ Refresh
                    </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div style={{ textAlign: 'center', padding: 8, background: '#1e293b', borderRadius: 8 }}>
                        <div style={{ fontSize: 20, fontWeight: 700, color: '#3b82f6' }}>
                            {entityData?.entities.length || 0}
                        </div>
                        <div style={{ fontSize: 9, color: '#64748b', textTransform: 'uppercase' }}>Entities</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 8, background: '#1e293b', borderRadius: 8 }}>
                        <div style={{ fontSize: 20, fontWeight: 700, color: '#8b5cf6' }}>
                            {entityData?.relationships?.length || 0}
                        </div>
                        <div style={{ fontSize: 9, color: '#64748b', textTransform: 'uppercase' }}>Relations</div>
                    </div>
                </div>
                {entityData?.summary && (
                    <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 12, lineHeight: 1.5 }}>
                        {entityData.summary.slice(0, 150)}...
                    </p>
                )}
            </div>

            {/* Selected Entity Detail Panel */}
            {selectedEntity && (
                <div style={{
                    position: 'absolute',
                    bottom: 16,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'rgba(15, 23, 42, 0.98)',
                    border: '1px solid #334155',
                    borderRadius: 12,
                    padding: 20,
                    zIndex: 10,
                    maxWidth: 500,
                    width: '90%',
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <h3 style={{ fontSize: 18, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>
                                {selectedEntity.name}
                            </h3>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span style={{ 
                                    fontSize: 10, 
                                    padding: '2px 8px', 
                                    background: '#1e293b', 
                                    borderRadius: 4,
                                    color: '#94a3b8',
                                    textTransform: 'uppercase',
                                }}>
                                    {selectedEntity.type}
                                </span>
                                <span style={{ 
                                    fontSize: 10, 
                                    padding: '2px 8px', 
                                    background: selectedEntity.importance === 'critical' ? '#dc2626' : selectedEntity.importance === 'high' ? '#ea580c' : '#475569',
                                    borderRadius: 4,
                                    color: 'white',
                                    textTransform: 'uppercase',
                                }}>
                                    {selectedEntity.importance}
                                </span>
                            </div>
                        </div>
                        <button 
                            onClick={() => setSelectedEntity(null)}
                            style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 20 }}
                        >
                            ×
                        </button>
                    </div>
                    
                    {selectedEntity.keyContexts.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                            <h4 style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>Key Contexts</h4>
                            <ul style={{ margin: 0, paddingLeft: 16 }}>
                                {selectedEntity.keyContexts.slice(0, 3).map((ctx, i) => (
                                    <li key={i} style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 4 }}>{ctx}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
                        <div style={{ flex: 1, textAlign: 'center', padding: 12, background: '#1e293b', borderRadius: 8 }}>
                            <div style={{ fontSize: 24, fontWeight: 700, color: '#06b6d4' }}>{selectedEntity.mentionCount}</div>
                            <div style={{ fontSize: 10, color: '#64748b' }}>Mentions</div>
                        </div>
                        <div style={{ flex: 1, textAlign: 'center', padding: 12, background: '#1e293b', borderRadius: 8 }}>
                            <div style={{ 
                                fontSize: 24, 
                                fontWeight: 700, 
                                color: selectedEntity.sentiment.average > 0.2 ? '#22c55e' : selectedEntity.sentiment.average < -0.2 ? '#ef4444' : '#94a3b8' 
                            }}>
                                {selectedEntity.sentiment.average > 0 ? '+' : ''}{selectedEntity.sentiment.average.toFixed(2)}
                            </div>
                            <div style={{ fontSize: 10, color: '#64748b' }}>Sentiment</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
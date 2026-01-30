'use client';

import { useCallback, useMemo, useState } from 'react';
import ReactFlow, {
    Node,
    Edge,
    Background,
    Controls,
    MiniMap,
    useNodesState,
    useEdgesState,
    MarkerType,
    Position,
    Handle,
    NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { Tweet } from '@/types';

interface SourceNetworkGraphProps {
    tweets: Tweet[];
    onNodeClick?: (tweet: Tweet) => void;
}

interface UserNode {
    userId: string;
    username: string;
    displayName: string;
    isVerified: boolean;
    profileImageUrl?: string;
    tweetCount: number;
    totalEngagement: number;
    tweets: Tweet[];
    hasMedia: boolean;
    isOriginalSource: boolean; // No references to others
    referencedBy: string[]; // User IDs that referenced this user
    references: string[]; // User IDs this user referenced
}

// Custom Node Components
function UserNodeComponent({ data }: NodeProps<UserNode>) {
    const sizeScale = Math.min(1 + data.totalEngagement / 10000, 2.5);
    const baseSize = 50;
    const size = baseSize * sizeScale;

    // Determine node color based on role
    let bgGradient = 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'; // Default blue
    let borderColor = 'rgba(59, 130, 246, 0.5)';
    let glowColor = 'rgba(59, 130, 246, 0.3)';

    if (data.isOriginalSource) {
        bgGradient = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'; // Green for sources
        borderColor = 'rgba(34, 197, 94, 0.6)';
        glowColor = 'rgba(34, 197, 94, 0.4)';
    } else if (data.isVerified) {
        bgGradient = 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'; // Purple for verified
        borderColor = 'rgba(139, 92, 246, 0.6)';
        glowColor = 'rgba(139, 92, 246, 0.4)';
    } else if (data.hasMedia) {
        bgGradient = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'; // Orange for media
        borderColor = 'rgba(245, 158, 11, 0.6)';
        glowColor = 'rgba(245, 158, 11, 0.4)';
    } else if (data.referencedBy.length > 3) {
        bgGradient = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'; // Red for amplifiers
        borderColor = 'rgba(239, 68, 68, 0.6)';
        glowColor = 'rgba(239, 68, 68, 0.4)';
    }

    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                background: bgGradient,
                border: `3px solid ${borderColor}`,
                boxShadow: `0 0 ${20 * sizeScale}px ${glowColor}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                position: 'relative',
            }}
        >
            {/* Connection handles */}
            <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
            <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />

            {/* Profile image or initial */}
            {data.profileImageUrl ? (
                <img
                    src={data.profileImageUrl.replace('_normal', '_bigger')}
                    alt={data.username}
                    style={{
                        width: size * 0.7,
                        height: size * 0.7,
                        borderRadius: '50%',
                        objectFit: 'cover',
                    }}
                />
            ) : (
                <span style={{
                    fontSize: size * 0.35,
                    fontWeight: 700,
                    color: 'white',
                }}>
                    {data.displayName.charAt(0).toUpperCase()}
                </span>
            )}

            {/* Verified badge */}
            {data.isVerified && (
                <div style={{
                    position: 'absolute',
                    top: -2,
                    right: -2,
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: '#3b82f6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #0a0a0a',
                }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="white">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                    </svg>
                </div>
            )}

            {/* Source badge */}
            {data.isOriginalSource && (
                <div style={{
                    position: 'absolute',
                    top: -8,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: '#22c55e',
                    color: 'white',
                    fontSize: 8,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                }}>
                    SOURCE
                </div>
            )}

            {/* Tweet count badge */}
            {data.tweetCount > 1 && (
                <div style={{
                    position: 'absolute',
                    bottom: -4,
                    right: -4,
                    background: 'rgba(0,0,0,0.8)',
                    color: 'white',
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 6px',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.2)',
                }}>
                    {data.tweetCount}
                </div>
            )}

            {/* Username label */}
            <div style={{
                position: 'absolute',
                bottom: -24,
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: 10,
                fontWeight: 600,
                color: 'white',
                whiteSpace: 'nowrap',
                textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                maxWidth: 100,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
            }}>
                @{data.username}
            </div>
        </div>
    );
}

const nodeTypes = {
    userNode: UserNodeComponent,
};

// Build network from tweets
function buildNetwork(tweets: Tweet[]): { nodes: Node<UserNode>[]; edges: Edge[] } {
    const userMap = new Map<string, UserNode>();
    const connections: Array<{ from: string; to: string; type: 'quote' | 'reply' | 'mention' }> = [];

    // First pass: aggregate users
    for (const tweet of tweets) {
        if (!userMap.has(tweet.userId)) {
            userMap.set(tweet.userId, {
                userId: tweet.userId,
                username: tweet.username,
                displayName: tweet.displayName,
                isVerified: tweet.isVerified,
                profileImageUrl: tweet.profileImageUrl,
                tweetCount: 0,
                totalEngagement: 0,
                tweets: [],
                hasMedia: false,
                isOriginalSource: true,
                referencedBy: [],
                references: [],
            });
        }

        const user = userMap.get(tweet.userId)!;
        user.tweetCount++;
        user.totalEngagement += (tweet.retweetCount || 0) + (tweet.likeCount || 0);
        user.tweets.push(tweet);
        if (tweet.mediaUrls?.length) user.hasMedia = true;

        // Track references
        if (tweet.referenceType && tweet.referencedTweetId) {
            user.isOriginalSource = false;
        }
    }

    // Second pass: build connections from @mentions in text
    for (const tweet of tweets) {
        // Extract @mentions from tweet text
        const mentions = tweet.text.match(/@(\w+)/g) || [];
        for (const mention of mentions) {
            const mentionedUsername = mention.slice(1).toLowerCase();

            // Find if mentioned user is in our dataset
            for (const [userId, user] of userMap) {
                if (user.username.toLowerCase() === mentionedUsername && userId !== tweet.userId) {
                    connections.push({
                        from: tweet.userId,
                        to: userId,
                        type: 'mention',
                    });

                    // Update reference tracking
                    const sourceUser = userMap.get(tweet.userId);
                    if (sourceUser && !sourceUser.references.includes(userId)) {
                        sourceUser.references.push(userId);
                    }
                    if (!user.referencedBy.includes(tweet.userId)) {
                        user.referencedBy.push(tweet.userId);
                    }
                    break;
                }
            }
        }
    }

    // Filter to users with significant engagement or connections
    const significantUsers = Array.from(userMap.values())
        .filter(u => 
            u.totalEngagement >= 50 || 
            u.isVerified || 
            u.hasMedia || 
            u.referencedBy.length >= 2 ||
            u.tweetCount >= 2
        )
        .sort((a, b) => b.totalEngagement - a.totalEngagement)
        .slice(0, 50); // Limit for performance

    const significantUserIds = new Set(significantUsers.map(u => u.userId));

    // Layout: circular with engagement-based positioning
    const nodes: Node<UserNode>[] = [];
    const centerX = 400;
    const centerY = 300;

    // Sort by engagement for layout
    const sortedUsers = [...significantUsers].sort((a, b) => b.totalEngagement - a.totalEngagement);

    // Place top user in center, others in rings
    sortedUsers.forEach((user, index) => {
        let x: number, y: number;

        if (index === 0) {
            // Top influencer in center
            x = centerX;
            y = centerY;
        } else if (index < 6) {
            // Inner ring
            const angle = ((index - 1) / 5) * 2 * Math.PI - Math.PI / 2;
            const radius = 150;
            x = centerX + Math.cos(angle) * radius;
            y = centerY + Math.sin(angle) * radius;
        } else if (index < 18) {
            // Middle ring
            const angle = ((index - 6) / 12) * 2 * Math.PI - Math.PI / 2;
            const radius = 280;
            x = centerX + Math.cos(angle) * radius;
            y = centerY + Math.sin(angle) * radius;
        } else {
            // Outer ring
            const angle = ((index - 18) / (sortedUsers.length - 18)) * 2 * Math.PI - Math.PI / 2;
            const radius = 420;
            x = centerX + Math.cos(angle) * radius;
            y = centerY + Math.sin(angle) * radius;
        }

        nodes.push({
            id: user.userId,
            type: 'userNode',
            position: { x, y },
            data: user,
        });
    });

    // Build edges from connections (only between significant users)
    const edgeMap = new Map<string, Edge>();
    for (const conn of connections) {
        if (significantUserIds.has(conn.from) && significantUserIds.has(conn.to)) {
            const edgeId = `${conn.from}-${conn.to}`;
            if (!edgeMap.has(edgeId)) {
                edgeMap.set(edgeId, {
                    id: edgeId,
                    source: conn.from,
                    target: conn.to,
                    type: 'default',
                    animated: conn.type === 'mention',
                    style: {
                        stroke: conn.type === 'mention' ? '#3b82f6' : '#6b7280',
                        strokeWidth: 2,
                        opacity: 0.6,
                    },
                    markerEnd: {
                        type: MarkerType.ArrowClosed,
                        color: conn.type === 'mention' ? '#3b82f6' : '#6b7280',
                    },
                });
            }
        }
    }

    return { nodes, edges: Array.from(edgeMap.values()) };
}

export default function SourceNetworkGraph({ tweets, onNodeClick }: SourceNetworkGraphProps) {
    const [selectedUser, setSelectedUser] = useState<UserNode | null>(null);

    const { nodes: initialNodes, edges: initialEdges } = useMemo(
        () => buildNetwork(tweets),
        [tweets]
    );

    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

    const onNodeClickHandler = useCallback((event: React.MouseEvent, node: Node<UserNode>) => {
        setSelectedUser(node.data);
        if (onNodeClick && node.data.tweets.length > 0) {
            onNodeClick(node.data.tweets[0]);
        }
    }, [onNodeClick]);

    // Stats
    const stats = useMemo(() => {
        const sources = nodes.filter(n => n.data.isOriginalSource).length;
        const verified = nodes.filter(n => n.data.isVerified).length;
        const withMedia = nodes.filter(n => n.data.hasMedia).length;
        return { total: nodes.length, sources, verified, withMedia, connections: edges.length };
    }, [nodes, edges]);

    if (tweets.length === 0) {
        return (
            <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'radial-gradient(ellipse at center, #0f172a 0%, #020617 50%, #000 100%)',
                color: 'var(--text-muted)',
            }}>
                <svg width="80" height="80" viewBox="0 0 24 24" fill="currentColor" style={{ marginBottom: '16px', opacity: 0.3 }}>
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                </svg>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>No Network Data</h3>
                <p style={{ fontSize: '13px' }}>Search for a topic to visualize the source network</p>
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClickHandler}
                nodeTypes={nodeTypes}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.3}
                maxZoom={2}
                style={{ background: 'radial-gradient(ellipse at center, #0f172a 0%, #020617 50%, #000 100%)' }}
            >
                <Background color="#1e293b" gap={30} size={1} />
                <Controls
                    style={{
                        background: 'rgba(0,0,0,0.8)',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.1)',
                    }}
                />
                <MiniMap
                    style={{
                        background: 'rgba(0,0,0,0.8)',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.1)',
                    }}
                    nodeColor={(node) => {
                        if (node.data.isOriginalSource) return '#22c55e';
                        if (node.data.isVerified) return '#8b5cf6';
                        if (node.data.hasMedia) return '#f59e0b';
                        return '#3b82f6';
                    }}
                    maskColor="rgba(0,0,0,0.8)"
                />
            </ReactFlow>

            {/* Stats Panel */}
            <div style={{
                position: 'absolute',
                top: 60,
                left: 20,
                background: 'rgba(0,0,0,0.9)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
                padding: '16px',
                zIndex: 10,
            }}>
                <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>
                    🕸️ Source Network
                </h3>
                <div style={{ display: 'grid', gap: '8px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Accounts</span>
                        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{stats.total}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                        <span style={{ color: '#22c55e' }}>🟢 Sources</span>
                        <span style={{ fontWeight: '600', color: '#22c55e' }}>{stats.sources}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                        <span style={{ color: '#8b5cf6' }}>🟣 Verified</span>
                        <span style={{ fontWeight: '600', color: '#8b5cf6' }}>{stats.verified}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                        <span style={{ color: '#f59e0b' }}>🟠 Media</span>
                        <span style={{ fontWeight: '600', color: '#f59e0b' }}>{stats.withMedia}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '8px', marginTop: '4px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Connections</span>
                        <span style={{ fontWeight: '600', color: '#3b82f6' }}>{stats.connections}</span>
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div style={{
                position: 'absolute',
                bottom: 20,
                left: 20,
                background: 'rgba(0,0,0,0.9)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
                padding: '12px 16px',
                zIndex: 10,
                display: 'flex',
                gap: '16px',
                fontSize: '11px',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#22c55e' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Original Source</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#8b5cf6' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Verified</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Has Media</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>Amplifier</span>
                </div>
            </div>

            {/* Selected User Panel */}
            {selectedUser && (
                <div style={{
                    position: 'absolute',
                    top: 60,
                    right: 20,
                    width: '280px',
                    background: 'rgba(0,0,0,0.95)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    padding: '16px',
                    zIndex: 10,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                        {selectedUser.profileImageUrl ? (
                            <img
                                src={selectedUser.profileImageUrl.replace('_normal', '_bigger')}
                                alt={selectedUser.username}
                                style={{ width: '48px', height: '48px', borderRadius: '50%' }}
                            />
                        ) : (
                            <div style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '20px',
                                fontWeight: '700',
                                color: 'white',
                            }}>
                                {selectedUser.displayName.charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                                    {selectedUser.displayName}
                                </span>
                                {selectedUser.isVerified && (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#3b82f6">
                                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                                    </svg>
                                )}
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{selectedUser.username}</span>
                        </div>
                        <button
                            onClick={() => setSelectedUser(null)}
                            style={{
                                marginLeft: 'auto',
                                background: 'none',
                                border: 'none',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                fontSize: '18px',
                            }}
                        >
                            ×
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                        <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                                {selectedUser.tweetCount}
                            </div>
                            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Posts</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                                {formatNumber(selectedUser.totalEngagement)}
                            </div>
                            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Engagement</div>
                        </div>
                    </div>

                    {/* Badges */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                        {selectedUser.isOriginalSource && (
                            <span style={{ background: 'rgba(34, 197, 94, 0.2)', color: '#22c55e', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '600' }}>
                                🟢 Original Source
                            </span>
                        )}
                        {selectedUser.hasMedia && (
                            <span style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '600' }}>
                                📷 Has Media
                            </span>
                        )}
                        {selectedUser.referencedBy.length > 0 && (
                            <span style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#3b82f6', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '600' }}>
                                Referenced by {selectedUser.referencedBy.length}
                            </span>
                        )}
                    </div>

                    {/* Latest Tweet Preview */}
                    {selectedUser.tweets.length > 0 && (
                        <div style={{
                            background: 'rgba(255,255,255,0.03)',
                            borderRadius: '8px',
                            padding: '10px',
                            fontSize: '12px',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.5,
                        }}>
                            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px' }}>Latest Post</div>
                            <p style={{
                                margin: 0,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                            }}>
                                {selectedUser.tweets[0].text}
                            </p>
                        </div>
                    )}

                    {/* View on X button */}
                    <a
                        href={`https://x.com/${selectedUser.username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                            display: 'block',
                            marginTop: '12px',
                            padding: '10px',
                            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                            color: 'white',
                            textAlign: 'center',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '600',
                            textDecoration: 'none',
                        }}
                    >
                        View on X →
                    </a>
                </div>
            )}
        </div>
    );
}

function formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
}





// ============================================
// GROKANTIR - Utility Functions
// ============================================

import type { NarrativeCategory } from '@/types';

export function formatTimestamp(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;

    return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
}

export function getSentimentColor(sentiment: number): string {
    if (sentiment <= 3) return 'var(--hostile)';
    if (sentiment <= 6) return 'var(--unverified)';
    return 'var(--official)';
}

export function getReliabilityColor(reliability: 'high' | 'medium' | 'low'): string {
    switch (reliability) {
        case 'high': return 'var(--verified)';
        case 'medium': return 'var(--unverified)';
        case 'low': return 'var(--hostile)';
    }
}

export function getCategoryLabel(category: NarrativeCategory): string {
    const labels: Record<NarrativeCategory, string> = {
        breaking_news: 'Breaking',
        speculation: 'Speculation',
        official_statement: 'Official',
        rumor: 'Rumor',
        eyewitness: 'Eyewitness',
        commentary: 'Commentary',
        media_report: 'Media',
    };
    return labels[category] || category;
}

export function getCategoryBadgeClass(category: NarrativeCategory): string {
    switch (category) {
        case 'breaking_news': return 'badge-breaking';
        case 'official_statement': return 'badge-official';
        case 'eyewitness': return 'badge-verified';
        case 'rumor':
        case 'speculation': return 'badge-unverified';
        case 'commentary':
        case 'media_report': return 'badge-verified';
        default: return '';
    }
}

export function classNames(...classes: (string | boolean | undefined | null)[]): string {
    return classes.filter(Boolean).join(' ');
}

export function debounce<T extends (...args: unknown[]) => unknown>(
    func: T,
    wait: number
): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout | null = null;

    return (...args: Parameters<T>) => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
}

export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

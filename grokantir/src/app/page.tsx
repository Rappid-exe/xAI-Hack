'use client';

import { useState, useCallback } from 'react';
import LeftPanel from '@/components/layout/LeftPanel';
import CenterView from '@/components/layout/CenterView';
import RightPane from '@/components/layout/RightPane';
import type { NarrativeCluster, AnalyzedTweet, MapMarker, DashboardState } from '@/types';

// Sample data for demonstration (will be replaced with real Grok API calls)
const SAMPLE_NARRATIVES: NarrativeCluster[] = [
  {
    id: '1',
    summary: 'Reports of major infrastructure disruption affecting transportation networks in eastern region. Multiple eyewitness accounts corroborate power outages.',
    category: 'breaking_news',
    tweetCount: 847,
    tweets: [],
    sentiment: 3,
    reliability: 'medium',
    timeRange: {
      start: new Date(Date.now() - 1800000).toISOString(),
      end: new Date().toISOString(),
    },
    location: { lat: 50.4501, lng: 30.5234, accuracy: 'region' },
    entities: [
      { name: 'Eastern Grid Authority', type: 'organization', mentions: 45 },
      { name: 'Transport Ministry', type: 'organization', mentions: 23 },
      { name: 'Kyiv', type: 'location', mentions: 156 },
    ],
  },
  {
    id: '2',
    summary: 'Official government statement addresses economic policy changes. Finance Minister announces new measures effective next quarter.',
    category: 'official_statement',
    tweetCount: 423,
    tweets: [],
    sentiment: 5,
    reliability: 'high',
    timeRange: {
      start: new Date(Date.now() - 3600000).toISOString(),
      end: new Date().toISOString(),
    },
    entities: [
      { name: 'Finance Minister', type: 'person', mentions: 89 },
      { name: 'Central Bank', type: 'organization', mentions: 34 },
    ],
  },
  {
    id: '3',
    summary: 'Unverified claims circulating about diplomatic negotiations. Sources remain anonymous, details are vague.',
    category: 'speculation',
    tweetCount: 1250,
    tweets: [],
    sentiment: 4,
    reliability: 'low',
    timeRange: {
      start: new Date(Date.now() - 7200000).toISOString(),
      end: new Date().toISOString(),
    },
    entities: [
      { name: 'Geneva', type: 'location', mentions: 67 },
      { name: 'UN Council', type: 'organization', mentions: 45 },
    ],
  },
];

const SAMPLE_MARKERS: MapMarker[] = [
  { id: 'm1', location: { lat: 50.4501, lng: 30.5234 }, type: 'cluster', count: 847 },
  { id: 'm2', location: { lat: 46.4825, lng: 30.7233 }, type: 'verified', count: 156 },
  { id: 'm3', location: { lat: 48.3794, lng: 31.1656 }, type: 'unverified', count: 89 },
  { id: 'm4', location: { lat: 51.5074, lng: -0.1278 }, type: 'media', count: 234 },
];

export default function Dashboard() {
  const [state, setState] = useState<DashboardState>({
    activeKeywords: [],
    selectedNarrative: null,
    selectedTweet: null,
    viewMode: 'map',
    isLive: true,
  });

  const [narratives, setNarratives] = useState<NarrativeCluster[]>([]);
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAddKeyword = useCallback((keyword: string) => {
    if (!state.activeKeywords.includes(keyword)) {
      setState(prev => ({
        ...prev,
        activeKeywords: [...prev.activeKeywords, keyword],
      }));

      // Simulate loading narratives (replace with real API call)
      setIsAnalyzing(true);
      setTimeout(() => {
        setNarratives(SAMPLE_NARRATIVES);
        setMarkers(SAMPLE_MARKERS);
        setIsAnalyzing(false);
      }, 1500);
    }
  }, [state.activeKeywords]);

  const handleRemoveKeyword = useCallback((keyword: string) => {
    setState(prev => ({
      ...prev,
      activeKeywords: prev.activeKeywords.filter(k => k !== keyword),
    }));

    if (state.activeKeywords.length <= 1) {
      setNarratives([]);
      setMarkers([]);
    }
  }, [state.activeKeywords]);

  const handleSelectNarrative = useCallback((narrative: NarrativeCluster) => {
    setState(prev => ({
      ...prev,
      selectedNarrative: narrative,
      selectedTweet: null,
    }));
  }, []);

  const handleSelectTweet = useCallback((tweet: AnalyzedTweet | null) => {
    setState(prev => ({
      ...prev,
      selectedTweet: tweet,
    }));
  }, []);

  const handleViewModeChange = useCallback((mode: 'map' | 'graph') => {
    setState(prev => ({ ...prev, viewMode: mode }));
  }, []);

  const handleToggleLive = useCallback(() => {
    setState(prev => ({ ...prev, isLive: !prev.isLive }));
  }, []);

  const handleMarkerClick = useCallback((marker: MapMarker) => {
    if (marker.narrative) {
      handleSelectNarrative(marker.narrative);
    }
  }, [handleSelectNarrative]);

  return (
    <main className="dashboard">
      <LeftPanel
        keywords={state.activeKeywords}
        onAddKeyword={handleAddKeyword}
        onRemoveKeyword={handleRemoveKeyword}
        narratives={narratives}
        selectedNarrative={state.selectedNarrative}
        onSelectNarrative={handleSelectNarrative}
        isLive={state.isLive}
        onToggleLive={handleToggleLive}
      />

      <CenterView
        viewMode={state.viewMode}
        onViewModeChange={handleViewModeChange}
        markers={markers}
        selectedNarrative={state.selectedNarrative}
        onMarkerClick={handleMarkerClick}
      />

      <RightPane
        selectedNarrative={state.selectedNarrative}
        selectedTweet={state.selectedTweet}
        onSelectTweet={handleSelectTweet}
        isAnalyzing={isAnalyzing}
      />
    </main>
  );
}

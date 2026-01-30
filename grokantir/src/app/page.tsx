'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import LeftPanel from '@/components/layout/LeftPanel';
import CenterView from '@/components/layout/CenterView';
import RightPane from '@/components/layout/RightPane';
import type { NarrativeCluster, AnalyzedTweet, MapMarker, DashboardState, Tweet } from '@/types';
import type { ClaimExtractionResult, EntityExtractionResult, NarrativeComparisonResult } from '@/lib/grok';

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

export default function Dashboard() {
  const [state, setState] = useState<DashboardState>({
    activeKeywords: [],
    selectedNarrative: null,
    selectedTweet: null,
    viewMode: 'map',
    isLive: true,
  });

  const [allTweets, setAllTweets] = useState<Tweet[]>([]);
  const [narratives, setNarratives] = useState<NarrativeCluster[]>([]);
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [countryData, setCountryData] = useState<CountryData[]>([]);
  const [relationshipData, setRelationshipData] = useState<RelationshipGeoJSON | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Claims state
  const [claimsData, setClaimsData] = useState<ClaimExtractionResult | null>(null);
  const [isClaimsLoading, setIsClaimsLoading] = useState(false);

  // Entity state
  const [entityData, setEntityData] = useState<EntityExtractionResult | null>(null);
  const [isEntityLoading, setIsEntityLoading] = useState(false);

  // Comparison state
  const [comparisonData, setComparisonData] = useState<NarrativeComparisonResult | null>(null);
  const [isComparisonLoading, setIsComparisonLoading] = useState(false);

  // Time slider state
  const [timeWindow, setTimeWindow] = useState<number>(Date.now());

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const playbackRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate time bounds from tweets
  const { minTime, maxTime } = useMemo(() => {
    if (allTweets.length === 0) return { minTime: Date.now() - 86400000, maxTime: Date.now() };
    const times = allTweets.map(t => new Date(t.timestamp).getTime());
    return {
      minTime: Math.min(...times),
      maxTime: Math.max(...times),
    };
  }, [allTweets]);

  // Filter tweets by time window
  const filteredTweets = useMemo(() => {
    return allTweets.filter(t => new Date(t.timestamp).getTime() <= timeWindow);
  }, [allTweets, timeWindow]);

  // Playback effect - auto-advance time when playing
  useEffect(() => {
    if (isPlaying && allTweets.length > 0) {
      const timeRange = maxTime - minTime;
      // Complete playback in ~30 seconds at 1x speed
      const stepSize = (timeRange / 300) * playbackSpeed;
      const intervalMs = 100; // Update every 100ms for smooth animation

      playbackRef.current = setInterval(() => {
        setTimeWindow((prev) => {
          const next = prev + stepSize;
          if (next >= maxTime) {
            // Stop at end
            setIsPlaying(false);
            return maxTime;
          }
          return next;
        });
      }, intervalMs);

      return () => {
        if (playbackRef.current) {
          clearInterval(playbackRef.current);
        }
      };
    }
  }, [isPlaying, playbackSpeed, minTime, maxTime, allTweets.length]);

  // Stop playback when analyzing new data
  useEffect(() => {
    if (isAnalyzing) {
      setIsPlaying(false);
    }
  }, [isAnalyzing]);

  const handlePlayPause = useCallback(() => {
    if (!isPlaying && timeWindow >= maxTime) {
      // Reset to beginning if at end
      setTimeWindow(minTime);
    }
    setIsPlaying((prev) => !prev);
  }, [isPlaying, timeWindow, maxTime, minTime]);

  const handleSpeedChange = useCallback((speed: number) => {
    setPlaybackSpeed(speed);
  }, []);

  const handleAddKeyword = useCallback(async (keyword: string, timeRange: string = '24h') => {
    if (state.activeKeywords.includes(keyword)) return;

    setState(prev => ({
      ...prev,
      activeKeywords: [...prev.activeKeywords, keyword],
    }));

    setIsAnalyzing(true);
    setError(null);

    try {
      const searchResponse = await fetch(`/api/search?query=${encodeURIComponent(keyword)}&maxResults=500&timeRange=${timeRange}`);

      if (!searchResponse.ok) {
        const errorData = await searchResponse.json();
        throw new Error(errorData.error || 'Search failed');
      }

      const searchData = await searchResponse.json();
      const tweets: Tweet[] = searchData.tweets;

      if (tweets.length === 0) {
        setAllTweets([]);
        setNarratives([]);
        setMarkers([]);
        setHeatmapData([]);
        setCountryData([]);
        setRelationshipData(null);
        setIsAnalyzing(false);
        return;
      }

      // Store all tweets for time filtering
      setAllTweets(tweets);
      
      // Calculate time bounds for the new tweets
      const times = tweets.map((t: Tweet) => new Date(t.timestamp).getTime());
      const newMinTime = Math.min(...times);
      const newMaxTime = Math.max(...times);
      
      // Start at the beginning for playback experience
      setTimeWindow(newMinTime);

      // Set map data from search
      setHeatmapData(searchData.heatmapData || []);
      setCountryData(searchData.countryData || []);
      setRelationshipData(searchData.relationshipData || null);

      // Analyze tweets with Grok
      const analyzeResponse = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tweets, query: keyword }),
      });

      if (!analyzeResponse.ok) {
        const errorData = await analyzeResponse.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const analysisData = await analyzeResponse.json();
      setNarratives(analysisData.narratives || []);
      setMarkers(analysisData.markers || []);

    } catch (err) {
      console.error('Search/Analysis error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
      setNarratives([]);
      setMarkers([]);
    } finally {
      setIsAnalyzing(false);
    }
  }, [state.activeKeywords]);

  const handleRemoveKeyword = useCallback((keyword: string) => {
    setState(prev => ({
      ...prev,
      activeKeywords: prev.activeKeywords.filter(k => k !== keyword),
    }));

    if (state.activeKeywords.length <= 1) {
      setAllTweets([]);
      setNarratives([]);
      setMarkers([]);
      setHeatmapData([]);
      setCountryData([]);
      setRelationshipData(null);
      setError(null);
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

  const handleViewModeChange = useCallback((mode: 'map' | 'graph' | 'media' | 'network' | 'claims' | 'entities' | 'compare') => {
    setState(prev => ({ ...prev, viewMode: mode }));
  }, []);

  const handleExtractClaims = useCallback(async () => {
    if (allTweets.length === 0 || state.activeKeywords.length === 0) return;

    setIsClaimsLoading(true);
    try {
      const response = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tweets: allTweets,
          topic: state.activeKeywords.join(', '),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to extract claims');
      }

      const claims = await response.json();
      setClaimsData(claims);
    } catch (err) {
      console.error('Claim extraction error:', err);
      setError(err instanceof Error ? err.message : 'Failed to extract claims');
    } finally {
      setIsClaimsLoading(false);
    }
  }, [allTweets, state.activeKeywords]);

  // Clear analysis data when keywords change
  useEffect(() => {
    setClaimsData(null);
    setEntityData(null);
    setComparisonData(null);
  }, [state.activeKeywords]);

  const handleExtractEntities = useCallback(async () => {
    if (allTweets.length === 0 || state.activeKeywords.length === 0) return;

    setIsEntityLoading(true);
    try {
      const response = await fetch('/api/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tweets: allTweets,
          topic: state.activeKeywords.join(', '),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to extract entities');
      }

      const entities = await response.json();
      setEntityData(entities);
    } catch (err) {
      console.error('Entity extraction error:', err);
      setError(err instanceof Error ? err.message : 'Failed to extract entities');
    } finally {
      setIsEntityLoading(false);
    }
  }, [allTweets, state.activeKeywords]);

  const handleCompareNarratives = useCallback(async () => {
    if (allTweets.length === 0 || state.activeKeywords.length === 0) return;

    setIsComparisonLoading(true);
    try {
      const response = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tweets: allTweets,
          topic: state.activeKeywords.join(', '),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to compare narratives');
      }

      const comparison = await response.json();
      setComparisonData(comparison);
    } catch (err) {
      console.error('Narrative comparison error:', err);
      setError(err instanceof Error ? err.message : 'Failed to compare narratives');
    } finally {
      setIsComparisonLoading(false);
    }
  }, [allTweets, state.activeKeywords]);

  const handleToggleLive = useCallback(() => {
    setState(prev => ({ ...prev, isLive: !prev.isLive }));
  }, []);

  const handleMarkerClick = useCallback((marker: MapMarker) => {
    if (marker.narrative) {
      handleSelectNarrative(marker.narrative);
    }
  }, [handleSelectNarrative]);

  const handleTimeChange = useCallback((time: number) => {
    setTimeWindow(time);
  }, []);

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
        isLoading={isAnalyzing}
      />

      <CenterView
        viewMode={state.viewMode}
        onViewModeChange={handleViewModeChange}
        markers={markers}
        heatmapData={heatmapData}
        countryData={countryData}
        relationshipData={relationshipData}
        selectedNarrative={state.selectedNarrative}
        onMarkerClick={handleMarkerClick}
        isLoading={isAnalyzing}
        error={error}
        timeWindow={timeWindow}
        minTime={minTime}
        maxTime={maxTime}
        onTimeChange={handleTimeChange}
        tweetCount={filteredTweets.length}
        totalTweetCount={allTweets.length}
        allTweets={allTweets}
        narratives={narratives}
        isPlaying={isPlaying}
        onPlayPause={handlePlayPause}
        playbackSpeed={playbackSpeed}
        onSpeedChange={handleSpeedChange}
        claimsData={claimsData}
        isClaimsLoading={isClaimsLoading}
        onExtractClaims={handleExtractClaims}
        onTweetSelect={(tweet: Tweet) => handleSelectTweet(tweet as AnalyzedTweet)}
        currentKeyword={state.activeKeywords[0] || ''}
        entityData={entityData}
        isEntityLoading={isEntityLoading}
        onExtractEntities={handleExtractEntities}
        comparisonData={comparisonData}
        isComparisonLoading={isComparisonLoading}
        onCompareNarratives={handleCompareNarratives}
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

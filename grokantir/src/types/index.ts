// ============================================
// GROKANTIR - Type Definitions
// ============================================

export interface GeoLocation {
  lat: number;
  lng: number;
  accuracy?: 'exact' | 'estimated' | 'region';
}

export interface Entity {
  name: string;
  type: 'person' | 'organization' | 'location' | 'event';
  mentions: number;
}

export interface Tweet {
  id: string;
  text: string;
  timestamp: string;
  userId: string;
  username: string;
  displayName: string;
  isVerified: boolean;
  location?: string;
  mediaUrls?: string[];
  profileImageUrl?: string;
  retweetCount: number;
  likeCount: number;
  replyCount: number;
  // Network graph fields
  referencedTweetId?: string;
  referenceType?: 'retweet' | 'quote' | 'reply';
}

export interface AnalyzedTweet extends Tweet {
  analysis: TweetAnalysis;
}

export interface TweetAnalysis {
  mainSubject: string;
  sentiment: number; // 0-10
  sentimentLabel: 'negative' | 'neutral' | 'positive';
  geolocation?: GeoLocation;
  reliability: 'high' | 'medium' | 'low';
  narrativeCategory: NarrativeCategory;
  entities: Entity[];
  claimMarkers: string[];
}

export type NarrativeCategory =
  | 'breaking_news'
  | 'speculation'
  | 'official_statement'
  | 'rumor'
  | 'eyewitness'
  | 'commentary'
  | 'media_report';

export interface NarrativeCluster {
  id: string;
  summary: string;
  category: NarrativeCategory;
  tweetCount: number;
  tweets: AnalyzedTweet[];
  sentiment: number;
  reliability: 'high' | 'medium' | 'low';
  timeRange: {
    start: string;
    end: string;
  };
  location?: GeoLocation;
  entities: Entity[];
  primarySource?: AnalyzedTweet;
}

export interface MapMarker {
  id: string;
  location: GeoLocation;
  type: 'cluster' | 'verified' | 'unverified' | 'media';
  count?: number;
  narrative?: NarrativeCluster;
}

export interface GraphNode {
  id: string;
  type: 'event' | 'primary' | 'secondary' | 'aggregator';
  label: string;
  data: {
    tweet?: AnalyzedTweet;
    cluster?: NarrativeCluster;
    reliability: 'high' | 'medium' | 'low';
  };
  position: { x: number; y: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: 'retweet' | 'quote' | 'reply' | 'reference';
}

// API Types
export interface AnalyzeRequest {
  text: string;
  context?: string;
}

export interface AnalyzeResponse {
  analysis: TweetAnalysis;
  rawResponse?: string;
}

export interface StreamRequest {
  keywords: string[];
  locations?: string[];
  timeRange?: {
    start: string;
    end: string;
  };
}

export interface DashboardState {
  activeKeywords: string[];
  selectedNarrative: NarrativeCluster | null;
  selectedTweet: AnalyzedTweet | null;
  viewMode: 'map' | 'graph' | 'media' | 'network' | 'claims' | 'entities' | 'compare';
  isLive: boolean;
}

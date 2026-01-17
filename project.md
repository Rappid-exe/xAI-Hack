# Project Name: Grokantir
### Real-Time Geopolitical OSINT & Narrative Analysis Platform

## 1. Executive Summary
Grokantir is a situational awareness dashboard that leverages Grok’s real-time access to X (Twitter) data to visualize complex geopolitical events as they unfold. 

Unlike traditional search engines that rely on indexed web pages (delayed), Grokantir ingests the live "firehose" of conversation to map narrative velocity, identify primary sources, and detect sentiment shifts in real-time. It transforms unstructured social data into structured intelligence for researchers, journalists, and analysts.

## 2. The Problem
*   **Latency:** Traditional news cycles lag behind on-the-ground reporting by minutes or hours.
*   **Noise:** High-velocity events generate thousands of posts per minute, making it impossible for humans to filter signal from noise.
*   **Verification:** Identifying the "Patient Zero" (original source) of a claim is difficult amidst retweets and aggregators.

## 3. The Solution
An analytical dashboard that uses Grok to:
1.  **Extract Entities:** Identify people, locations, and organizations mentioned in real-time.
2.  **Triangulate Sources:** Map the geographical origin of information.
3.  **Analyze Narrative:** Determine if a topic is organic news, a coordinated campaign, or speculation.

---

## 4. Tech Stack

### Frontend
*   **Framework:** Next.js 14+ (App Router)
*   **Language:** TypeScript
*   **Styling:** Tailwind CSS (Focus on high-density data display, similar to Bloomberg Terminal or Linear).
*   **Visualization:**
    *   `react-map-gl` or `mapbox-gl` (Geospatial visualization).
    *   `reactflow` or `vis-vis` (Node-link diagrams for entity relationships).
    *   `recharts` (Velocity and sentiment graphs).

### Backend / AI
*   **LLM Provider:** xAI API (Grok-1 or latest beta).
*   **Data Stream:** X API (or simulated JSON stream for hackathon stability).
*   **State Management:** React Query (TanStack Query) for real-time data polling/hydration.

---

## 5. Key Features & Architecture

### A. The Global View (Geospatial Intelligence)
*   **Function:** A clean interactive map displaying active clusters of discourse.
*   **Logic:** When a keyword (e.g., "Election") is tracked, Grok parses tweets for location metadata or context clues (e.g., "At the protest in Berlin") and plots them.
*   **UI:** Heatmaps indicate volume; pins indicate verified primary media (photos/video).

### B. The Narrative Stream (Semantic Analysis)
*   **Function:** A processed feed that groups thousands of raw tweets into "Narrative Blocks."
*   **Grok Role:** Instead of showing raw text, Grok summarizes the cluster:
    *   *Cluster A (400 tweets):* "Reports of voting machine malfunction in District 9."
    *   *Cluster B (1.2k tweets):* "Official denial from Election Board."
*   **UI:** A chronological timeline of *events*, not just posts.

### C. Source Verification Graph
*   **Function:** A node graph visualizing the spread of information.
*   **Logic:**
    *   **Central Node:** The event.
    *   **Primary Nodes:** High-credibility accounts / original uploaders.
    *   **Secondary Nodes:** Aggregators and commentators.
*   **Utility:** Allows users to filter out "reactionary" noise and find the original footage or statement.

---

## 6. Implementation Strategy (Hackathon MVP)

### Step 1: Data Simulation (The "Firehose")
*Since X Enterprise API access is restricted/expensive, build a robust mocker for the demo.*
*   Create a JSON dataset representing a 30-minute window of a past event (e.g., a specific election night or natural disaster).
*   Include fields: `timestamp`, `user_location`, `text`, `media_url`, `is_verified`.

### Step 2: The "Analyst" Prompt Engineering
Configure Grok to act as a rigorous data cleaner.
*   **System Prompt:** "You are an OSINT analysis engine. Your output must be structured JSON. Extract the following from the provided text: 1. Main Subject, 2. Sentiment (0-10), 3. Geolocation (Lat/Long estimation), 4. Claim Reliability (High/Low based on specific language markers)."

### Step 3: Frontend Construction
*   **Layout:** Three-column high-density layout.
    *   *Left:* Control panel & narrative list.
    *   *Center:* Main visualization (Map/Graph toggle).
    *   *Right:* Details pane (Grok analysis of specifically selected node).
*   **Design Aesthetic:** "Clean Utility." Dark gray backgrounds (`#111`), subtle borders, distinct semantic colors (Blue for verified, Orange for unverified, Red for hostile/bot-like).

---

## 7. Differentiation (Why this works for Grok)
*   **OpenAI/Anthropic:** Their training data cutoff prevents them from analyzing events happening *right now*.
*   **Google Search:** Optimized for SEO and articles, not raw, unfiltered social sentiment.
*   **Grokantir:** Provides the immediate, raw pulse of global events with an added layer of AI logic to make it readable.

## 8. Future Roadmap
*   **Computer Vision:** Integrate Grok Vision to auto-verify if images match the claimed location (Geolocating based on landmarks).
*   **Cross-Platform:** Correlate X data with live news RSS feeds to spot discrepancies between mainstream media and citizen journalism.
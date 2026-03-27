/**
 * EchoReel Growth Dashboard
 * ─────────────────────────
 * · Video tracker (paste URL, tag, log stats)
 * · Per-video analytics with growth chart
 * · 10-day Instagram Reels + YouTube lecture calendar
 * · Copy-paste hashtag library by topic
 * · Earnings estimator & monetization roadmap
 * · Face capture (webcam + upload) → HeyGen talking-photo
 * · AI growth suggestions based on niche
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import {
  TrendingUp, Video, Hash, Calendar, DollarSign, Camera,
  Plus, Trash2, Copy, Check, ExternalLink, ChevronDown,
  ChevronUp, Star, Zap, Target, Users, Eye, Heart,
  MessageSquare, BarChart2, Youtube, Instagram, Lightbulb,
  Mic2, Upload, X, Play, RefreshCw, Award, Rocket
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, Legend
} from 'recharts'

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const NICHE = {
  insta: 'Automation Tools & SaaS (CRM, AI Trading, Lead Generation)',
  youtube: 'Software Engineering Lectures (Java, JS, Node, React, MySQL, Zapier, Notion)',
  goal: '1M reach in 30 days · Monetize in 30 days',
}

const CONTENT_CALENDAR = [
  // Instagram Reels
  {
    day: 1, platform: 'instagram', type: 'Reel',
    title: 'I built a CRM that books 100 leads/day automatically 🤖',
    hook: '"Stop manually following up leads — here\'s the automation that does it for you"',
    script: 'Open with your face saying: "This one automation saved my client $8,000/month." Then screen-record the CRM workflow. End with CTA: "Follow for the full tutorial."',
    hashtags: '#CRM #LeadGeneration #BusinessAutomation #SaaSTools #AITools #AutomationHacks #EntrepreneurLife #GrowthHacking #StartupTools #NoCode',
    duration: '30–45s',
    cta: 'Follow + save this',
    thumbnail: 'Split screen: Terminal running + $$ counter ticking up',
  },
  {
    day: 1, platform: 'youtube', type: 'Lecture',
    title: 'Java Design Patterns in 10 Minutes — The 3 You Must Know',
    hook: '"After 8 years as a software architect, these 3 patterns appear in every production codebase"',
    script: 'Intro (30s): Who you are + what they\'ll learn. Singleton pattern (2m): Code + real use case. Observer pattern (3m): Event-driven systems. Factory pattern (3m): Why not just new(). Summary + next video teaser (1.5m).',
    hashtags: '#Java #DesignPatterns #SoftwareArchitecture #JavaDeveloper #ProgrammingTutorial #CleanCode #OOP #SoftwareEngineering #BackendDevelopment #Tech',
    duration: '10–12min',
    cta: 'Subscribe for weekly Java deep-dives',
    thumbnail: 'Dark bg, Java logo, "3 Patterns Every Dev Needs"',
  },
  {
    day: 2, platform: 'instagram', type: 'Reel',
    title: 'AI Trading Bot that made 23% returns last month 📈',
    hook: '"I coded a trading bot in JavaScript — here\'s the live dashboard"',
    script: 'Face cam: "This isn\'t financial advice — but this IS what an AI trading strategy looks like in code." Screen share dashboard. Show entry/exit signals. End: "The algorithm + source code — link in bio."',
    hashtags: '#AITrading #TradingBot #AlgorithmicTrading #TechInvesting #CryptoBot #FinTech #PassiveIncome #Coding #JavaScript #BuildInPublic',
    duration: '45–60s',
    cta: 'Link in bio for source code',
    thumbnail: 'Green candlestick chart + code overlay',
  },
  {
    day: 2, platform: 'youtube', type: 'Lecture',
    title: 'JavaScript Closures Explained — The Concept 90% of Devs Get Wrong',
    hook: '"I\'ve interviewed 200+ developers — most can\'t explain this"',
    script: 'Show a closure bug (2m). Explain the scope chain visually (3m). Real-world examples: memoization, private state, event handlers (4m). Quiz at end (1m).',
    hashtags: '#JavaScript #JSClosures #WebDevelopment #Frontend #JSInterview #LearnToCode #Programming #NodeJS #ReactJS #CodeNewbie',
    duration: '10–12min',
    cta: 'Drop your closure code in comments — I\'ll review it',
    thumbnail: '"Closures Explained" + confused vs confident meme split',
  },
  {
    day: 3, platform: 'instagram', type: 'Reel',
    title: 'Zapier + Notion = Full CRM for FREE in 10 minutes ⚡',
    hook: '"You\'re spending money on Salesforce but this does 80% of it for $0"',
    script: 'Time-lapse screen recording: Open Notion → create CRM template → connect Zapier → show a lead auto-filling. Voiceover throughout. End: "Template link in bio. Follow for more."',
    hashtags: '#Zapier #Notion #CRM #NoCode #Automation #ProductivityHacks #WorkSmarter #Tools #Entrepreneur #BusinessAutomation',
    duration: '60s',
    cta: 'Save this + grab template in bio',
    thumbnail: 'Zapier logo + Notion logo + "FREE CRM" text',
  },
  {
    day: 3, platform: 'youtube', type: 'Lecture',
    title: 'Node.js Event Loop — Why Your Code Blocks and How to Fix It',
    hook: '"Every Node.js developer has hit this wall — here\'s exactly what\'s happening"',
    script: 'Visualize the call stack + event loop (3m). Show blocking vs non-blocking code side by side (3m). Promises, async/await in context (3m). Performance profiling demo (2m).',
    hashtags: '#NodeJS #EventLoop #BackendDevelopment #JavaScript #AsyncProgramming #NodeJSTutorial #WebDev #ServerSide #Programming #TechEducation',
    duration: '12–15min',
    cta: 'Like if this finally made the event loop click',
    thumbnail: 'Animated event loop diagram + "Finally Explained"',
  },
  {
    day: 4, platform: 'instagram', type: 'Reel',
    title: 'I automated my entire client onboarding with these 3 tools 🔥',
    hook: '"What used to take 4 hours now takes 4 minutes"',
    script: 'Face cam opener. Show the 3 tools: Make.com + Airtable + Stripe. Walk through the automation flow in 40 seconds. End with time saved metric. CTA.',
    hashtags: '#ClientOnboarding #Automation #Freelancer #AgencyLife #BusinessTools #Productivity #MakeDotCom #Airtable #SaaS #TimeIsMoneyy',
    duration: '45s',
    cta: 'DM me "ONBOARD" for the full template',
    thumbnail: 'Before (tired emoji) → After (money emoji)',
  },
  {
    day: 4, platform: 'youtube', type: 'Lecture',
    title: 'React Hooks Deep Dive — useCallback vs useMemo (With Real Examples)',
    hook: '"These two hooks are misused in 80% of React codebases I\'ve reviewed"',
    script: 'What is memoization? (2m). useCallback: when + when NOT to use (3m). useMemo: expensive calculations only (3m). Performance profiler demo: before/after (3m). Summary (1m).',
    hashtags: '#ReactJS #ReactHooks #useCallback #useMemo #FrontendDevelopment #ReactTips #WebDevelopment #JavaScript #PerformanceOptimization #ReactDeveloper',
    duration: '12min',
    cta: 'What React hook confuses you most? Drop it below',
    thumbnail: 'useCallback vs useMemo code comparison',
  },
  {
    day: 5, platform: 'instagram', type: 'Reel',
    title: 'The lead generation system that gets me 50 inbound leads weekly 📩',
    hook: '"I don\'t cold outreach anymore — the system does it"',
    script: 'Show LinkedIn automation → webhook → CRM → auto-email sequence. Each step in 8–10 seconds. Data dashboard showing lead count. "The full build — follow for part 2."',
    hashtags: '#LeadGeneration #B2BMarketing #LinkedInAutomation #SalesAutomation #GrowthHacking #Inbound #MarketingTools #ColdEmail #SaaS #BuildInPublic',
    duration: '50s',
    cta: 'Part 2 drops tomorrow — follow now',
    thumbnail: 'Inbox full of leads + "50/week" counter',
  },
  {
    day: 5, platform: 'youtube', type: 'Lecture',
    title: 'MySQL Indexing Strategy — Speed Up Your Queries by 100x',
    hook: '"I found a query taking 14 seconds. 3 minutes later it ran in 80ms"',
    script: 'Show the slow query (1m). EXPLAIN command walkthrough (3m). B-Tree index internals (3m). Composite indexes: the rule of thumb (2m). Live demo: before/after EXPLAIN (2m). When NOT to index (1m).',
    hashtags: '#MySQL #DatabaseOptimization #SQLTutorial #BackendDev #DatabaseDesign #QueryOptimization #SQL #SoftwareEngineering #PerformanceTuning #DatabaseIndex',
    duration: '12–14min',
    cta: 'Paste your slow query in comments',
    thumbnail: 'Query runtime "14s → 0.08s" with MySQL logo',
  },
  {
    day: 6, platform: 'instagram', type: 'Reel',
    title: 'How I built a SaaS product in a weekend and got my first paying customer 💸',
    hook: '"$97/month subscription, built with React + Node in 48 hours"',
    script: 'Saturday morning → idea. Saturday evening → MVP deployed. Sunday → landing page live. Monday → first Stripe payment. Fast-cut with timestamps. Final: revenue dashboard.',
    hashtags: '#SaaS #IndieHacker #BuildInPublic #SideProject #MicroSaaS #StartupLife #ReactJS #NodeJS #WebDev #PassiveIncome',
    duration: '60s',
    cta: 'Which SaaS idea should I build next? Comment below',
    thumbnail: 'Stripe dashboard showing first payment',
  },
  {
    day: 6, platform: 'youtube', type: 'Lecture',
    title: 'Zapier Automation Masterclass — Connect Any API Without Code',
    hook: '"I replaced a $5,000/month developer with Zapier automations"',
    script: 'Zapier vs Make vs n8n overview (2m). Building a real automation: CRM → Email → Slack (5m). Webhooks explained simply (3m). Error handling best practices (2m). My top 5 Zaps (3m).',
    hashtags: '#Zapier #NoCode #Automation #WorkflowAutomation #BusinessTools #Entrepreneur #APIIntegration #SaaS #ProductivityTools #TechTutorial',
    duration: '15min',
    cta: 'Share your best Zapier workflow',
    thumbnail: 'Zapier zap flow diagram + "No Code" badge',
  },
  {
    day: 7, platform: 'instagram', type: 'Reel',
    title: 'React app → Production in 60 seconds (Vercel deploy cheat code) ⚡',
    hook: '"Most developers still FTP files. This is 2025."',
    script: 'Screen record: git push → Vercel auto-deploy → live URL in 45 seconds. Add voiceover in your cloned voice explaining each step. Final frame: "Your app is live."',
    hashtags: '#ReactJS #Vercel #WebDevelopment #Deployment #Frontend #JavaScript #DevOps #CloudDeploy #FullStack #WebDevTips',
    duration: '60s',
    cta: 'Like if you still remember deploying via FTP 😂',
    thumbnail: 'Terminal running + "LIVE" green badge',
  },
  {
    day: 7, platform: 'youtube', type: 'Lecture',
    title: 'Notion as a Developer\'s OS — My Complete Productivity Setup',
    hook: '"I manage 3 SaaS products, 12 clients, and a team of 5 — all in Notion"',
    script: 'Tour of my Notion workspace (3m). Project tracker + sprint board (3m). Client CRM in Notion (3m). Automation with Zapier integration (3m). Template giveaway (3m).',
    hashtags: '#Notion #NotionSetup #ProductivityForDevelopers #NotionTips #PKM #ProjectManagement #Developer #WorkflowDesign #Automation #TechProductivity',
    duration: '15min',
    cta: 'Free template in description — grab it',
    thumbnail: 'Clean Notion dashboard screenshot + "Dev\'s OS"',
  },
  {
    day: 8, platform: 'instagram', type: 'Reel',
    title: 'AI tools that replaced 3 hours of my work daily 🤖',
    hook: '"I track every hour I save with AI — here\'s last month\'s data"',
    script: 'List format: Tool 1 (Claude) → copywriting. Tool 2 (Cursor) → coding. Tool 3 (Make.com) → automation. Tool 4 (Midjourney) → visuals. Each with time saved. Total: 21 hours/week.',
    hashtags: '#AITools #ArtificialIntelligence #DeveloperTools #Productivity #AIWorkflow #Automation #FutureOfWork #TechTools #DevLife #WorkSmart',
    duration: '45s',
    cta: 'Save this list — you\'ll thank me later',
    thumbnail: 'AI logo collage + "3 hours saved daily"',
  },
  {
    day: 8, platform: 'youtube', type: 'Lecture',
    title: 'Spring Boot REST API — Build, Secure, and Deploy in 15 Minutes',
    hook: '"The fastest way to build a production-ready Java API in 2025"',
    script: 'Spring Initializr setup (1m). Entity + Repository + Controller (5m). JWT authentication (4m). Docker containerization (3m). Deploy to Railway (2m).',
    hashtags: '#SpringBoot #Java #RESTapi #BackendDevelopment #JavaDeveloper #SpringFramework #MicroServices #Docker #API #JavaTutorial',
    duration: '15min',
    cta: 'GitHub link in description',
    thumbnail: 'Spring Boot logo + API endpoint screenshot',
  },
  {
    day: 9, platform: 'instagram', type: 'Reel',
    title: 'From developer to $10k/month — here\'s my exact business model 💰',
    hook: '"I stopped trading time for money in 2023. Here\'s what replaced it."',
    script: 'Revenue stream 1: SaaS subscriptions ($4k/month). Stream 2: Course sales ($3k/month). Stream 3: Consulting ($3k/month). Show the actual numbers. "Follow for the how."',
    hashtags: '#DeveloperIncome #SoftwareDeveloper #PassiveIncome #SaaS #OnlineBusiness #Freelancing #TechEntrepreneur #BuildInPublic #IncomeStreams #DeveloperLife',
    duration: '50s',
    cta: 'Which income stream would you start with? Comment!',
    thumbnail: 'Revenue breakdown pie chart + real numbers',
  },
  {
    day: 9, platform: 'youtube', type: 'Lecture',
    title: 'JavaScript Async/Await — Master It in 10 Minutes (With Real Project)',
    hook: '"Callbacks → Promises → Async/Await: I\'ll show you why each exists"',
    script: 'Callback hell demo (2m). Promises: chaining + error handling (3m). Async/Await: the syntax + real examples (3m). Error handling with try/catch (2m).',
    hashtags: '#JavaScript #AsyncAwait #Promises #WebDevelopment #JSBeginner #FrontendDev #NodeJS #LearnJavaScript #CodingTutorial #JSAsync',
    duration: '10min',
    cta: 'Build along with me — code in the description',
    thumbnail: '"Async/Await Finally Explained" + promise chain diagram',
  },
  {
    day: 10, platform: 'instagram', type: 'Reel',
    title: 'The automation stack that runs my entire business on autopilot 🚀',
    hook: '"I go on vacation and the business still runs. Here\'s how."',
    script: 'Full stack diagram: Zapier triggers → CRM updates → Email sequences → Invoice generation → Slack notifications. Show each in action. "The stack list is in my bio." Final: laptop closing + beach.',
    hashtags: '#BusinessAutomation #PassiveIncome #Entrepreneur #AutomationTools #SaaS #Zapier #Notion #CRM #WorkFromAnywhere #ScaleYourBusiness',
    duration: '60s',
    cta: 'DM me "STACK" for the full tool list',
    thumbnail: 'Automation flow diagram + "autopilot" text',
  },
  {
    day: 10, platform: 'youtube', type: 'Lecture',
    title: 'React Architecture for Enterprise Apps — Patterns I Use at Scale',
    hook: '"I\'ve built React apps used by 50,000+ users — here\'s what the architecture looks like"',
    script: 'Folder structure (2m). State management: Zustand vs Redux (3m). Data fetching with React Query (3m). Code splitting + lazy loading (3m). Error boundaries (2m). Testing strategy (2m).',
    hashtags: '#ReactJS #ReactArchitecture #EnterpriseReact #FrontendArchitecture #WebDevelopment #JavaScript #ReactPatterns #ScalableCode #TechArchitecture #SoftwareDesign',
    duration: '15min',
    cta: 'GitHub repo with the template in description',
    thumbnail: 'Enterprise architecture diagram + React logo',
  },
]

const HASHTAG_SETS = {
  'CRM & Lead Gen': '#CRM #LeadGeneration #B2BMarketing #SalesAutomation #BusinessAutomation #GrowthHacking #Inbound #MarketingTools #ColdEmail #SaaS #LinkedInAutomation #Pipeline #SalesTools #ClientAcquisition #DigitalMarketing',
  'AI & Automation': '#AITools #Automation #NoCode #Zapier #Make #ArtificialIntelligence #MachineLearning #AIWorkflow #Productivity #FutureOfWork #TechTools #WorkSmart #AutomationHacks #BuildInPublic #AIBusiness',
  'AI Trading': '#AITrading #TradingBot #AlgorithmicTrading #TechInvesting #CryptoBot #FinTech #QuantTrading #TradingAlgo #MarketAutomation #RetailInvesting #TradingTech #BacktestingStrategy #TradingSystem #AlgoBot #FinanceTech',
  'Java & Backend': '#Java #SpringBoot #BackendDevelopment #JavaDeveloper #RESTapi #Microservices #JVM #SpringFramework #JavaTutorial #SoftwareEngineering #BackendDev #Docker #Kubernetes #JavaEE #ServerSide',
  'JavaScript & React': '#JavaScript #ReactJS #ReactHooks #Frontend #WebDevelopment #NodeJS #TypeScript #JSAsync #ViteJS #WebDev #FrontendDev #JSInterview #LearnJavaScript #ReactDeveloper #FullStack',
  'MySQL & Databases': '#MySQL #SQL #DatabaseDesign #QueryOptimization #BackendDev #DatabaseIndex #PostgreSQL #DataEngineering #SQLTutorial #DatabasePerformance #SchemaDesign #Indexing #DBOptimization #DataModeling #SQLDeveloper',
  'Zapier & Notion': '#Zapier #Notion #NoCode #WorkflowAutomation #ProductivityTools #Automation #NotionSetup #BusinessTools #TaskManagement #ProjectManagement #NotionTemplate #ZapierWorkflow #APIIntegration #WorkflowDesign #AutomationTools',
  'Monetization': '#DeveloperIncome #SideProject #MicroSaaS #IndieHacker #PassiveIncome #SaaSFounder #BuildInPublic #Bootstrapped #OnlineBusiness #TechEntrepreneur #DeveloperLife #CourseCreator #DigitalProducts #SideHustle #TechBusiness',
  'Growth & Viral': '#ViralContent #GrowthHacking #ContentCreator #SocialMediaGrowth #ReelsStrategy #InstagramGrowth #YouTubeStrategy #PersonalBranding #InfluencerMarketing #ContentMarketing #Viral #CreateContent #CreatorEconomy #MonetizeYourself #1Million',
}

const GROWTH_TIPS = [
  { icon: '🎯', tip: 'Post at 7am–9am IST and 7pm–9pm IST for max India+US overlap reach', priority: 'Critical' },
  { icon: '🎬', tip: 'First 2 seconds must show YOUR FACE + hook text on screen. Viewers skip in 0.3s', priority: 'Critical' },
  { icon: '📌', tip: 'Pin 3 best-performing reels. New visitors judge your account in 4 seconds', priority: 'High' },
  { icon: '💬', tip: 'Reply to every comment in first 60 minutes — algorithm rewards engagement velocity', priority: 'Critical' },
  { icon: '🔁', tip: 'Repurpose every YouTube lecture as 3 Instagram reels (hook, body, CTA separately)', priority: 'High' },
  { icon: '🤝', tip: 'Collab with 1 creator per week in adjacent niche (finance + tech overlap = gold)', priority: 'High' },
  { icon: '📧', tip: 'Capture emails from every post. 1,000 email subs = more reliable than 10,000 followers', priority: 'Medium' },
  { icon: '🎙️', tip: 'Always include your face in first 3 seconds. Face-cam content gets 3x more watch time', priority: 'Critical' },
  { icon: '📊', tip: 'Track watch-through rate. If < 40%, rewrite your hook. If > 70%, scale that format', priority: 'High' },
  { icon: '💡', tip: 'Use "Save this post" CTA on carousel posts — saves signal the algorithm heavily', priority: 'High' },
  { icon: '🚀', tip: 'YouTube: upload Tuesday or Thursday 3pm–5pm IST for best search indexing', priority: 'Medium' },
  { icon: '🎭', tip: 'Show real terminal output, real dashboards, real Stripe numbers — authenticity > polish', priority: 'High' },
]

const MONETIZATION_ROADMAP = [
  { week: 'Week 1', action: 'Post 2x/day Reels + 3x YouTube. Build to 1,000 followers.', revenue: '₹0 (setup phase)', milestone: '1K followers' },
  { week: 'Week 2', action: 'Launch paid Zapier+CRM template (₹999). DM all commenters.', revenue: '₹5,000–15,000', milestone: '5K followers' },
  { week: 'Week 3', action: 'Offer CRM audit calls (₹2,499/call). Promote in stories daily.', revenue: '₹20,000–40,000', milestone: '20K followers' },
  { week: 'Week 4', action: 'Launch automation course (₹4,999). Instagram paid partnership outreach.', revenue: '₹50,000–1,00,000', milestone: '1L followers' },
  { week: 'Month 2', action: 'YouTube monetization unlocked (1K subs + 4K hours). Sponsorships.', revenue: '₹1,00,000+', milestone: 'Monetized' },
]

// ─── HELPER HOOKS ─────────────────────────────────────────────────────────────

function useCopy() {
  const [copied, setCopied] = useState(null)
  const copy = (text, id) => {
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }
  return [copied, copy]
}

function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial } catch { return initial }
  })
  const save = (v) => {
    setVal(v)
    localStorage.setItem(key, JSON.stringify(v))
  }
  return [val, save]
}

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color = 'text-brand-400', trend }) {
  return (
    <div className="glass rounded-2xl p-4 flex items-center gap-4">
      <div className={`p-3 rounded-xl bg-white/5 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-xl font-bold text-gray-900">{value}</p>
        {sub && <p className="text-xs text-gray-400">{sub}</p>}
      </div>
      {trend && (
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${trend > 0 ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
  )
}

function PlatformBadge({ platform }) {
  return platform === 'youtube'
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[10px] font-bold"><Youtube className="w-3 h-3" />YouTube</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-400 text-[10px] font-bold"><Instagram className="w-3 h-3" />Instagram</span>
}

// ─── TABS ─────────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'overview',  label: 'Overview',      icon: BarChart2 },
  { id: 'tracker',   label: 'Video Tracker',  icon: Video },
  { id: 'calendar',  label: '10-Day Plan',   icon: Calendar },
  { id: 'hashtags',  label: 'Hashtags',      icon: Hash },
  { id: 'face',      label: 'Face Studio',   icon: Camera },
  { id: 'earnings',  label: 'Earnings',      icon: DollarSign },
  { id: 'grow',      label: 'Grow More',     icon: Rocket },
]

// ─── VIDEO TRACKER ────────────────────────────────────────────────────────────

function VideoTracker() {
  const [videos, setVideos] = useLocalStorage('echoreel_videos', [])
  const [form, setForm] = useState({ url: '', title: '', platform: 'youtube', views: '', likes: '', comments: '', date: new Date().toISOString().split('T')[0] })
  const [showAdd, setShowAdd] = useState(false)

  const addVideo = () => {
    if (!form.url || !form.title) return
    const newVid = {
      ...form, id: Date.now(),
      views: parseInt(form.views) || 0,
      likes: parseInt(form.likes) || 0,
      comments: parseInt(form.comments) || 0,
      history: [{ date: form.date, views: parseInt(form.views) || 0, likes: parseInt(form.likes) || 0 }],
    }
    setVideos([newVid, ...videos])
    setForm({ url: '', title: '', platform: 'youtube', views: '', likes: '', comments: '', date: new Date().toISOString().split('T')[0] })
    setShowAdd(false)
  }

  const updateStats = (id, field, val) => {
    setVideos(videos.map(v => v.id === id ? {
      ...v, [field]: parseInt(val) || 0,
      history: [...(v.history || []), { date: new Date().toISOString().split('T')[0], views: field === 'views' ? parseInt(val) || 0 : v.views, likes: field === 'likes' ? parseInt(val) || 0 : v.likes }].slice(-14),
    } : v))
  }

  const removeVideo = (id) => setVideos(videos.filter(v => v.id !== id))

  const totalViews = videos.reduce((s, v) => s + v.views, 0)
  const totalLikes = videos.reduce((s, v) => s + v.likes, 0)

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard icon={Video} label="Videos Tracked" value={videos.length} color="text-accent-400" />
        <StatCard icon={Eye} label="Total Views" value={totalViews.toLocaleString()} color="text-brand-400" />
        <StatCard icon={Heart} label="Total Likes" value={totalLikes.toLocaleString()} color="text-pink-400" />
      </div>

      {/* Add Video */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Track a Video</h3>
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary text-sm flex items-center gap-1.5 px-4 py-2">
            <Plus className="w-4 h-4" /> Add Video
          </button>
        </div>

        {showAdd && (
          <div className="grid grid-cols-2 gap-3 border-t border-gray-200 pt-4">
            <div className="col-span-2">
              <label className="label">Video URL (YouTube or Instagram)</label>
              <input className="input-field text-sm" placeholder="https://youtube.com/watch?v=..." value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="label">Video Title</label>
              <input className="input-field text-sm" placeholder="Java Design Patterns in 10 Minutes" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="label">Platform</label>
              <select className="input-field text-sm" value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))}>
                <option value="youtube">YouTube</option>
                <option value="instagram">Instagram</option>
              </select>
            </div>
            <div>
              <label className="label">Date Published</label>
              <input type="date" className="input-field text-sm" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <label className="label">Current Views</label>
              <input type="number" className="input-field text-sm" placeholder="0" value={form.views} onChange={e => setForm(f => ({ ...f, views: e.target.value }))} />
            </div>
            <div>
              <label className="label">Likes</label>
              <input type="number" className="input-field text-sm" placeholder="0" value={form.likes} onChange={e => setForm(f => ({ ...f, likes: e.target.value }))} />
            </div>
            <div className="col-span-2 flex gap-2">
              <button onClick={addVideo} className="btn-primary flex-1">Add to Tracker</button>
              <button onClick={() => setShowAdd(false)} className="btn-secondary px-4">Cancel</button>
            </div>
          </div>
        )}
      </div>

      {/* Videos List */}
      {videos.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <Video className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No videos tracked yet. Add your first video above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map(vid => (
            <div key={vid.id} className="card">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <PlatformBadge platform={vid.platform} />
                    <span className="text-xs text-gray-400">{vid.date}</span>
                  </div>
                  <p className="font-semibold text-gray-900 text-sm truncate">{vid.title}</p>
                  <a href={vid.url} target="_blank" rel="noreferrer" className="text-xs text-brand-400 hover:underline flex items-center gap-1 mt-0.5">
                    <ExternalLink className="w-3 h-3" /> Open video
                  </a>
                </div>
                <button onClick={() => removeVideo(vid.id)} className="text-gray-300 hover:text-red-400 transition-colors p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Stats inputs */}
              <div className="grid grid-cols-3 gap-2 mt-3">
                {[
                  { label: 'Views', field: 'views', icon: Eye, color: 'text-brand-400' },
                  { label: 'Likes', field: 'likes', icon: Heart, color: 'text-pink-400' },
                  { label: 'Comments', field: 'comments', icon: MessageSquare, color: 'text-green-400' },
                ].map(({ label, field, icon: Icon, color }) => (
                  <div key={field} className="glass-light rounded-xl p-2">
                    <div className={`flex items-center gap-1 text-[10px] mb-1 ${color}`}>
                      <Icon className="w-3 h-3" />{label}
                    </div>
                    <input
                      type="number"
                      className="w-full bg-transparent text-sm font-bold text-gray-900 border-none outline-none"
                      value={vid[field]}
                      onChange={e => updateStats(vid.id, field, e.target.value)}
                    />
                  </div>
                ))}
              </div>

              {/* Mini chart */}
              {vid.history && vid.history.length > 1 && (
                <div className="mt-3 h-16">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={vid.history}>
                      <Area type="monotone" dataKey="views" stroke="#4c78ff" fill="#4c78ff22" strokeWidth={2} dot={false} />
                      <XAxis dataKey="date" hide />
                      <Tooltip contentStyle={{ background: '#fff', border: '1px solid rgba(76,120,255,0.3)', borderRadius: 8, fontSize: 11 }} labelStyle={{ color: '#111827' }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── CONTENT CALENDAR ─────────────────────────────────────────────────────────

function ContentCalendar() {
  const [filter, setFilter] = useState('all')
  const [expandedDay, setExpandedDay] = useState(1)
  const [copied, copy] = useCopy()

  const days = [...new Set(CONTENT_CALENDAR.map(c => c.day))].sort()

  const filtered = CONTENT_CALENDAR.filter(c =>
    filter === 'all' || c.platform === filter
  )

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-1">Your 10-Day Launch Plan</h3>
        <p className="text-xs text-gray-400 mb-4">Based on your niche: Software Dev/Architect · Automation Tools · 1M reach goal</p>
        <div className="flex gap-2">
          {['all', 'instagram', 'youtube'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-xl text-xs font-medium transition-all
                ${filter === f ? 'bg-accent-500 text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-600'}`}>
              {f === 'all' ? 'All' : f === 'instagram' ? '📱 Instagram' : '🎬 YouTube'}
            </button>
          ))}
        </div>
      </div>

      {days.map(day => {
        const items = filtered.filter(c => c.day === day)
        if (items.length === 0) return null
        const isOpen = expandedDay === day
        return (
          <div key={day} className="card">
            <button className="w-full flex items-center justify-between" onClick={() => setExpandedDay(isOpen ? null : day)}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-500/20 flex items-center justify-center text-brand-400 font-bold text-sm">
                  D{day}
                </div>
                <div className="text-left">
                  <p className="font-semibold text-gray-900 text-sm">Day {day}</p>
                  <p className="text-xs text-gray-400">{items.map(i => i.platform).join(' + ')}</p>
                </div>
              </div>
              {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>

            {isOpen && (
              <div className="mt-4 space-y-4 border-t border-gray-200 pt-4">
                {items.map((item, i) => (
                  <div key={i} className="glass-light rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <PlatformBadge platform={item.platform} />
                        <span className="ml-2 text-[10px] text-gray-400">{item.type} · {item.duration}</span>
                      </div>
                    </div>

                    <p className="font-bold text-gray-900 text-sm">{item.title}</p>

                    <div className="space-y-2 text-xs">
                      <div className="glass rounded-lg p-2.5">
                        <p className="text-yellow-400 font-semibold mb-1">🎣 Hook</p>
                        <p className="text-gray-600">{item.hook}</p>
                      </div>
                      <div className="glass rounded-lg p-2.5">
                        <p className="text-brand-400 font-semibold mb-1">📝 Script Guide</p>
                        <p className="text-gray-600">{item.script}</p>
                      </div>
                      {item.thumbnail && (
                        <div className="glass rounded-lg p-2.5">
                          <p className="text-green-400 font-semibold mb-1">🖼 Thumbnail Idea</p>
                          <p className="text-gray-600">{item.thumbnail}</p>
                        </div>
                      )}
                      <div className="glass rounded-lg p-2.5 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-pink-400 font-semibold mb-1">🏷 Hashtags</p>
                          <p className="text-gray-500 break-all">{item.hashtags}</p>
                        </div>
                        <button onClick={() => copy(item.hashtags, `${day}-${i}-hashtags`)}
                          className="shrink-0 p-1.5 rounded-lg bg-white/5 hover:bg-gray-100 transition-colors">
                          {copied === `${day}-${i}-hashtags` ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
                        </button>
                      </div>
                      <div className="glass rounded-lg p-2.5">
                        <p className="text-accent-400 font-semibold mb-1">📣 CTA</p>
                        <p className="text-gray-600">{item.cta}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── HASHTAG LIBRARY ──────────────────────────────────────────────────────────

function HashtagLibrary() {
  const [copied, copy] = useCopy()
  const [search, setSearch] = useState('')

  const filtered = Object.entries(HASHTAG_SETS).filter(([k, v]) =>
    !search || k.toLowerCase().includes(search.toLowerCase()) || v.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-1">Hashtag Library</h3>
        <p className="text-xs text-gray-400 mb-3">Copy-paste ready sets for your niche. Use 8–15 hashtags per post.</p>
        <input className="input-field text-sm" placeholder="Search hashtags..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {filtered.map(([category, tags]) => (
        <div key={category} className="card">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-900 text-sm">{category}</h4>
            <button onClick={() => copy(tags, category)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-500/10 text-brand-400 text-xs font-medium hover:bg-brand-500/20 transition-colors">
              {copied === category ? <><Check className="w-3.5 h-3.5" /> Copied!</> : <><Copy className="w-3.5 h-3.5" /> Copy All</>}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.split(' ').map(tag => (
              <button key={tag} onClick={() => copy(tag, tag)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${copied === tag ? 'bg-green-500/20 text-green-400' : 'bg-gray-200 text-gray-500 hover:bg-brand-500/20 hover:text-brand-300'}`}>
                {tag}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">{tags.split(' ').length} hashtags</p>
        </div>
      ))}
    </div>
  )
}

// ─── FACE STUDIO ─────────────────────────────────────────────────────────────

function FaceStudio() {
  const videoRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const [streaming, setStreaming] = useState(false)
  const [recording, setRecording] = useState(false)
  const [recordedBlob, setRecordedBlob] = useState(null)
  const [recordedUrl, setRecordedUrl] = useState(null)
  const [chunks, setChunks] = useState([])
  const [countdown, setCountdown] = useState(null)
  const [uploadedPhoto, setUploadedPhoto] = useState(null)
  const fileInputRef = useRef(null)
  const [voiceId, setVoiceId] = useState('')
  const [scriptText, setScriptText] = useState('')
  const [aspectRatio, setAspectRatio] = useState('16:9')

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      videoRef.current.srcObject = stream
      videoRef.current.play()
      setStreaming(true)
    } catch (e) {
      alert('Camera access denied. Please allow camera access in browser settings.')
    }
  }

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      videoRef.current.srcObject = null
    }
    setStreaming(false)
    setRecording(false)
  }

  const startRecording = () => {
    const stream = videoRef.current.srcObject
    if (!stream) return
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' })
    const localChunks = []
    recorder.ondataavailable = e => { if (e.data.size > 0) localChunks.push(e.data) }
    recorder.onstop = () => {
      const blob = new Blob(localChunks, { type: 'video/webm' })
      setRecordedBlob(blob)
      setRecordedUrl(URL.createObjectURL(blob))
    }
    mediaRecorderRef.current = recorder
    recorder.start()
    setRecording(true)
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setRecording(false)
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadedPhoto({ file, url: URL.createObjectURL(file) })
  }

  const sendToHeyGen = async () => {
    if (!voiceId.trim() || !scriptText.trim()) {
      alert('Please enter your Voice ID and the script text')
      return
    }
    if (!uploadedPhoto && !recordedBlob) {
      alert('Please capture or upload a photo/video first')
      return
    }
    const fd = new FormData()
    if (uploadedPhoto) fd.append('photo', uploadedPhoto.file)
    else fd.append('photo', recordedBlob, 'face.webm')
    fd.append('script_text', scriptText)
    fd.append('voice_id', voiceId)
    fd.append('aspect_ratio', aspectRatio)

    try {
      const res = await fetch('/api/video/photo-avatar', { method: 'POST', body: fd })
      const data = await res.json()
      if (data.video_id) alert(`✅ Talking face video queued!\nVideo ID: ${data.video_id}\nPoll: /api/video/status/${data.video_id}`)
      else alert('Error: ' + JSON.stringify(data))
    } catch (e) {
      alert('Error: ' + e.message)
    }
  }

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-pink-500/10 rounded-xl"><Camera className="w-5 h-5 text-pink-400" /></div>
          <div>
            <h2 className="font-bold text-gray-900">Face Studio</h2>
            <p className="text-xs text-gray-400">Capture your face → HeyGen adds it to AI videos for real YouTube feel</p>
          </div>
        </div>

        {/* Method tabs */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="glass-light rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <Camera className="w-4 h-4 text-brand-400" />
              <span className="text-sm font-semibold text-gray-900">Webcam Capture</span>
            </div>
            <p className="text-xs text-gray-400 mb-3">Record yourself speaking — keep your natural expression and tone</p>
            <div className="space-y-2">
              {!streaming ? (
                <button onClick={startCamera} className="btn-primary w-full text-sm">
                  Start Camera
                </button>
              ) : (
                <div className="space-y-2">
                  <video ref={videoRef} className="w-full rounded-xl bg-black aspect-video" muted />
                  <div className="flex gap-2">
                    {!recording ? (
                      <button onClick={startRecording} className="flex-1 py-2 rounded-xl bg-red-500 text-gray-900 text-xs font-semibold flex items-center justify-center gap-1">
                        <div className="w-2 h-2 bg-white rounded-full" />Record
                      </button>
                    ) : (
                      <button onClick={stopRecording} className="flex-1 py-2 rounded-xl bg-gray-500 text-gray-900 text-xs font-semibold flex items-center justify-center gap-1">
                        ⏹ Stop
                      </button>
                    )}
                    <button onClick={stopCamera} className="py-2 px-3 rounded-xl bg-gray-200 text-gray-500 text-xs">Close</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="glass-light rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2">
              <Upload className="w-4 h-4 text-accent-400" />
              <span className="text-sm font-semibold text-gray-900">Upload Photo/Video</span>
            </div>
            <p className="text-xs text-gray-400 mb-3">Upload a clear photo of your face — HeyGen animates it speaking</p>
            <input type="file" ref={fileInputRef} accept="image/*,video/*" className="hidden" onChange={handlePhotoUpload} />
            <button onClick={() => fileInputRef.current?.click()} className="btn-secondary w-full text-sm flex items-center justify-center gap-2">
              <Upload className="w-4 h-4" /> Choose File
            </button>
            {uploadedPhoto && (
              <img src={uploadedPhoto.url} className="mt-2 w-full rounded-xl aspect-video object-cover" alt="uploaded" />
            )}
          </div>
        </div>

        {/* Recorded preview */}
        {recordedUrl && (
          <div className="glass-light rounded-xl p-3 mb-4">
            <p className="text-xs font-semibold text-green-400 mb-2">✓ Face video captured</p>
            <video src={recordedUrl} controls className="w-full rounded-lg aspect-video bg-black" />
          </div>
        )}

        {/* Script + Voice */}
        <div className="space-y-3">
          <div>
            <label className="label">Your Cloned Voice ID</label>
            <input className="input-field text-sm font-mono" placeholder="heygen_voice_id" value={voiceId} onChange={e => setVoiceId(e.target.value)} />
          </div>
          <div>
            <label className="label">Script Text (spoken in your cloned voice)</label>
            <textarea className="input-field text-sm h-20 resize-none" placeholder="Type what your face will say..." value={scriptText} onChange={e => setScriptText(e.target.value)} />
          </div>
          <div className="flex gap-2">
            {['16:9', '9:16', '1:1'].map(ar => (
              <button key={ar} onClick={() => setAspectRatio(ar)}
                className={`flex-1 py-2 text-xs rounded-xl font-medium border transition-all ${aspectRatio === ar ? 'bg-brand-500/20 border-brand-500/60 text-brand-300' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                {ar}
              </button>
            ))}
          </div>
          <button onClick={sendToHeyGen} className="btn-accent w-full flex items-center justify-center gap-2">
            <Mic2 className="w-4 h-4" /> Generate Talking Face Video via HeyGen
          </button>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Lightbulb className="w-4 h-4 text-yellow-400" />Face Video Tips for Max Engagement</h3>
        <ul className="space-y-2 text-sm text-gray-500">
          {[
            'Keep a confident, natural expression — don\'t over-smile or look stiff',
            'Record in good natural light — face must be clearly lit, no shadows',
            'Look directly into the camera lens for 90% of the video',
            'Speak at your natural pace — the AI will match your tone perfectly',
            'Wear the same clothes / background across videos for brand consistency',
            'First 2–3 seconds: show your face without speaking — creates anticipation',
          ].map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-brand-400 mt-0.5 shrink-0">•</span>{tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// ─── EARNINGS TRACKER ─────────────────────────────────────────────────────────

function EarningsTracker() {
  const [earnings, setEarnings] = useLocalStorage('echoreel_earnings', [])
  const [form, setForm] = useState({ source: '', amount: '', currency: 'INR', date: new Date().toISOString().split('T')[0], note: '' })

  const SOURCES = ['YouTube AdSense', 'Instagram Brand Deal', 'Course Sale', 'Consulting Call', 'Template Sale', 'SaaS Subscription', 'Affiliate', 'Other']

  const addEarning = () => {
    if (!form.amount || !form.source) return
    setEarnings([{ ...form, id: Date.now(), amount: parseFloat(form.amount) }, ...earnings])
    setForm({ source: '', amount: '', currency: 'INR', date: new Date().toISOString().split('T')[0], note: '' })
  }

  const total = earnings.reduce((s, e) => s + e.amount, 0)
  const bySource = SOURCES.reduce((acc, src) => {
    acc[src] = earnings.filter(e => e.source === src).reduce((s, e) => s + e.amount, 0)
    return acc
  }, {})
  const chartData = Object.entries(bySource).filter(([, v]) => v > 0).map(([name, value]) => ({ name: name.split(' ')[0], value }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={DollarSign} label="Total Earned" value={`₹${total.toLocaleString()}`} color="text-green-400" />
        <StatCard icon={TrendingUp} label="Transactions" value={earnings.length} color="text-brand-400" />
      </div>

      {/* Roadmap */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Rocket className="w-4 h-4 text-accent-400" />30-Day Monetization Roadmap</h3>
        <div className="space-y-2">
          {MONETIZATION_ROADMAP.map((row, i) => (
            <div key={i} className="flex gap-3 items-start">
              <div className="w-16 shrink-0">
                <span className="badge bg-brand-500/20 text-brand-300 text-[10px]">{row.week}</span>
              </div>
              <div className="flex-1 glass-light rounded-xl p-3">
                <p className="text-xs font-medium text-gray-900">{row.action}</p>
                <div className="flex gap-2 mt-1">
                  <span className="text-[10px] text-green-400">{row.revenue}</span>
                  <span className="text-[10px] text-gray-400">·</span>
                  <span className="text-[10px] text-accent-400">{row.milestone}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Earning */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Log Earnings</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Source</label>
            <select className="input-field text-sm" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))}>
              <option value="">Select source…</option>
              {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Amount (₹)</label>
            <input type="number" className="input-field text-sm" placeholder="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input-field text-sm" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
          <div className="col-span-2">
            <input className="input-field text-sm" placeholder="Note (optional)" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
          </div>
          <div className="col-span-2">
            <button onClick={addEarning} className="btn-primary w-full">Log Earning</button>
          </div>
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Revenue by Source</h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#fff', border: '1px solid rgba(76,120,255,0.3)', borderRadius: 8 }} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Log */}
      {earnings.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">Transaction Log</h3>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {earnings.map(e => (
              <div key={e.id} className="flex items-center justify-between glass-light rounded-xl p-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{e.source}</p>
                  <p className="text-xs text-gray-400">{e.date} {e.note && `· ${e.note}`}</p>
                </div>
                <span className="font-bold text-green-400">₹{e.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── GROW MORE ────────────────────────────────────────────────────────────────

function GrowMore() {
  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Rocket className="w-5 h-5 text-accent-400" />
          <div>
            <h2 className="font-bold text-gray-900">Growth Strategy</h2>
            <p className="text-xs text-gray-400">Personalized for: Software Dev/Architect · 1M reach in 30 days</p>
          </div>
        </div>
        <div className="space-y-2">
          {GROWTH_TIPS.map((tip, i) => (
            <div key={i} className="glass-light rounded-xl p-3 flex items-start gap-3">
              <span className="text-lg">{tip.icon}</span>
              <div className="flex-1">
                <p className="text-sm text-gray-700">{tip.tip}</p>
              </div>
              <span className={`badge text-[10px] shrink-0 ${
                tip.priority === 'Critical' ? 'bg-red-500/15 text-red-400' :
                tip.priority === 'High' ? 'bg-yellow-500/15 text-yellow-400' :
                'bg-green-500/15 text-green-400'
              }`}>{tip.priority}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Target className="w-4 h-4 text-brand-400" />1 Million in 30 Days — The Math</h3>
        <div className="space-y-2 text-sm text-gray-500">
          {[
            ['Posts needed', '2 Reels/day × 30 days = 60 Reels + 30 YouTube videos'],
            ['Viral threshold', '1 in 10 posts needs to hit 100K+ views (Instagram algorithm)'],
            ['Hook formula', '"[Shock stat] + [Relatable problem] + [I have the solution]"'],
            ['Best posting time', '7–9am IST for morning scroll, 8–10pm IST for evening'],
            ['Collab strategy', '2 collabs/week with 10K–100K creators in finance + tech space'],
            ['Comment strategy', 'Comment on 20 posts in your niche BEFORE you post — warms algorithm'],
            ['Story posting', 'Post 3–5 stories/day — keeps you top of followers\' feeds'],
            ['Reel length', '7–15 seconds for max completion rate. Long reels kill reach.'],
          ].map(([label, value], i) => (
            <div key={i} className="glass-light rounded-xl p-3">
              <p className="text-xs text-brand-400 font-semibold mb-0.5">{label}</p>
              <p>{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-yellow-400" />YouTube Monetization Checklist</h3>
        <div className="space-y-2">
          {[
            { item: '1,000 subscribers', desc: 'Required for YouTube Partner Program' },
            { item: '4,000 watch hours', desc: 'Required within last 12 months' },
            { item: 'No strikes or violations', desc: 'Check Studio → Content' },
            { item: 'AdSense account linked', desc: 'Set up at adsense.google.com' },
            { item: 'Channel art + banner', desc: 'Professional branding = more subs' },
            { item: 'Channel trailer video', desc: 'Pinned intro video = +40% subscriber conversion' },
            { item: 'Chapters in all videos', desc: 'Boosts searchability and watch time' },
          ].map((c, i) => (
            <div key={i} className="flex items-start gap-3 glass-light rounded-xl p-3">
              <div className="w-5 h-5 rounded border-2 border-gray-200 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-900">{c.item}</p>
                <p className="text-xs text-gray-400">{c.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── OVERVIEW ─────────────────────────────────────────────────────────────────

function Overview({ videos, earnings }) {
  const totalViews = videos.reduce((s, v) => s + v.views, 0)
  const totalEarned = earnings.reduce((s, e) => s + e.amount, 0)
  const growthScore = Math.min(100, Math.round((videos.length * 5) + (totalViews / 1000) + (totalEarned / 1000)))

  const [liveStats, setLiveStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(null)

  const fetchLiveStats = useCallback(async () => {
    setStatsLoading(true)
    setStatsError(null)
    try {
      const res = await fetch('http://localhost:8000/api/analytics/combined')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setLiveStats(data)
      setLastRefresh(new Date().toLocaleTimeString())
    } catch (err) {
      setStatsError('Could not reach backend. Make sure the server is running.')
    } finally {
      setStatsLoading(false)
    }
  }, [])

  useEffect(() => { fetchLiveStats() }, [fetchLiveStats])

  const yt = liveStats?.youtube
  const ig = liveStats?.instagram
  const ytOk = yt && !yt.error
  const igOk = ig && !ig.error

  // Build growth chart from recent YouTube videos (views over time)
  const ytChartData = ytOk && yt.recent_videos
    ? [...yt.recent_videos].reverse().map((v, i) => ({
        day: `V${i + 1}`,
        youtube: v.views,
        likes: v.likes,
        title: v.title?.slice(0, 30),
      }))
    : []

  return (
    <div className="space-y-5">
      {/* Growth score */}
      <div className="card text-center py-6">
        <div className="relative inline-flex">
          <div className="w-28 h-28 rounded-full border-4 border-brand-500/30 flex items-center justify-center">
            <div>
              <p className="text-4xl font-black gradient-text">{growthScore}</p>
              <p className="text-xs text-gray-400">Growth Score</p>
            </div>
          </div>
        </div>
        <p className="text-gray-500 text-sm mt-3">
          {growthScore < 20 ? 'Just getting started — post your first video!' :
           growthScore < 50 ? 'Building momentum — consistency is key' :
           growthScore < 80 ? 'Strong growth — time to scale content' :
           'Crushing it! 🚀 Monetization imminent'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Video} label="Videos Live" value={videos.length} color="text-accent-400" />
        <StatCard icon={Eye} label="Total Views" value={totalViews.toLocaleString()} color="text-brand-400" />
        <StatCard icon={DollarSign} label="Earned" value={`₹${totalEarned.toLocaleString()}`} color="text-green-400" />
        <StatCard icon={Target} label="Goal" value="10L reach" sub="30 days" color="text-yellow-400" />
      </div>

      {/* ── LIVE CHANNEL STATS ── */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Live Channel Analytics</h3>
          <div className="flex items-center gap-2">
            {lastRefresh && <span className="text-[10px] text-gray-400">Updated {lastRefresh}</span>}
            <button onClick={fetchLiveStats} disabled={statsLoading}
              className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
              title="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 text-gray-500 ${statsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {statsLoading ? (
          <div className="flex items-center justify-center py-8 text-gray-400 gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="text-sm">Fetching live stats…</span>
          </div>
        ) : statsError ? (
          <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3">{statsError}</div>
        ) : (
          <div className="space-y-4">
            {/* YouTube */}
            <div className="glass-light rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Youtube className="w-4 h-4 text-red-500" />
                <span className="font-semibold text-gray-900 text-sm">YouTube · @anulogiclab</span>
                {!ytOk && <span className="text-xs text-amber-500 ml-auto">{yt?.error}</span>}
              </div>
              {ytOk ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center">
                      <p className="text-lg font-black text-red-500">{yt.channel?.subscribers?.toLocaleString() ?? '—'}</p>
                      <p className="text-[10px] text-gray-400">Subscribers</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-black text-brand-500">{yt.channel?.total_views?.toLocaleString() ?? '—'}</p>
                      <p className="text-[10px] text-gray-400">Total Views</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-black text-gray-700">{yt.channel?.video_count?.toLocaleString() ?? '—'}</p>
                      <p className="text-[10px] text-gray-400">Videos</p>
                    </div>
                  </div>
                  {yt.recent_videos?.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Recent Videos</p>
                      {yt.recent_videos.slice(0, 3).map(v => (
                        <a key={v.video_id} href={v.url} target="_blank" rel="noreferrer"
                          className="flex items-center justify-between gap-2 py-1.5 hover:bg-white/60 rounded-lg px-1 transition-colors">
                          <span className="text-xs text-gray-700 truncate flex-1">{v.title}</span>
                          <span className="text-[10px] text-brand-400 shrink-0">{v.views?.toLocaleString()} views</span>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-gray-500">
                  Add your <code className="bg-gray-100 px-1 rounded">YOUTUBE_API_KEY</code> in <code className="bg-gray-100 px-1 rounded">backend/.env</code> to see live stats.
                </p>
              )}
            </div>

            {/* Instagram */}
            <div className="glass-light rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Instagram className="w-4 h-4 text-pink-500" />
                <span className="font-semibold text-gray-900 text-sm">Instagram · @anutechaitools</span>
                {!igOk && <span className="text-xs text-amber-500 ml-auto">{ig?.error}</span>}
              </div>
              {igOk ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center">
                      <p className="text-lg font-black text-pink-500">{ig.followers?.toLocaleString() ?? '—'}</p>
                      <p className="text-[10px] text-gray-400">Followers</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-black text-brand-500">{ig.following?.toLocaleString() ?? '—'}</p>
                      <p className="text-[10px] text-gray-400">Following</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-black text-gray-700">{ig.media_count?.toLocaleString() ?? '—'}</p>
                      <p className="text-[10px] text-gray-400">Posts</p>
                    </div>
                  </div>
                  {ig.recent_posts?.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Recent Posts</p>
                      {ig.recent_posts.slice(0, 3).map(p => (
                        <a key={p.id} href={p.url} target="_blank" rel="noreferrer"
                          className="flex items-center justify-between gap-2 py-1.5 hover:bg-white/60 rounded-lg px-1 transition-colors">
                          <span className="text-xs text-gray-700 truncate flex-1">{p.caption || '(no caption)'}</span>
                          <span className="text-[10px] text-pink-400 shrink-0">{p.likes} ♥</span>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-gray-500">
                  Set <code className="bg-gray-100 px-1 rounded">INSTAGRAM_ACCESS_TOKEN</code> + <code className="bg-gray-100 px-1 rounded">INSTAGRAM_USER_ID</code> in <code className="bg-gray-100 px-1 rounded">backend/.env</code> for live stats.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* YouTube recent video views chart */}
      {ytOk && ytChartData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-3">YouTube — Recent Video Performance</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ytChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="day" tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid rgba(76,120,255,0.3)', borderRadius: 8, fontSize: 11 }}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.title || ''}
                />
                <Bar dataKey="youtube" fill="#ef4444" name="Views" radius={[4, 4, 0, 0]} />
                <Bar dataKey="likes" fill="#f97316" name="Likes" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Niche summary */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-3">Your Content Strategy</h3>
        <div className="space-y-2 text-sm">
          {[
            { label: 'Instagram Niche', value: 'Automation Tools · SaaS · AI Trading · CRM', icon: Instagram, color: 'text-pink-400' },
            { label: 'YouTube Niche', value: 'Java · JS · Node · React · MySQL · Zapier · Notion', icon: Youtube, color: 'text-red-400' },
            { label: '30-Day Goal', value: '1 Million reach + First ₹1L revenue', icon: Target, color: 'text-yellow-400' },
            { label: 'Posting Schedule', value: '2 Reels/day + 3 YouTube/week', icon: Calendar, color: 'text-brand-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="glass-light rounded-xl p-3 flex items-center gap-3">
              <Icon className={`w-4 h-4 ${color} shrink-0`} />
              <div>
                <p className="text-xs text-gray-400">{label}</p>
                <p className="text-gray-900 font-medium">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────

export default function GrowthDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [videos] = useLocalStorage('echoreel_videos', [])
  const [earnings] = useLocalStorage('echoreel_earnings', [])

  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Header */}
      <div className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-brand-500 to-accent-600">
              <TrendingUp className="w-5 h-5 text-gray-900" />
            </div>
            <div>
              <h1 className="font-bold gradient-text leading-none">Growth Dashboard</h1>
              <p className="text-[10px] text-gray-400">Track · Grow · Monetize</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 hidden sm:block">Goal:</span>
            <span className="badge bg-accent-500/20 text-accent-300 text-xs">1M reach · 30 days</span>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex overflow-x-auto border-t border-gray-100 max-w-5xl mx-auto">
          {TABS.map(tab => {
            const Icon = tab.icon
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-max flex items-center gap-1.5 justify-center py-2.5 px-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
                  ${activeTab === tab.id ? 'border-brand-400 text-brand-400' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
                <Icon className="w-3.5 h-3.5" />{tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === 'overview' && <Overview videos={videos} earnings={earnings} />}
        {activeTab === 'tracker' && <VideoTracker />}
        {activeTab === 'calendar' && <ContentCalendar />}
        {activeTab === 'hashtags' && <HashtagLibrary />}
        {activeTab === 'face' && <FaceStudio />}
        {activeTab === 'earnings' && <EarningsTracker />}
        {activeTab === 'grow' && <GrowMore />}
      </div>
    </div>
  )
}

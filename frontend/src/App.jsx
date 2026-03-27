import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { Activity, Video, Layers, Images, Terminal, Mic2, Sparkles, Wifi, WifiOff, Settings, X, BarChart2 } from 'lucide-react'
import VoiceAnalysisPanel from './components/VoiceAnalysisPanel'
import VideoGeneratorPanel from './components/VideoGeneratorPanel'
import MergePanel from './components/MergePanel'
import SlideshowPanel from './components/SlideshowPanel'
import CommandBar from './components/CommandBar'
import VoiceWave from './components/VoiceWave'
import GrowthDashboard from './pages/GrowthDashboard'
import { checkHealth } from './utils/api'

const TABS = [
  { id: 'analyze',   label: 'Voice Analyze',  icon: Activity,  color: 'text-brand-500' },
  { id: 'generate',  label: 'Generate Video', icon: Sparkles,  color: 'text-accent-500' },
  { id: 'voiceover', label: 'Voiceover',      icon: Layers,    color: 'text-green-600' },
  { id: 'slideshow', label: 'Slideshow',      icon: Images,    color: 'text-yellow-600' },
  { id: 'command',   label: 'Commands',       icon: Terminal,  color: 'text-cyan-600' },
  { id: 'dashboard', label: 'Dashboard',      icon: BarChart2, color: 'text-purple-600' },
]

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-600 flex items-center justify-center shadow-lg shadow-brand-500/20">
          <Mic2 className="w-5 h-5 text-white" />
        </div>
        <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
      </div>
      <div>
        <h1 className="text-xl font-bold gradient-text leading-none">EchoReel</h1>
        <p className="text-[10px] text-gray-400 mt-0.5">AI Voice · Cloned Voice · Video Studio</p>
      </div>
    </div>
  )
}

export default function App() {
  const [activeTab, setActiveTab] = useState('analyze')
  const [voiceAnalysis, setVoiceAnalysis] = useState(null)
  const [healthy, setHealthy] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  // Global IDs — pre-filled with your HeyGen avatar
  const [avatarId, setAvatarId] = useState('87c9b91436aa4886acd9516f9c05c5d2')
  const [voiceId,  setVoiceId]  = useState('bffaf9ce012d46eab035cfedc0a3a28c')
  const [globalJobs, setGlobalJobs] = useState([])
  const addGlobalJob = (job) => setGlobalJobs((prev) => [job, ...prev.filter(j => j.id !== job.id)])

  useEffect(() => {
    const check = async () => {
      try { const h = await checkHealth(); setHealthy(h.status === 'healthy') }
      catch { setHealthy(false) }
    }
    check()
    const t = setInterval(check, 30_000)
    return () => clearInterval(t)
  }, [])

  const isDashboard = activeTab === 'dashboard'

  return (
    <div className="min-h-screen bg-hero-gradient">
      <Toaster position="top-right" toastOptions={{
        style: { background: '#fff', color: '#111827', border: '1px solid #e5e7eb', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' },
        success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
        error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
      }} />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/80 backdrop-blur-xl shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Logo />

          <nav className="hidden md:flex items-center gap-1 bg-surface-700 rounded-2xl p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200
                    ${activeTab === tab.id
                      ? `bg-white ${tab.color} shadow-sm`
                      : 'text-gray-500 hover:text-gray-700 hover:bg-white/60'}`}>
                  <Icon className="w-4 h-4" />{tab.label}
                </button>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
              ${healthy === null ? 'bg-gray-100 text-gray-400'
                : healthy ? 'bg-green-50 text-green-600 border border-green-200'
                : 'bg-red-50 text-red-600 border border-red-200'}`}>
              {healthy ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {healthy === null ? 'Checking…' : healthy ? 'Online' : 'Offline'}
            </div>
            <button onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="flex md:hidden border-t border-gray-100 overflow-x-auto bg-white">
          {TABS.map((tab) => {
            const Icon = tab.icon
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-max flex flex-col items-center gap-1 py-2 px-3 text-[10px] font-medium
                  border-b-2 transition-colors
                  ${activeTab === tab.id ? `${tab.color} border-current` : 'text-gray-400 border-transparent'}`}>
                <Icon className="w-4 h-4" />{tab.label}
              </button>
            )
          })}
        </div>
      </header>

      {/* Settings panel */}
      {showSettings && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900">Global Settings</h3>
                <p className="text-xs text-gray-500 mt-0.5">Set once — used across all panels. Get IDs from app.heygen.com</p>
              </div>
              <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Your Cloned Voice ID</label>
                <input className="input-field font-mono text-sm" placeholder="heygen_voice_id"
                  value={voiceId} onChange={(e) => setVoiceId(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">From HeyGen → Voice → My Voices</p>
              </div>
              <div>
                <label className="label">Default Avatar ID</label>
                <input className="input-field font-mono text-sm" placeholder="heygen_avatar_id"
                  value={avatarId} onChange={(e) => setAvatarId(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">From HeyGen → Avatars</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero — analyze tab first load */}
      {!voiceAnalysis && activeTab === 'analyze' && (
        <div className="max-w-7xl mx-auto px-4 pt-10 pb-2 text-center">
          <div className="flex justify-center mb-4">
            <VoiceWave active bars={12} color="from-brand-400 to-accent-400" />
          </div>
          <h2 className="text-4xl font-bold gradient-text mb-3">Your Voice. Your Story. AI-Powered.</h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm">
            Type your script → HeyGen renders it in your cloned voice → merged with your video.
            No audio upload needed — ever.
          </p>
        </div>
      )}

      {/* Dashboard full-width */}
      {isDashboard && <GrowthDashboard />}

      {/* Main panels */}
      {!isDashboard && (
        <main className="max-w-7xl mx-auto px-4 py-8">
          <div className={`grid gap-6 ${activeTab === 'analyze' || activeTab === 'generate' ? 'lg:grid-cols-2' : ''}`}>

            {activeTab === 'analyze' && (
              <>
                <VoiceAnalysisPanel onAnalysis={setVoiceAnalysis} />
                <div className="space-y-6">
                  {voiceAnalysis ? (
                    <div className="card space-y-4">
                      <h3 className="section-title">Voice Profile Detected</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Energy',      value: voiceAnalysis.energy.level,                        color: 'text-yellow-600' },
                          { label: 'Tone Style',  value: voiceAnalysis.tone.style,                          color: 'text-brand-500' },
                          { label: 'Rhythm',      value: voiceAnalysis.rhythm.label?.replace(/_/g, ' '),    color: 'text-green-600' },
                          { label: 'Avatar Tone', value: voiceAnalysis.recommended_avatar_tone,             color: 'text-accent-500' },
                        ].map((m) => (
                          <div key={m.label} className="glass-light rounded-xl p-3">
                            <p className="text-xs text-gray-500">{m.label}</p>
                            <p className={`font-semibold capitalize ${m.color}`}>{m.value}</p>
                          </div>
                        ))}
                      </div>
                      <div className="glass-light rounded-xl p-3">
                        <p className="text-xs text-gray-500 mb-1">Recommended Caption Style</p>
                        <p className="font-semibold text-brand-600 capitalize">
                          {voiceAnalysis.recommended_caption_style?.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <button className="btn-accent w-full flex items-center justify-center gap-2" onClick={() => setActiveTab('generate')}>
                        <Sparkles className="w-4 h-4" /> Generate Video Now
                      </button>
                    </div>
                  ) : (
                    <div className="card flex flex-col items-center justify-center gap-4 py-16 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center">
                        <Video className="w-8 h-8 text-brand-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-600">Analyze your voice first</p>
                        <p className="text-sm text-gray-400 mt-1">Upload audio or video to detect tone, energy and rhythm</p>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'generate' && (
              <>
                <VideoGeneratorPanel voiceAnalysis={voiceAnalysis} defaultVoiceId={voiceId} defaultAvatarId={avatarId} externalJobs={globalJobs} onAddJob={addGlobalJob} />
                <div className="space-y-4">
                  <CommandBar avatarId={avatarId} voiceId={voiceId} onTabSwitch={setActiveTab} onAddJob={addGlobalJob} />
                  <div className="card">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">How it works</h3>
                    <ul className="space-y-2 text-xs text-gray-500">
                      <li className="flex items-start gap-2"><span className="text-brand-500 mt-0.5">1.</span>
                        Clone your voice once via <strong className="text-gray-700">Voice Analyze → Clone</strong></li>
                      <li className="flex items-start gap-2"><span className="text-accent-500 mt-0.5">2.</span>
                        Set your Voice ID in <strong className="text-gray-700">Settings (⚙)</strong> — used everywhere</li>
                      <li className="flex items-start gap-2"><span className="text-green-600 mt-0.5">3.</span>
                        Type your script — HeyGen renders it in your cloned voice automatically</li>
                      <li className="flex items-start gap-2"><span className="text-yellow-600 mt-0.5">4.</span>
                        Select YouTube 16:9, Instagram 9:16, or both — generated simultaneously</li>
                    </ul>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'voiceover' && (
              <div className="lg:max-w-2xl w-full mx-auto">
                <MergePanel defaultVoiceId={voiceId} />
              </div>
            )}

            {activeTab === 'slideshow' && (
              <div className="lg:max-w-2xl w-full mx-auto">
                <SlideshowPanel defaultVoiceId={voiceId} defaultAvatarId={avatarId} />
              </div>
            )}

            {activeTab === 'command' && (
              <div className="lg:max-w-3xl w-full mx-auto space-y-4">
                <CommandBar avatarId={avatarId} voiceId={voiceId} onTabSwitch={setActiveTab} onAddJob={addGlobalJob} />
                <div className="card">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-cyan-600" /> Commands
                  </h3>
                  <div className="space-y-2">
                    {[
                      { cmd: '/generate-video "prompt"', desc: 'Auto-script + generate for YouTube + Instagram in your cloned voice', color: 'text-cyan-700' },
                      { cmd: '/analyze-voice',           desc: 'Switch to Voice Analyzer',   color: 'text-brand-600' },
                      { cmd: '/help',                    desc: 'List all commands',           color: 'text-green-700' },
                    ].map((c) => (
                      <div key={c.cmd} className="glass-light rounded-xl p-3">
                        <p className={`font-mono text-sm font-semibold ${c.color}`}>{c.cmd}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{c.desc}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400 mt-4">
                    Set Voice ID + Avatar ID via <strong className="text-gray-600">Settings (⚙)</strong> before running commands.
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      <footer className="border-t border-gray-100 mt-12 py-6 text-center text-xs text-gray-400">
        EchoReel · Text → Cloned Voice → Video · YouTube & Instagram · Powered by HeyGen
      </footer>
    </div>
  )
}

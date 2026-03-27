import { useState } from 'react'
import { Mic, Zap, Music, Activity, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts'
import VoiceWave from './VoiceWave'
import UploadZone from './UploadZone'
import { analyzeVoice } from '../utils/api'
import toast from 'react-hot-toast'

const ENERGY_COLOR = {
  low: 'text-blue-400 bg-blue-400/10',
  medium: 'text-yellow-400 bg-yellow-400/10',
  high: 'text-orange-400 bg-orange-400/10',
  very_high: 'text-red-400 bg-red-400/10',
}
const TONE_COLOR = {
  monotone: 'text-gray-400 bg-gray-400/10',
  calm: 'text-sky-400 bg-sky-400/10',
  expressive: 'text-brand-400 bg-brand-400/10',
  dynamic: 'text-accent-400 bg-accent-400/10',
  unknown: 'text-gray-400 bg-gray-100',
}

function StatPill({ label, value, colorClass }) {
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${colorClass}`}>
      <span className="capitalize">{value?.replace(/_/g, ' ')}</span>
      <span className="text-gray-400 font-normal text-xs">{label}</span>
    </div>
  )
}

function MetricBar({ label, value, max, unit = '', color = 'bg-brand-500' }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-500">
        <span>{label}</span>
        <span className="font-mono">{typeof value === 'number' ? value.toFixed(2) : value}{unit}</span>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export default function VoiceAnalysisPanel({ onAnalysis }) {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [analysis, setAnalysis] = useState(null)
  const [expanded, setExpanded] = useState(false)

  const handleAnalyze = async () => {
    if (!file) return toast.error('Please upload an audio or video file first')
    setLoading(true)
    setProgress(0)

    try {
      const res = await analyzeVoice(file, setProgress)
      setAnalysis(res.analysis)
      onAnalysis?.(res.analysis)
      toast.success('Voice analysis complete!')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  const radarData = analysis ? [
    { subject: 'Energy', A: analysis.energy.mean_rms * 1000, fullMark: 100 },
    { subject: 'Pitch', A: Math.min(100, (analysis.tone.pitch_hz.mean / 500) * 100), fullMark: 100 },
    { subject: 'Rhythm', A: Math.min(100, (analysis.rhythm.speech_rate_syl_per_sec / 8) * 100), fullMark: 100 },
    { subject: 'Regularity', A: analysis.rhythm.beat_regularity * 100, fullMark: 100 },
    { subject: 'Clarity', A: Math.min(100, analysis.spectral.centroid_mean_hz / 40), fullMark: 100 },
  ] : []

  return (
    <div className="card space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-brand-500/10 rounded-xl">
          <Activity className="w-5 h-5 text-brand-400" />
        </div>
        <div>
          <h2 className="section-title mb-0">Voice Analyzer</h2>
          <p className="text-xs text-gray-400">Detect tone, energy, rhythm & pitch</p>
        </div>
        {analysis && (
          <div className="ml-auto">
            <VoiceWave active={!loading} bars={6} />
          </div>
        )}
      </div>

      {/* Upload */}
      <UploadZone type="audio" onFiles={setFile} files={file} />
      <p className="text-xs text-gray-400 text-center -mt-2">
        Also accepts video files — audio is extracted automatically
      </p>

      {/* Analyze Button */}
      <button
        onClick={handleAnalyze}
        disabled={!file || loading}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-gray-300 border-t-brand-500 rounded-full animate-spin" />
            Analyzing… {progress > 0 && `${progress}%`}
          </>
        ) : (
          <>
            <Mic className="w-4 h-4" />
            Analyze Voice
          </>
        )}
      </button>

      {/* Results */}
      {analysis && (
        <div className="space-y-4 border-t border-gray-200 pt-4">

          {/* Style Summary */}
          <div className="glass-light rounded-xl p-4 flex items-start gap-3">
            <Lightbulb className="w-5 h-5 text-yellow-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-white">{analysis.style_summary}</p>
              <p className="text-xs text-gray-400 mt-1">
                Caption style: <span className="text-brand-300">{analysis.recommended_caption_style?.replace(/_/g, ' ')}</span>
                {' · '}
                Avatar tone: <span className="text-accent-300">{analysis.recommended_avatar_tone}</span>
              </p>
            </div>
          </div>

          {/* Pills */}
          <div className="flex flex-wrap gap-2">
            <StatPill label="energy" value={analysis.energy.level} colorClass={ENERGY_COLOR[analysis.energy.level]} />
            <StatPill label="tone" value={analysis.tone.style} colorClass={TONE_COLOR[analysis.tone.style] || TONE_COLOR.unknown} />
            <StatPill label="voice" value={analysis.tone.label} colorClass="text-brand-300 bg-brand-500/10" />
            <StatPill label="rhythm" value={analysis.rhythm.label} colorClass="text-green-300 bg-green-500/10" />
          </div>

          {/* Radar Chart */}
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                <Radar
                  name="Voice Profile"
                  dataKey="A"
                  stroke="#4c78ff"
                  fill="#4c78ff"
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{ background: '#111224', border: '1px solid rgba(76,120,255,0.3)', borderRadius: 12 }}
                  labelStyle={{ color: 'white' }}
                  itemStyle={{ color: '#a78bfa' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Core Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-light rounded-xl p-3 space-y-1">
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                <Zap className="w-3.5 h-3.5 text-yellow-400" />
                Energy
              </div>
              <MetricBar label="RMS Energy" value={analysis.energy.mean_rms * 100} max={15} unit="%" color="bg-yellow-500" />
            </div>
            <div className="glass-light rounded-xl p-3 space-y-1">
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                <Music className="w-3.5 h-3.5 text-brand-400" />
                Pitch
              </div>
              <MetricBar label="Avg Pitch" value={analysis.tone.pitch_hz.mean} max={500} unit=" Hz" color="bg-brand-500" />
            </div>
          </div>

          {/* Expandable detail */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {expanded ? 'Hide' : 'Show'} detailed metrics
          </button>

          {expanded && (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Duration', value: `${analysis.duration_seconds}s` },
                  { label: 'Tempo', value: `${analysis.rhythm.tempo_bpm} BPM` },
                  { label: 'Speech Rate', value: `${analysis.rhythm.speech_rate_syl_per_sec} syl/s` },
                  { label: 'Pitch Range', value: `${analysis.tone.pitch_hz.min.toFixed(0)}–${analysis.tone.pitch_hz.max.toFixed(0)} Hz` },
                  { label: 'Spectral Center', value: `${analysis.spectral.centroid_mean_hz} Hz` },
                  { label: 'Beat Regularity', value: `${(analysis.rhythm.beat_regularity * 100).toFixed(1)}%` },
                ].map((m) => (
                  <div key={m.label} className="glass-light rounded-lg p-2">
                    <p className="text-gray-400">{m.label}</p>
                    <p className="font-mono text-gray-700 font-medium">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

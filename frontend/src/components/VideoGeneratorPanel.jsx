import { useState, useEffect } from 'react'
import { Video, Wand2, Play, Clock, CheckCircle, XCircle, Loader2, Mic2, Upload, Image, Download, RefreshCw, ExternalLink } from 'lucide-react'
import UploadZone from './UploadZone'
import {
  generateAvatarVideo,
  generateFromContext,
  voiceoverOnVideo,
  generatePhotoAvatar,
  getVideoStatus,
} from '../utils/api'
import toast from 'react-hot-toast'

const ASPECT_RATIOS = [
  { value: '16:9', label: 'YouTube 16:9', icon: '▬' },
  { value: '9:16', label: 'Instagram 9:16', icon: '▮' },
  { value: '1:1', label: 'Square 1:1', icon: '■' },
]
const MODES = [
  { id: 'avatar',   label: 'Avatar Script',      icon: Mic2,   desc: 'Type text → avatar speaks in your cloned voice' },
  { id: 'context',  label: 'AI from Topic',       icon: Wand2,  desc: 'Describe a topic → auto-script + video' },
  { id: 'onvideo',  label: 'Voiceover on Video',  icon: Upload, desc: 'Upload video + type text → voice laid on it' },
  { id: 'photo',    label: 'Talking Photo',        icon: Image,  desc: 'Upload photo + type text → talking head' },
]
const TONES = ['professional', 'casual', 'excited', 'calm']
const CAPTION_STYLES = ['dynamic_word', 'bold_animated', 'subtitle_style']
const PLATFORMS = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'both', label: 'Both' },
]

function StatusBadge({ status }) {
  const map = {
    pending:    { color: 'text-yellow-600 bg-yellow-50 border border-yellow-200', icon: Clock },
    processing: { color: 'text-blue-600 bg-blue-50 border border-blue-200',       icon: Loader2 },
    completed:  { color: 'text-green-600 bg-green-50 border border-green-200',    icon: CheckCircle },
    failed:     { color: 'text-red-600 bg-red-50 border border-red-200',           icon: XCircle },
  }
  const s = map[status] || map.pending
  const Icon = s.icon
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${s.color}`}>
      <Icon className={`w-3.5 h-3.5 ${status === 'processing' ? 'animate-spin' : ''}`} />
      {status}
    </span>
  )
}

export default function VideoGeneratorPanel({ voiceAnalysis, defaultVoiceId = '', defaultAvatarId = '', externalJobs = [], onAddJob }) {
  const [mode, setMode] = useState('avatar')
  const [form, setForm] = useState({
    script_text: '',
    context: '',
    voice_id: defaultVoiceId,
    avatar_id: defaultAvatarId,
    aspect_ratio: '16:9',
    caption_style: voiceAnalysis?.recommended_caption_style || 'dynamic_word',
    background_color: '#1a1a2e',
    platform: 'youtube',
    tone: voiceAnalysis?.recommended_avatar_tone || 'professional',
    speed: 1.0,
  })
  const [videoFile, setVideoFile] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [localJobs, setLocalJobs] = useState([])

  // Merge local + external (from CommandBar) jobs
  const allJobs = [
    ...externalJobs.filter(ej => !localJobs.find(lj => lj.id === ej.id)),
    ...localJobs,
  ].sort((a, b) => new Date(b.created) - new Date(a.created))

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const addJob = (id, extra = {}) => {
    const job = { id, status: 'processing', created: new Date(), ...extra }
    setLocalJobs((j) => [job, ...j])
    onAddJob?.(job)
  }

  // Auto-poll all processing jobs every 5 seconds
  useEffect(() => {
    const processing = allJobs.filter(j => j.status === 'processing' || j.status === 'pending')
    if (processing.length === 0) return

    const interval = setInterval(async () => {
      for (const job of processing) {
        try {
          const res = await getVideoStatus(job.id)
          const newStatus = res.status || 'processing'
          const videoUrl = res.video_url || null

          setLocalJobs(prev => prev.map(j =>
            j.id === job.id ? { ...j, status: newStatus, video_url: videoUrl } : j
          ))

          if (newStatus === 'completed' && !job.notified) {
            toast.success(`Video ready! ${job.script?.slice(0, 40)}…`)
            // mark notified to avoid repeat toasts
            setLocalJobs(prev => prev.map(j => j.id === job.id ? { ...j, notified: true } : j))
          }
          if (newStatus === 'failed') {
            toast.error(`Video failed: ${job.id.slice(0, 12)}…`)
          }
        } catch (_) {}
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [allJobs])

  const handleGenerate = async () => {
    if (!form.voice_id.trim()) return toast.error('Enter your cloned Voice ID')
    if (mode !== 'context' && !form.avatar_id.trim()) return toast.error('Enter Avatar ID')

    setLoading(true)
    try {
      if (mode === 'avatar') {
        if (!form.script_text.trim()) return toast.error('Enter the text to speak')
        const res = await generateAvatarVideo({
          script_text: form.script_text,
          avatar_id: form.avatar_id,
          voice_id: form.voice_id,
          aspect_ratio: form.aspect_ratio,
          caption_style: form.caption_style,
          background_color: form.background_color,
          speed: form.speed,
        })
        if (res.video_id) { addJob(res.video_id, { script: form.script_text }); toast.success('Avatar video queued!') }

      } else if (mode === 'context') {
        if (!form.context.trim()) return toast.error('Describe the topic')
        const res = await generateFromContext({
          context: form.context,
          avatar_id: form.avatar_id,
          voice_id: form.voice_id,
          aspect_ratio: form.aspect_ratio,
          platform: form.platform,
          tone: form.tone,
          caption_style: form.caption_style,
          speed: form.speed,
        })
        const results = res.results || {}
        Object.entries(results).forEach(([platform, r]) => {
          if (r.video_id) addJob(r.video_id, { platform, script: res.generated_script })
        })
        toast.success('Videos queued for ' + form.platform)

      } else if (mode === 'onvideo') {
        if (!videoFile) return toast.error('Upload a video file')
        if (!form.script_text.trim()) return toast.error('Enter voiceover text')
        const res = await voiceoverOnVideo(videoFile, form.script_text, form.voice_id, {
          aspectRatio: form.aspect_ratio,
          captionStyle: form.caption_style,
          speed: form.speed,
        })
        if (res.video_id) { addJob(res.video_id, { script: form.script_text, type: 'voiceover' }); toast.success('Voiceover video queued!') }

      } else if (mode === 'photo') {
        if (!photoFile) return toast.error('Upload a photo')
        if (!form.script_text.trim()) return toast.error('Enter the text to speak')
        const res = await generatePhotoAvatar(photoFile, form.script_text, form.voice_id, {
          aspectRatio: form.aspect_ratio,
          speed: form.speed,
        })
        if (res.video_id) { addJob(res.video_id, { script: form.script_text, type: 'photo_avatar' }); toast.success('Talking photo queued!') }
      }

    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  const pollOne = async (jobId) => {
    try {
      const res = await getVideoStatus(jobId)
      setLocalJobs(prev => prev.map(j =>
        j.id === jobId ? { ...j, status: res.status || 'processing', video_url: res.video_url } : j
      ))
      if (res.status === 'completed') toast.success('Video is ready!')
      if (res.status === 'failed') toast.error('Generation failed')
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <div className="card space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-accent-500/10 rounded-xl">
          <Video className="w-5 h-5 text-accent-500" />
        </div>
        <div>
          <h2 className="section-title mb-0">Video Generator</h2>
          <p className="text-xs text-gray-500">Type text → cloned voice voiceover → video. No audio upload needed.</p>
        </div>
      </div>

      {/* Voice ID banner */}
      <div className="bg-green-50 border border-green-200 rounded-xl p-3">
        <div className="flex items-center gap-2 mb-1">
          <Mic2 className="w-4 h-4 text-green-600" />
          <span className="text-xs font-semibold text-green-700">Cloned Voice — Text Only Input</span>
        </div>
        <p className="text-xs text-gray-500">
          Enter your text below. HeyGen renders it in your cloned voice automatically — no audio file upload required.
        </p>
      </div>

      {/* Voice + Avatar IDs */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Your Cloned Voice ID <span className="text-red-400">*</span></label>
          <input className="input-field text-sm font-mono" placeholder="heygen_voice_id" value={form.voice_id} onChange={(e) => set('voice_id', e.target.value)} />
        </div>
        <div>
          <label className="label">Avatar ID {mode === 'context' ? '' : <span className="text-red-400">*</span>}</label>
          <input className="input-field text-sm font-mono" placeholder="heygen_avatar_id" value={form.avatar_id} onChange={(e) => set('avatar_id', e.target.value)} />
        </div>
      </div>

      {/* Mode selector */}
      <div>
        <label className="label">Generation Mode</label>
        <div className="grid grid-cols-2 gap-2">
          {MODES.map((m) => {
            const Icon = m.icon
            return (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`flex items-start gap-2 p-3 rounded-xl border text-left transition-all duration-200
                  ${mode === m.id
                    ? 'bg-accent-500/10 border-accent-500/50 text-gray-900'
                    : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-100'}`}>
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${mode === m.id ? 'text-accent-500' : 'text-gray-400'}`} />
                <div>
                  <p className="text-xs font-semibold">{m.label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">{m.desc}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Script textarea */}
      {(mode === 'avatar' || mode === 'onvideo' || mode === 'photo') && (
        <div>
          <label className="label">
            {mode === 'avatar' ? 'Voiceover Script' : 'Voiceover Text'}
            {' '}
            <span className="text-brand-500 font-normal">(spoken in your cloned voice)</span>
          </label>
          <textarea
            className="input-field text-sm h-28 resize-none"
            placeholder={
              mode === 'avatar' ? 'e.g. "Today I\'ll explain how MySQL indexing works under the hood..."' :
              mode === 'onvideo' ? 'Text to speak as voiceover on your uploaded video...' :
              'Text your photo will speak in your cloned voice...'
            }
            value={form.script_text}
            onChange={(e) => set('script_text', e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">
            {form.script_text.split(' ').filter(Boolean).length} words · ~{Math.ceil(form.script_text.split(' ').filter(Boolean).length / 130)}min
          </p>
        </div>
      )}

      {mode === 'context' && (
        <div className="space-y-3">
          <div>
            <label className="label">Topic / Context</label>
            <textarea
              className="input-field text-sm h-24 resize-none"
              placeholder='e.g. "Explain MySQL indexing for beginners"'
              value={form.context}
              onChange={(e) => set('context', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label text-xs">Platform</label>
              <select className="input-field text-sm" value={form.platform} onChange={(e) => set('platform', e.target.value)}>
                {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label text-xs">Tone</label>
              <select className="input-field text-sm" value={form.tone} onChange={(e) => set('tone', e.target.value)}>
                {TONES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {mode === 'onvideo' && (
        <div>
          <label className="label">Background Video</label>
          <UploadZone type="video" onFiles={setVideoFile} files={videoFile} compact />
        </div>
      )}

      {mode === 'photo' && (
        <div>
          <label className="label">Your Photo</label>
          <UploadZone type="image" onFiles={setPhotoFile} files={photoFile} compact />
        </div>
      )}

      {/* Aspect Ratio */}
      <div>
        <label className="label">Output Format</label>
        <div className="flex gap-2">
          {ASPECT_RATIOS.map((ar) => (
            <button key={ar.value} onClick={() => set('aspect_ratio', ar.value)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-200
                ${form.aspect_ratio === ar.value
                  ? 'bg-brand-500/10 border-brand-500/50 text-brand-600'
                  : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'}`}>
              <span className="block text-base mb-0.5">{ar.icon}</span>{ar.label}
            </button>
          ))}
        </div>
      </div>

      {/* Caption + Speed */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Caption Style</label>
          <select className="input-field text-sm" value={form.caption_style} onChange={(e) => set('caption_style', e.target.value)}>
            {CAPTION_STYLES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Voice Speed</label>
          <div className="flex items-center gap-3">
            <input type="range" min={0.5} max={2.0} step={0.1} className="flex-1 accent-brand-500"
              value={form.speed} onChange={(e) => set('speed', parseFloat(e.target.value))} />
            <span className="text-sm font-mono text-gray-600 w-8">{form.speed}×</span>
          </div>
        </div>
      </div>

      {/* Voice analysis auto-apply */}
      {voiceAnalysis && (
        <div className="bg-brand-50 border border-brand-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-700">Voice profile detected</p>
            <p className="text-xs text-gray-500">
              Tone: <span className="text-accent-600">{voiceAnalysis.recommended_avatar_tone}</span>
              {' · '}
              Captions: <span className="text-brand-600">{voiceAnalysis.recommended_caption_style?.replace(/_/g, ' ')}</span>
            </p>
          </div>
          <button className="btn-secondary text-xs py-1.5" onClick={() => {
            set('caption_style', voiceAnalysis.recommended_caption_style)
            set('tone', voiceAnalysis.recommended_avatar_tone)
            toast.success('Applied voice profile')
          }}>Apply</button>
        </div>
      )}

      {/* Generate */}
      <button onClick={handleGenerate} disabled={loading} className="btn-accent w-full flex items-center justify-center gap-2">
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Generating…</> : <><Wand2 className="w-4 h-4" />Generate Video</>}
      </button>

      {/* ── JOB QUEUE WITH PREVIEW + DOWNLOAD ── */}
      {allJobs.length > 0 && (
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Generated Videos</p>
            <span className="text-xs text-gray-400">{allJobs.filter(j => j.status === 'completed').length} ready · {allJobs.filter(j => j.status === 'processing' || j.status === 'pending').length} processing</span>
          </div>

          {allJobs.map((job) => (
            <div key={job.id} className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2">
              {/* Header row */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-mono text-gray-400 truncate">{job.id}</p>
                  {job.platform && (
                    <span className="inline-block text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-600 mt-0.5">{job.platform}</span>
                  )}
                </div>
                <StatusBadge status={job.status} />
              </div>

              {/* Script preview */}
              {job.script && (
                <p className="text-xs text-gray-500 italic line-clamp-2 bg-white border border-gray-100 rounded-lg px-2 py-1.5">
                  "{job.script}"
                </p>
              )}

              {/* Video ready → show player + download */}
              {job.video_url ? (
                <div className="space-y-2">
                  <video src={job.video_url} controls className="w-full rounded-xl aspect-video bg-black shadow-sm" />
                  <div className="flex gap-2">
                    <a href={job.video_url} download
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                    <a href={job.video_url} target="_blank" rel="noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gray-100 text-gray-700 text-xs font-semibold hover:bg-gray-200 transition-colors">
                      <ExternalLink className="w-3.5 h-3.5" /> Open
                    </a>
                  </div>
                </div>
              ) : job.status === 'processing' || job.status === 'pending' ? (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-400 flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" /> Auto-checking every 5s…
                  </p>
                  <button onClick={() => pollOne(job.id)}
                    className="flex items-center gap-1 text-xs text-brand-500 hover:text-brand-600 font-medium">
                    <RefreshCw className="w-3 h-3" /> Check now
                  </button>
                </div>
              ) : job.status === 'failed' ? (
                <p className="text-xs text-red-500">Generation failed — try again</p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

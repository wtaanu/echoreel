import { useState } from 'react'
import { Layers, Download, Loader2, Mic2 } from 'lucide-react'
import UploadZone from './UploadZone'
import { voiceoverOnVideo } from '../utils/api'
import toast from 'react-hot-toast'

const ASPECT_RATIOS = ['16:9', '9:16', '1:1']
const CAPTION_STYLES = ['dynamic_word', 'bold_animated', 'subtitle_style', 'none']

export default function MergePanel({ defaultVoiceId = '' }) {
  const [videoFile, setVideoFile] = useState(null)
  const [voiceoverText, setVoiceoverText] = useState('')
  const [voiceId, setVoiceId] = useState(defaultVoiceId)
  const [aspectRatio, setAspectRatio] = useState('16:9')
  const [captionStyle, setCaptionStyle] = useState('dynamic_word')
  const [speed, setSpeed] = useState(1.0)
  const [loading, setLoading] = useState(false)
  const [jobId, setJobId] = useState(null)
  const [status, setStatus] = useState(null)

  const handleSubmit = async () => {
    if (!videoFile) return toast.error('Upload a video file')
    if (!voiceoverText.trim()) return toast.error('Enter the voiceover text')
    if (!voiceId.trim()) return toast.error('Enter your cloned Voice ID')
    setLoading(true)
    setJobId(null)
    setStatus(null)
    try {
      const res = await voiceoverOnVideo(videoFile, voiceoverText, voiceId, {
        aspectRatio, captionStyle: captionStyle === 'none' ? null : captionStyle, speed,
      })
      setJobId(res.video_id)
      setStatus('processing')
      toast.success('Voiceover video queued! Check status below.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  const checkStatus = async () => {
    if (!jobId) return
    try {
      const { default: axios } = await import('axios')
      const res = await axios.get(`/api/video/status/${jobId}`)
      const d = res.data
      setStatus(d.status)
      if (d.status === 'completed' && d.video_url) {
        toast.success('Video ready!')
        setStatus({ label: 'completed', url: d.video_url })
      }
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <div className="card space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-green-500/10 rounded-xl">
          <Layers className="w-5 h-5 text-green-400" />
        </div>
        <div>
          <h2 className="section-title mb-0">Voiceover on Video</h2>
          <p className="text-xs text-white/40">Upload video + type text → cloned voice laid on your video</p>
        </div>
      </div>

      {/* Banner */}
      <div className="glass-light rounded-xl p-3 border border-green-500/20 flex items-start gap-2">
        <Mic2 className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
        <p className="text-xs text-white/60">
          No audio file needed. Type your voiceover text — HeyGen renders it in your cloned voice and merges it with your uploaded video automatically.
        </p>
      </div>

      {/* Voice ID */}
      <div>
        <label className="label">Cloned Voice ID <span className="text-red-400">*</span></label>
        <input className="input-field text-sm font-mono" placeholder="Your HeyGen cloned voice ID"
          value={voiceId} onChange={(e) => setVoiceId(e.target.value)} />
      </div>

      {/* Video upload */}
      <div>
        <label className="label">Background Video</label>
        <UploadZone type="video" onFiles={setVideoFile} files={videoFile} />
      </div>

      {/* Voiceover text */}
      <div>
        <label className="label">
          Voiceover Text <span className="text-brand-400 font-normal">(will be spoken in your cloned voice)</span>
        </label>
        <textarea
          className="input-field text-sm h-32 resize-none"
          placeholder="Type the exact words you want spoken over the video..."
          value={voiceoverText}
          onChange={(e) => setVoiceoverText(e.target.value)}
        />
        <p className="text-xs text-white/30 mt-1">
          {voiceoverText.split(' ').filter(Boolean).length} words · ~{Math.ceil(voiceoverText.split(' ').filter(Boolean).length / 130)}min
        </p>
      </div>

      {/* Settings */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Aspect Ratio</label>
          <div className="flex gap-1.5">
            {ASPECT_RATIOS.map((ar) => (
              <button key={ar} onClick={() => setAspectRatio(ar)}
                className={`flex-1 py-2 text-xs rounded-lg font-medium border transition-all
                  ${aspectRatio === ar ? 'bg-brand-500/20 border-brand-500/60 text-brand-300' : 'bg-surface-700 border-white/10 text-white/50'}`}>
                {ar}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Caption Style</label>
          <select className="input-field text-sm" value={captionStyle} onChange={(e) => setCaptionStyle(e.target.value)}>
            {CAPTION_STYLES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Voice Speed</label>
        <div className="flex items-center gap-3">
          <input type="range" min={0.5} max={2.0} step={0.1} className="flex-1 accent-brand-500"
            value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} />
          <span className="font-mono text-sm text-white/70 w-8">{speed}×</span>
        </div>
      </div>

      <button onClick={handleSubmit} disabled={loading || !videoFile || !voiceoverText.trim() || !voiceId.trim()}
        className="btn-primary w-full flex items-center justify-center gap-2">
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Queuing voiceover…</> : <><Layers className="w-4 h-4" />Generate Voiceover Video</>}
      </button>

      {jobId && (
        <div className="border-t border-white/10 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-mono text-white/50 truncate">{jobId}</p>
            <span className={`badge ${typeof status === 'object' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
              {typeof status === 'object' ? 'completed' : status}
            </span>
          </div>
          {typeof status === 'object' && status.url ? (
            <div className="space-y-2">
              <video src={status.url} controls className="w-full rounded-xl bg-black aspect-video" />
              <a href={status.url} target="_blank" rel="noreferrer" download
                className="btn-secondary w-full flex items-center justify-center gap-2">
                <Download className="w-4 h-4" /> Download Voiceover Video
              </a>
            </div>
          ) : (
            <button onClick={checkStatus} className="btn-secondary text-xs py-1.5 w-full flex items-center justify-center gap-1.5">
              Check Status
            </button>
          )}
        </div>
      )}
    </div>
  )
}

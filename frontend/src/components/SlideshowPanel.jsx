import { useState } from 'react'
import { Images, Download, Loader2, X, Mic2 } from 'lucide-react'
import UploadZone from './UploadZone'
import { voiceoverOnImages } from '../utils/api'
import toast from 'react-hot-toast'

const ASPECT_RATIOS = [
  { value: '16:9', label: 'YouTube 16:9' },
  { value: '9:16', label: 'Instagram Reels' },
  { value: '1:1', label: 'Square' },
  { value: '4:3', label: 'Classic 4:3' },
]

export default function SlideshowPanel({ defaultVoiceId = '', defaultAvatarId = '' }) {
  const [images, setImages] = useState([])
  const [voiceoverText, setVoiceoverText] = useState('')
  const [voiceId, setVoiceId] = useState(defaultVoiceId)
  const [avatarId, setAvatarId] = useState(defaultAvatarId)
  const [opts, setOpts] = useState({
    durationPerImage: 3,
    transitionDuration: 0.5,
    aspectRatio: '16:9',
    speed: 1.0,
    captionStyle: 'dynamic_word',
  })
  const [loading, setLoading] = useState(false)
  const [resultUrl, setResultUrl] = useState(null)

  const handleImages = (files) => setImages((prev) => [...prev, ...files])
  const removeImage = (idx) => setImages((prev) => prev.filter((_, i) => i !== idx))
  const opt = (k, v) => setOpts((o) => ({ ...o, [k]: v }))

  const handleCreate = async () => {
    if (images.length === 0) return toast.error('Add at least one image')
    if (!voiceoverText.trim()) return toast.error('Enter the voiceover text you want spoken')
    if (!voiceId.trim()) return toast.error('Enter your cloned Voice ID')
    setLoading(true)
    setResultUrl(null)
    try {
      const blob = await voiceoverOnImages(images, voiceoverText, voiceId, avatarId, opts)
      setResultUrl(URL.createObjectURL(blob))
      toast.success('Slideshow with voiceover created!')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-yellow-500/10 rounded-xl">
          <Images className="w-5 h-5 text-yellow-400" />
        </div>
        <div>
          <h2 className="section-title mb-0">Image Slideshow + Voiceover</h2>
          <p className="text-xs text-white/40">Upload images + type text → video with your cloned voice</p>
        </div>
      </div>

      {/* Cloned voice banner */}
      <div className="glass-light rounded-xl p-3 border border-green-500/20 flex items-center gap-2">
        <Mic2 className="w-4 h-4 text-green-400 shrink-0" />
        <p className="text-xs text-white/60">
          No audio upload needed — type your voiceover text below and it will be rendered in your cloned voice.
        </p>
      </div>

      {/* Voice ID */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Cloned Voice ID <span className="text-red-400">*</span></label>
          <input className="input-field text-sm font-mono" placeholder="heygen_voice_id"
            value={voiceId} onChange={(e) => setVoiceId(e.target.value)} />
        </div>
        <div>
          <label className="label">Avatar ID</label>
          <input className="input-field text-sm font-mono" placeholder="heygen_avatar_id"
            value={avatarId} onChange={(e) => setAvatarId(e.target.value)} />
        </div>
      </div>

      {/* Voiceover text */}
      <div>
        <label className="label">
          Voiceover Script <span className="text-brand-400 font-normal">(spoken in your cloned voice)</span>
        </label>
        <textarea
          className="input-field text-sm h-28 resize-none"
          placeholder="Type the narration / voiceover text that will be spoken over your images..."
          value={voiceoverText}
          onChange={(e) => setVoiceoverText(e.target.value)}
        />
        <p className="text-xs text-white/30 mt-1">
          {voiceoverText.split(' ').filter(Boolean).length} words · ~{Math.ceil(voiceoverText.split(' ').filter(Boolean).length / 130)}min
        </p>
      </div>

      {/* Images */}
      <div>
        <label className="label">Images</label>
        <UploadZone type="image" onFiles={handleImages} multiple files={images} />
      </div>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((img, i) => (
            <div key={i} className="relative group">
              <img src={URL.createObjectURL(img)} alt={img.name}
                className="h-16 w-24 object-cover rounded-lg border border-white/10" />
              <button onClick={() => removeImage(i)}
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <X className="w-3 h-3 text-white" />
              </button>
              <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[9px] text-center py-0.5 rounded-b-lg">
                {i + 1}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Options */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Seconds per Image</label>
          <input type="number" min={1} max={15} step={0.5} className="input-field text-sm"
            value={opts.durationPerImage} onChange={(e) => opt('durationPerImage', parseFloat(e.target.value))} />
        </div>
        <div>
          <label className="label">Transition (s)</label>
          <input type="number" min={0} max={2} step={0.1} className="input-field text-sm"
            value={opts.transitionDuration} onChange={(e) => opt('transitionDuration', parseFloat(e.target.value))} />
        </div>
        <div>
          <label className="label">Voice Speed</label>
          <div className="flex items-center gap-3">
            <input type="range" min={0.5} max={2.0} step={0.1} className="flex-1 accent-brand-500"
              value={opts.speed} onChange={(e) => opt('speed', parseFloat(e.target.value))} />
            <span className="text-sm font-mono text-white/70 w-8">{opts.speed}×</span>
          </div>
        </div>
        <div>
          <label className="label">Caption Style</label>
          <select className="input-field text-sm" value={opts.captionStyle} onChange={(e) => opt('captionStyle', e.target.value)}>
            {['dynamic_word', 'bold_animated', 'subtitle_style'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Aspect Ratio */}
      <div>
        <label className="label">Aspect Ratio</label>
        <div className="grid grid-cols-2 gap-2">
          {ASPECT_RATIOS.map((ar) => (
            <button key={ar.value} onClick={() => opt('aspectRatio', ar.value)}
              className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all duration-200
                ${opts.aspectRatio === ar.value ? 'bg-yellow-500/20 border-yellow-500/60 text-yellow-300' : 'bg-surface-700 border-white/10 text-white/50 hover:border-white/20'}`}>
              {ar.label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={handleCreate} disabled={loading || images.length === 0 || !voiceoverText.trim() || !voiceId.trim()}
        className="btn-primary w-full flex items-center justify-center gap-2">
        {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Creating…</> : <><Images className="w-4 h-4" />Create Slideshow with Voiceover</>}
      </button>

      {resultUrl && (
        <div className="space-y-3 border-t border-white/10 pt-4">
          <p className="text-sm font-semibold text-yellow-400">Slideshow with cloned-voice voiceover ready</p>
          <video src={resultUrl} controls className="w-full rounded-xl bg-black aspect-video" />
          <a href={resultUrl} download="slideshow_voiceover.mp4"
            className="btn-secondary w-full flex items-center justify-center gap-2">
            <Download className="w-4 h-4" /> Download
          </a>
        </div>
      )}
    </div>
  )
}

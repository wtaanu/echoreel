/**
 * CommandBar — Slash command interface
 * Supports: /generate-video "prompt"
 */
import { useState, useRef, useEffect } from 'react'
import { Terminal, Send, ChevronRight, Loader2, Download, ExternalLink, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-react'
import { generateFromContext, getVideoStatus } from '../utils/api'
import toast from 'react-hot-toast'

const COMMANDS = [
  { cmd: '/generate-video', description: 'Generate a HeyGen video from a prompt', example: '/generate-video "Explain MySQL indexing"' },
  { cmd: '/analyze-voice', description: 'Open voice analysis tab' },
  { cmd: '/help', description: 'List all available commands' },
]

function parseCommand(input) {
  const trimmed = input.trim()
  const match = trimmed.match(/^\/([a-z-]+)\s*(?:"([^"]+)"|(.+))?$/)
  if (!match) return null
  return {
    command: match[1],
    arg: match[2] || match[3] || '',
  }
}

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

export default function CommandBar({ avatarId, voiceId, onTabSwitch, onAddJob }) {
  const [input, setInput] = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [cmdJobs, setCmdJobs] = useState([])
  const inputRef = useRef(null)
  const termRef = useRef(null)

  const log = (type, text, data) => {
    setHistory((h) => [...h, { type, text, data, ts: new Date() }])
  }

  // Auto-scroll terminal to bottom
  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight
  }, [history])

  // Auto-poll command-triggered jobs every 5s
  useEffect(() => {
    const processing = cmdJobs.filter(j => j.status === 'processing' || j.status === 'pending')
    if (processing.length === 0) return

    const interval = setInterval(async () => {
      for (const job of processing) {
        try {
          const res = await getVideoStatus(job.id)
          const newStatus = res.status || 'processing'
          const videoUrl = res.video_url || null

          setCmdJobs(prev => prev.map(j =>
            j.id === job.id ? { ...j, status: newStatus, video_url: videoUrl } : j
          ))

          if (newStatus === 'completed' && !job.notified) {
            log('success', `✓ Video ready → ${job.id}`)
            toast.success('Video is ready to download!')
            setCmdJobs(prev => prev.map(j => j.id === job.id ? { ...j, notified: true } : j))
          }
          if (newStatus === 'failed') {
            log('error', `✗ Video failed → ${job.id}`)
          }
        } catch (_) {}
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [cmdJobs])

  const addCmdJob = (id, extra = {}) => {
    const job = { id, status: 'processing', created: new Date(), ...extra }
    setCmdJobs(prev => [job, ...prev])
    onAddJob?.(job)
  }

  const execute = async () => {
    if (!input.trim()) return
    const parsed = parseCommand(input)
    log('input', input)

    if (!parsed) {
      log('error', `Unknown input. Try /generate-video "your prompt" or /help`)
      setInput('')
      return
    }

    const { command, arg } = parsed

    if (command === 'help') {
      COMMANDS.forEach((c) => log('info', `${c.cmd} — ${c.description}${c.example ? `\n  e.g. ${c.example}` : ''}`))
      setInput('')
      return
    }

    if (command === 'analyze-voice') {
      onTabSwitch?.('analyze')
      log('success', 'Switched to Voice Analyzer tab')
      setInput('')
      return
    }

    if (command === 'generate-video') {
      if (!arg) {
        log('error', 'Please provide a prompt: /generate-video "your topic"')
        setInput('')
        return
      }
      if (!avatarId || !voiceId) {
        log('error', 'Avatar ID and Voice ID are required. Set them in Settings (gear icon).')
        setInput('')
        return
      }

      log('info', `Triggering HeyGen for: "${arg}"`)
      setLoading(true)

      try {
        const res = await generateFromContext({
          context: arg,
          avatar_id: avatarId,
          voice_id: voiceId,
          aspect_ratio: '16:9',
          platform: 'both',
          tone: 'professional',
          caption_style: 'dynamic_word',
        })
        log('success', `✓ Video generation started!`)
        log('info', `Generated script: "${res.generated_script}"`)

        const results = res.results || {}
        Object.entries(results).forEach(([platform, r]) => {
          if (r.video_id) {
            log('success', `${platform}: video_id = ${r.video_id}`)
            addCmdJob(r.video_id, { platform, script: res.generated_script, prompt: arg })
          } else if (r.error) {
            log('error', `${platform}: ${r.error}`)
          }
        })

        log('info', 'Auto-polling for completion every 5s — results appear below')
        toast.success('Video generation triggered!')
      } catch (e) {
        log('error', `Error: ${e.message}`)
        toast.error(e.message)
      } finally {
        setLoading(false)
      }
      setInput('')
      return
    }

    log('error', `Unknown command: /${command}. Type /help for available commands.`)
    setInput('')
  }

  const suggestions = input.startsWith('/')
    ? COMMANDS.filter((c) => c.cmd.includes(input.split(' ')[0]))
    : []

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-green-500/10 rounded-xl">
          <Terminal className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h2 className="section-title mb-0">Command Bar</h2>
          <p className="text-xs text-gray-500">/generate-video "Use my cloned voice to explain this MySQL schema"</p>
        </div>
      </div>

      {/* Terminal output — intentionally dark like a real terminal */}
      <div ref={termRef} className="bg-gray-950 rounded-xl p-4 font-mono text-xs space-y-1.5 max-h-64 overflow-y-auto border border-gray-800">
        {history.length === 0 ? (
          <p className="text-gray-600">Type /help to get started…</p>
        ) : (
          history.map((entry, i) => (
            <div key={i} className={`flex gap-2 ${
              entry.type === 'input'   ? 'text-cyan-400' :
              entry.type === 'error'   ? 'text-red-400' :
              entry.type === 'success' ? 'text-green-400' :
              'text-gray-400'
            }`}>
              <span className="text-gray-600 shrink-0 select-none">
                {entry.type === 'input' ? '❯' : entry.type === 'error' ? '✗' : entry.type === 'success' ? '✓' : 'ℹ'}
              </span>
              <span className="whitespace-pre-wrap break-all">{entry.text}</span>
            </div>
          ))
        )}
        {loading && (
          <div className="flex gap-2 text-yellow-400">
            <Loader2 className="w-3 h-3 animate-spin shrink-0 mt-0.5" />
            <span>Contacting HeyGen API…</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <ChevronRight className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-600" />
            <input
              ref={inputRef}
              className="input-field pl-9 font-mono text-sm text-gray-900"
              placeholder='/generate-video "Use my cloned voice to explain…"'
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setShowSuggestions(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { setShowSuggestions(false); execute() }
                if (e.key === 'Escape') setShowSuggestions(false)
              }}
              disabled={loading}
            />
          </div>
          <button
            onClick={() => { setShowSuggestions(false); execute() }}
            disabled={loading || !input.trim()}
            className="btn-primary px-4"
          >
            {loading
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Send className="w-4 h-4" />
            }
          </button>
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-12 mt-1 bg-white border border-gray-200 rounded-xl overflow-hidden z-20 shadow-lg">
            {suggestions.map((s) => (
              <button
                key={s.cmd}
                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
                onClick={() => {
                  setInput(s.cmd + ' ')
                  setShowSuggestions(false)
                  inputRef.current?.focus()
                }}
              >
                <p className="text-sm font-mono font-medium text-gray-800">{s.cmd}</p>
                <p className="text-xs text-gray-400 mt-0.5">{s.description}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── VIDEO RESULTS FROM COMMANDS ── */}
      {cmdJobs.length > 0 && (
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Generated Videos</p>

          {cmdJobs.map((job) => (
            <div key={job.id} className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {job.platform && (
                    <span className="inline-block text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-600 mr-1">{job.platform}</span>
                  )}
                  <span className="text-xs font-mono text-gray-400 truncate">{job.id}</span>
                </div>
                <StatusBadge status={job.status} />
              </div>

              {job.prompt && (
                <p className="text-xs text-gray-500 italic line-clamp-2 bg-white border border-gray-100 rounded-lg px-2 py-1.5">
                  "{job.prompt}"
                </p>
              )}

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
                <p className="text-xs text-gray-400 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" /> Auto-checking every 5s…
                </p>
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

/**
 * CommandBar — Slash command interface
 * Supports: /generate-video "prompt"
 */
import { useState, useRef } from 'react'
import { Terminal, Send, ChevronRight } from 'lucide-react'
import { generateFromContext } from '../utils/api'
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

export default function CommandBar({ avatarId, voiceId, onTabSwitch }) {
  const [input, setInput] = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef(null)

  const log = (type, text, data) => {
    setHistory((h) => [...h, { type, text, data, ts: new Date() }])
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
        log('error', 'Avatar ID and Voice ID are required. Set them in the Video Generator panel first.')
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
          } else if (r.error) {
            log('error', `${platform}: ${r.error}`)
          }
        })
        toast.success('Video generation triggered!')
        onTabSwitch?.('generate')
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
          <Terminal className="w-5 h-5 text-green-400" />
        </div>
        <div>
          <h2 className="section-title mb-0">Command Bar</h2>
          <p className="text-xs text-white/40">/generate-video "Use my cloned voice to explain this MySQL schema"</p>
        </div>
      </div>

      {/* Terminal output */}
      <div className="bg-surface-900 rounded-xl p-3 font-mono text-xs space-y-1 max-h-56 overflow-y-auto border border-white/5">
        {history.length === 0 ? (
          <p className="text-white/20">Type /help to get started…</p>
        ) : (
          history.map((entry, i) => (
            <div key={i} className={`flex gap-2 ${
              entry.type === 'input' ? 'text-brand-300' :
              entry.type === 'error' ? 'text-red-400' :
              entry.type === 'success' ? 'text-green-400' :
              'text-white/60'
            }`}>
              <span className="text-white/20 shrink-0">
                {entry.type === 'input' ? '❯' : entry.type === 'error' ? '✗' : entry.type === 'success' ? '✓' : 'ℹ'}
              </span>
              <span className="whitespace-pre-wrap">{entry.text}</span>
            </div>
          ))
        )}
      </div>

      {/* Input */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <ChevronRight className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-400" />
            <input
              ref={inputRef}
              className="input-field pl-9 font-mono text-sm text-green-300"
              placeholder='/generate-video "Use my cloned voice to explain…"'
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setShowSuggestions(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setShowSuggestions(false)
                  execute()
                }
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
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Suggestions */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-12 mt-1 bg-surface-700 border border-white/10 rounded-xl overflow-hidden z-20 shadow-xl">
            {suggestions.map((s) => (
              <button
                key={s.cmd}
                className="w-full text-left px-4 py-2 hover:bg-white/5 transition-colors"
                onClick={() => {
                  setInput(s.cmd + ' ')
                  setShowSuggestions(false)
                  inputRef.current?.focus()
                }}
              >
                <span className="text-green-400 font-mono text-sm">{s.cmd}</span>
                <span className="text-white/40 text-xs ml-2">{s.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-white/30">
        Note: Set Avatar ID and Voice ID in the Video Generator tab before running commands.
      </p>
    </div>
  )
}

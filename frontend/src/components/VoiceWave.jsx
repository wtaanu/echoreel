export default function VoiceWave({ active = true, bars = 8, color = 'from-brand-400 to-accent-500' }) {
  if (!active) return (
    <div className="flex items-end gap-1 h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <div key={i} className="w-1 h-1.5 bg-white/20 rounded-full" />
      ))}
    </div>
  )

  return (
    <div className="voice-wave flex items-end gap-1 h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={`bg-gradient-to-t ${color}`}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  )
}

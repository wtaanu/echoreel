import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Film, Image, Mic } from 'lucide-react'

const TYPE_CONFIG = {
  video: {
    accept: { 'video/*': ['.mp4', '.mov', '.avi', '.mkv', '.webm'] },
    icon: Film,
    label: 'Drop a video file',
    sub: 'MP4, MOV, AVI, MKV, WEBM',
    color: 'text-brand-400',
    border: 'border-brand-500/40 hover:border-brand-400',
    bg: 'hover:bg-brand-500/5',
  },
  image: {
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif'] },
    icon: Image,
    label: 'Drop images here',
    sub: 'JPG, PNG, WEBP — multiple supported',
    color: 'text-accent-400',
    border: 'border-accent-500/40 hover:border-accent-400',
    bg: 'hover:bg-accent-500/5',
  },
  audio: {
    accept: { 'audio/*': ['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac'] },
    icon: Mic,
    label: 'Drop an audio file',
    sub: 'MP3, WAV, M4A, OGG, FLAC',
    color: 'text-green-400',
    border: 'border-green-500/40 hover:border-green-400',
    bg: 'hover:bg-green-500/5',
  },
}

export default function UploadZone({
  type = 'video',
  onFiles,
  multiple = false,
  files = [],
  compact = false,
}) {
  const config = TYPE_CONFIG[type]
  const Icon = config.icon

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) onFiles?.(multiple ? accepted : accepted[0])
  }, [onFiles, multiple])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: config.accept,
    multiple,
  })

  const hasFiles = Array.isArray(files) ? files.length > 0 : !!files

  return (
    <div
      {...getRootProps()}
      className={`
        relative rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200
        ${config.border} ${config.bg}
        ${isDragActive ? 'dropzone-active' : ''}
        ${compact ? 'p-4' : 'p-8'}
      `}
    >
      <input {...getInputProps()} />

      {isDragActive ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <Upload className={`w-10 h-10 ${config.color} animate-bounce`} />
          <p className="font-semibold text-white">Release to upload</p>
        </div>
      ) : hasFiles ? (
        <div className="flex flex-col items-center gap-2 text-center">
          <Icon className={`w-8 h-8 ${config.color}`} />
          {Array.isArray(files) ? (
            <div className="space-y-1 max-h-24 overflow-y-auto w-full">
              {files.map((f, i) => (
                <p key={i} className="text-sm text-gray-600 truncate">{f.name}</p>
              ))}
              <p className={`text-xs font-medium ${config.color}`}>{files.length} file{files.length > 1 ? 's' : ''} selected</p>
            </div>
          ) : (
            <p className="text-sm text-gray-600 truncate max-w-full">{files.name}</p>
          )}
          <p className="text-xs text-gray-400 mt-1">Click or drop to replace</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <div className={`p-3 rounded-2xl bg-gray-100 ${config.color}`}>
            <Icon className="w-8 h-8" />
          </div>
          <div>
            <p className={`font-semibold ${config.color} ${compact ? 'text-sm' : 'text-base'}`}>
              {config.label}
            </p>
            <p className="text-xs text-gray-400 mt-1">{config.sub}</p>
            {!compact && (
              <p className="text-xs text-gray-400 mt-2">
                or <span className="text-gray-500 underline">browse files</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

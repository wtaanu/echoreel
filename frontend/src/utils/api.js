import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 300_000,
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg = err.response?.data?.detail || err.message || 'Request failed'
    return Promise.reject(new Error(msg))
  }
)

// ── Voice APIs ────────────────────────────────────────────────────────────────

export const analyzeVoice = (file, onProgress) => {
  const fd = new FormData()
  fd.append('file', file)
  return api.post('/voice/analyze', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / e.total)),
  })
}

export const cloneVoice = (file, voiceName, onProgress) => {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('voice_name', voiceName)
  return api.post('/voice/clone', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / e.total)),
  })
}

export const listVoices = () => api.get('/voice/list')

// ── Video APIs — TEXT is the ONLY voiceover input ─────────────────────────────

/** Avatar speaks your typed text in your cloned voice. */
export const generateAvatarVideo = (params) => {
  const fd = new FormData()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) fd.append(k, v)
  })
  return api.post('/video/generate', fd)
}

/** Upload a video + type text → voiceover in cloned voice laid on the video. */
export const voiceoverOnVideo = (videoFile, voiceoverText, voiceId, opts = {}) => {
  const fd = new FormData()
  fd.append('video', videoFile)
  fd.append('voiceover_text', voiceoverText)
  fd.append('voice_id', voiceId)
  fd.append('aspect_ratio', opts.aspectRatio || '16:9')
  fd.append('caption_style', opts.captionStyle || 'dynamic_word')
  fd.append('speed', opts.speed || 1.0)
  return api.post('/video/voiceover', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** Images + typed text → slideshow with cloned-voice voiceover. No audio upload. */
export const voiceoverOnImages = (images, voiceoverText, voiceId, avatarId, opts = {}) => {
  const fd = new FormData()
  images.forEach((img) => fd.append('images', img))
  fd.append('voiceover_text', voiceoverText)
  fd.append('voice_id', voiceId)
  fd.append('avatar_id', avatarId)
  fd.append('aspect_ratio', opts.aspectRatio || '16:9')
  fd.append('duration_per_image', opts.durationPerImage ?? 3)
  fd.append('transition_duration', opts.transitionDuration ?? 0.5)
  fd.append('caption_style', opts.captionStyle || 'dynamic_word')
  fd.append('speed', opts.speed || 1.0)
  return api.post('/video/voiceover-on-images', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob',
  })
}

/** Describe a topic → auto-script + avatar video in cloned voice. */
export const generateFromContext = (params) => {
  const fd = new FormData()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) fd.append(k, v)
  })
  return api.post('/video/generate-from-context', fd)
}

/** Upload photo + type text → talking head video in cloned voice. */
export const generatePhotoAvatar = (photoFile, scriptText, voiceId, opts = {}) => {
  const fd = new FormData()
  fd.append('photo', photoFile)
  fd.append('script_text', scriptText)
  fd.append('voice_id', voiceId)
  fd.append('aspect_ratio', opts.aspectRatio || '16:9')
  fd.append('speed', opts.speed || 1.0)
  return api.post('/video/photo-avatar', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const getVideoStatus = (videoId) => api.get(`/video/status/${videoId}`)
export const listAvatars = () => api.get('/video/list-avatars')
export const uploadVideoAsset = (file, assetType = 'video') => {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('asset_type', assetType)
  return api.post('/video/upload-asset', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
}
export const getVideoInfo = (videoFile) => {
  const fd = new FormData()
  fd.append('video', videoFile)
  return api.post('/video/info', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
}
export const extractThumbnail = (videoFile, timeSec = 1.0) => {
  const fd = new FormData()
  fd.append('video', videoFile)
  fd.append('time_sec', timeSec)
  return api.post('/video/thumbnail', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob',
  })
}
export const checkHealth = () => axios.get('/health').then((r) => r.data)

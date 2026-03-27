"""
Voice Analysis Service
Analyzes audio/video files for tone, energy, rhythm, and pitch patterns.
"""

import os
import tempfile
import numpy as np
import librosa
import soundfile as sf
from pathlib import Path
from typing import Optional


def extract_audio_from_video(video_path: str) -> str:
    """Extract audio from video file and save as WAV."""
    import subprocess
    audio_path = video_path.rsplit(".", 1)[0] + "_audio.wav"
    cmd = [
        "ffmpeg", "-i", video_path,
        "-vn", "-acodec", "pcm_s16le",
        "-ar", "22050", "-ac", "1",
        "-y", audio_path
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg error: {result.stderr}")
    return audio_path


def analyze_voice(file_path: str) -> dict:
    """
    Comprehensive voice analysis returning tone, energy, rhythm, pitch stats.
    Works on both audio files and video files (extracts audio first).
    """
    ext = Path(file_path).suffix.lower()
    audio_path = file_path

    # Extract audio from video if needed
    if ext in [".mp4", ".mov", ".avi", ".mkv", ".webm"]:
        audio_path = extract_audio_from_video(file_path)

    # Load audio
    y, sr = librosa.load(audio_path, sr=22050, mono=True)
    duration = librosa.get_duration(y=y, sr=sr)

    # ── Energy ────────────────────────────────────────────────────
    rms = librosa.feature.rms(y=y)[0]
    energy_mean = float(np.mean(rms))
    energy_std = float(np.std(rms))
    energy_level = _classify_energy(energy_mean)

    # ── Pitch / Tone ───────────────────────────────────────────────
    f0, voiced_flag, voiced_probs = librosa.pyin(
        y, fmin=librosa.note_to_hz("C2"), fmax=librosa.note_to_hz("C7"),
        sr=sr
    )
    voiced_f0 = f0[voiced_flag] if voiced_flag is not None else np.array([])
    pitch_mean = float(np.mean(voiced_f0)) if len(voiced_f0) > 0 else 0.0
    pitch_std = float(np.std(voiced_f0)) if len(voiced_f0) > 0 else 0.0
    pitch_min = float(np.min(voiced_f0)) if len(voiced_f0) > 0 else 0.0
    pitch_max = float(np.max(voiced_f0)) if len(voiced_f0) > 0 else 0.0
    tone_label = _classify_tone(pitch_mean)
    tone_style = _classify_tone_style(pitch_std, pitch_mean)

    # ── Rhythm / Tempo ─────────────────────────────────────────────
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    beat_times = librosa.frames_to_time(beat_frames, sr=sr)
    beat_regularity = _compute_beat_regularity(beat_times)
    speech_rate = _estimate_speech_rate(y, sr)
    rhythm_label = _classify_rhythm(float(tempo), speech_rate)

    # ── Spectral Features ──────────────────────────────────────────
    spectral_centroid = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
    spectral_rolloff = librosa.feature.spectral_rolloff(y=y, sr=sr)[0]
    zero_crossing_rate = librosa.feature.zero_crossing_rate(y)[0]

    # ── MFCCs (voice fingerprint) ──────────────────────────────────
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfcc_means = [float(np.mean(m)) for m in mfccs]

    # ── Overall Style Summary ──────────────────────────────────────
    style_summary = _generate_style_summary(
        tone_label, tone_style, energy_level, rhythm_label,
        pitch_mean, speech_rate
    )

    # Clean up temp audio file
    if audio_path != file_path and os.path.exists(audio_path):
        os.remove(audio_path)

    return {
        "duration_seconds": round(duration, 2),
        "energy": {
            "level": energy_level,
            "mean_rms": round(energy_mean, 6),
            "std_rms": round(energy_std, 6),
            "label": energy_level,
        },
        "tone": {
            "label": tone_label,
            "style": tone_style,
            "pitch_hz": {
                "mean": round(pitch_mean, 2),
                "std": round(pitch_std, 2),
                "min": round(pitch_min, 2),
                "max": round(pitch_max, 2),
            },
        },
        "rhythm": {
            "tempo_bpm": round(float(tempo), 1),
            "speech_rate_syl_per_sec": round(speech_rate, 2),
            "beat_regularity": round(beat_regularity, 3),
            "label": rhythm_label,
        },
        "spectral": {
            "centroid_mean_hz": round(float(np.mean(spectral_centroid)), 2),
            "rolloff_mean_hz": round(float(np.mean(spectral_rolloff)), 2),
            "zero_crossing_rate": round(float(np.mean(zero_crossing_rate)), 4),
        },
        "voice_fingerprint": {
            "mfcc_means": [round(v, 3) for v in mfcc_means],
        },
        "style_summary": style_summary,
        "recommended_caption_style": _recommend_caption_style(energy_level, rhythm_label),
        "recommended_avatar_tone": _recommend_avatar_tone(tone_style, energy_level),
    }


# ── Classifiers ───────────────────────────────────────────────────────────────

def _classify_energy(rms_mean: float) -> str:
    if rms_mean < 0.01:
        return "low"
    elif rms_mean < 0.05:
        return "medium"
    elif rms_mean < 0.12:
        return "high"
    else:
        return "very_high"


def _classify_tone(pitch_hz: float) -> str:
    if pitch_hz == 0:
        return "unknown"
    if pitch_hz < 120:
        return "bass"
    elif pitch_hz < 180:
        return "baritone"
    elif pitch_hz < 250:
        return "tenor_alto"
    elif pitch_hz < 350:
        return "soprano"
    else:
        return "high_soprano"


def _classify_tone_style(pitch_std: float, pitch_mean: float) -> str:
    if pitch_mean == 0:
        return "unknown"
    variation_ratio = pitch_std / pitch_mean if pitch_mean > 0 else 0
    if variation_ratio < 0.1:
        return "monotone"
    elif variation_ratio < 0.25:
        return "calm"
    elif variation_ratio < 0.45:
        return "expressive"
    else:
        return "dynamic"


def _classify_rhythm(tempo: float, speech_rate: float) -> str:
    if speech_rate < 2.5:
        return "slow_deliberate"
    elif speech_rate < 4.0:
        return "measured"
    elif speech_rate < 5.5:
        return "conversational"
    elif speech_rate < 7.0:
        return "fast_paced"
    else:
        return "rapid"


def _compute_beat_regularity(beat_times: np.ndarray) -> float:
    if len(beat_times) < 2:
        return 0.0
    intervals = np.diff(beat_times)
    if np.mean(intervals) == 0:
        return 0.0
    cv = np.std(intervals) / np.mean(intervals)
    return max(0.0, 1.0 - cv)


def _estimate_speech_rate(y: np.ndarray, sr: int) -> float:
    """Estimate syllables per second via onset detection."""
    onset_frames = librosa.onset.onset_detect(y=y, sr=sr, units="time")
    duration = librosa.get_duration(y=y, sr=sr)
    if duration == 0:
        return 0.0
    return len(onset_frames) / duration


def _generate_style_summary(
    tone: str, tone_style: str, energy: str,
    rhythm: str, pitch_hz: float, speech_rate: float
) -> str:
    summaries = {
        ("expressive", "high"): "Energetic & expressive speaker — great for motivational or tutorial content.",
        ("dynamic", "high"): "Highly dynamic, passionate delivery — perfect for storytelling or sales content.",
        ("dynamic", "very_high"): "Intense, high-energy speaker — ideal for hype or announcement videos.",
        ("calm", "medium"): "Calm, composed narrator — well-suited for educational or explainer videos.",
        ("monotone", "low"): "Soft monotone delivery — suits meditative, ASMR, or ambient content.",
        ("calm", "low"): "Gentle, soothing voice — ideal for wellness or bedtime story content.",
        ("expressive", "medium"): "Clear, expressive voice — perfect for podcast-style or interview content.",
    }
    key = (tone_style, energy)
    return summaries.get(
        key,
        f"{tone_style.replace('_', ' ').title()} voice with {energy} energy at ~{round(speech_rate, 1)} syllables/sec. "
        f"Best for structured video content."
    )


def _recommend_caption_style(energy: str, rhythm: str) -> str:
    if energy in ["high", "very_high"]:
        return "bold_animated"  # Large bold captions with pop-in animation
    elif rhythm in ["slow_deliberate", "measured"]:
        return "subtitle_style"  # Classic subtitle-style, steady timing
    else:
        return "dynamic_word"  # Word-by-word highlight style


def _recommend_avatar_tone(tone_style: str, energy: str) -> str:
    mapping = {
        ("dynamic", "very_high"): "excited",
        ("dynamic", "high"): "enthusiastic",
        ("expressive", "high"): "friendly",
        ("expressive", "medium"): "professional",
        ("calm", "medium"): "calm",
        ("calm", "low"): "soothing",
        ("monotone", "low"): "neutral",
    }
    return mapping.get((tone_style, energy), "professional")

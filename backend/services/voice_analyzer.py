"""
Voice Analysis Service
Analyzes audio/video files for tone, energy, rhythm, and pitch patterns.
Supports: .wav .flac (native) and .m4a .mp3 .aac .ogg .wma .opus .amr
          plus video formats .mp4 .mov .avi .mkv .webm (via ffmpeg → WAV).
"""

import os
import shutil
import subprocess
import numpy as np
import librosa
from pathlib import Path


# ── FFmpeg helpers ─────────────────────────────────────────────────────────────

def _find_ffmpeg() -> str:
    """Return ffmpeg executable path, raise clearly if not found."""
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    # Common Windows install paths
    for candidate in [
        r"C:\ffmpeg\bin\ffmpeg.exe",
        r"C:\Program Files\ffmpeg\bin\ffmpeg.exe",
        r"C:\tools\ffmpeg\bin\ffmpeg.exe",
    ]:
        if os.path.isfile(candidate):
            return candidate
    raise RuntimeError(
        "ffmpeg not found. Install it and make sure it is on your PATH.\n"
        "  Windows: https://ffmpeg.org/download.html → add bin/ folder to PATH\n"
        "  macOS:   brew install ffmpeg\n"
        "  Linux:   sudo apt install ffmpeg"
    )


def extract_audio_from_video(source_path: str) -> str:
    """
    Convert any audio/video file to a 22050 Hz mono WAV.
    Returns path to the new .wav file.
    """
    ffmpeg = _find_ffmpeg()
    wav_path = str(Path(source_path).with_suffix("")) + "_audio.wav"
    cmd = [
        ffmpeg, "-y",
        "-i", source_path,
        "-vn",                   # no video
        "-acodec", "pcm_s16le",  # 16-bit PCM
        "-ar", "22050",          # sample rate librosa expects
        "-ac", "1",              # mono
        wav_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(
            f"ffmpeg conversion failed for '{source_path}'.\n"
            f"stderr: {result.stderr[-800:]}"  # last 800 chars of ffmpeg output
        )
    if not os.path.isfile(wav_path):
        raise RuntimeError(f"ffmpeg ran but produced no output file at '{wav_path}'")
    return wav_path


# ── Main analysis entry point ──────────────────────────────────────────────────

def analyze_voice(file_path: str) -> dict:
    """
    Comprehensive voice analysis: tone, energy, rhythm, pitch, spectral, MFCCs.
    Automatically converts compressed audio and video formats to WAV first.
    """
    if not os.path.isfile(file_path):
        raise FileNotFoundError(f"File not found: '{file_path}'")

    ext = Path(file_path).suffix.lower()

    # Formats that need ffmpeg conversion before librosa can read them
    NEEDS_FFMPEG = {
        # video
        ".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v", ".3gp",
        # compressed audio
        ".m4a", ".mp3", ".aac", ".ogg", ".wma", ".opus", ".amr", ".caf",
    }

    audio_path = file_path
    converted = False

    if ext in NEEDS_FFMPEG:
        audio_path = extract_audio_from_video(file_path)
        converted = True

    try:
        # ── Load ──────────────────────────────────────────────────
        y, sr = librosa.load(audio_path, sr=22050, mono=True)
        if len(y) == 0:
            raise ValueError("Audio file is empty or silent after loading.")
        duration = librosa.get_duration(y=y, sr=sr)

        # ── Energy ────────────────────────────────────────────────
        rms          = librosa.feature.rms(y=y)[0]
        energy_mean  = float(np.mean(rms))
        energy_std   = float(np.std(rms))
        energy_level = _classify_energy(energy_mean)

        # ── Pitch / Tone ───────────────────────────────────────────
        try:
            f0, voiced_flag, _ = librosa.pyin(
                y,
                fmin=librosa.note_to_hz("C2"),
                fmax=librosa.note_to_hz("C7"),
                sr=sr,
            )
            voiced_f0 = f0[voiced_flag] if voiced_flag is not None else np.array([])
            voiced_f0 = voiced_f0[~np.isnan(voiced_f0)]  # drop NaN values
        except Exception:
            voiced_f0 = np.array([])

        pitch_mean = float(np.mean(voiced_f0))  if len(voiced_f0) > 0 else 0.0
        pitch_std  = float(np.std(voiced_f0))   if len(voiced_f0) > 0 else 0.0
        pitch_min  = float(np.min(voiced_f0))   if len(voiced_f0) > 0 else 0.0
        pitch_max  = float(np.max(voiced_f0))   if len(voiced_f0) > 0 else 0.0
        tone_label = _classify_tone(pitch_mean)
        tone_style = _classify_tone_style(pitch_std, pitch_mean)

        # ── Rhythm / Tempo ─────────────────────────────────────────
        # librosa ≥0.10 returns tempo as a 1-element numpy array; older as float
        try:
            tempo_raw, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
            tempo = float(np.atleast_1d(tempo_raw)[0])   # safe for both versions
            beat_times = librosa.frames_to_time(beat_frames, sr=sr)
        except Exception:
            tempo, beat_times = 0.0, np.array([])

        beat_regularity = _compute_beat_regularity(beat_times)
        speech_rate     = _estimate_speech_rate(y, sr)
        rhythm_label    = _classify_rhythm(tempo, speech_rate)

        # ── Spectral ───────────────────────────────────────────────
        spec_centroid = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
        spec_rolloff  = librosa.feature.spectral_rolloff(y=y, sr=sr)[0]
        zcr           = librosa.feature.zero_crossing_rate(y)[0]

        # ── MFCCs ──────────────────────────────────────────────────
        mfccs      = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
        mfcc_means = [float(np.mean(m)) for m in mfccs]

        # ── Style summary ──────────────────────────────────────────
        style_summary = _generate_style_summary(
            tone_label, tone_style, energy_level, rhythm_label,
            pitch_mean, speech_rate,
        )

        return {
            "duration_seconds": round(duration, 2),
            "energy": {
                "level":    energy_level,
                "mean_rms": round(energy_mean, 6),
                "std_rms":  round(energy_std,  6),
                "label":    energy_level,
            },
            "tone": {
                "label": tone_label,
                "style": tone_style,
                "pitch_hz": {
                    "mean": round(pitch_mean, 2),
                    "std":  round(pitch_std,  2),
                    "min":  round(pitch_min,  2),
                    "max":  round(pitch_max,  2),
                },
            },
            "rhythm": {
                "tempo_bpm":              round(tempo,        1),
                "speech_rate_syl_per_sec": round(speech_rate, 2),
                "beat_regularity":        round(beat_regularity, 3),
                "label":                  rhythm_label,
            },
            "spectral": {
                "centroid_mean_hz":   round(float(np.mean(spec_centroid)), 2),
                "rolloff_mean_hz":    round(float(np.mean(spec_rolloff)),  2),
                "zero_crossing_rate": round(float(np.mean(zcr)),          4),
            },
            "voice_fingerprint": {
                "mfcc_means": [round(v, 3) for v in mfcc_means],
            },
            "style_summary":             style_summary,
            "recommended_caption_style": _recommend_caption_style(energy_level, rhythm_label),
            "recommended_avatar_tone":   _recommend_avatar_tone(tone_style, energy_level),
        }

    finally:
        # Clean up temp WAV if we created one
        if converted and audio_path != file_path and os.path.isfile(audio_path):
            try:
                os.remove(audio_path)
            except OSError:
                pass


# ── Classifiers ────────────────────────────────────────────────────────────────

def _classify_energy(rms_mean: float) -> str:
    if rms_mean < 0.01:  return "low"
    if rms_mean < 0.05:  return "medium"
    if rms_mean < 0.12:  return "high"
    return "very_high"


def _classify_tone(pitch_hz: float) -> str:
    if pitch_hz == 0:    return "unknown"
    if pitch_hz < 120:   return "bass"
    if pitch_hz < 180:   return "baritone"
    if pitch_hz < 250:   return "tenor_alto"
    if pitch_hz < 350:   return "soprano"
    return "high_soprano"


def _classify_tone_style(pitch_std: float, pitch_mean: float) -> str:
    if pitch_mean == 0:  return "unknown"
    ratio = pitch_std / pitch_mean
    if ratio < 0.10:     return "monotone"
    if ratio < 0.25:     return "calm"
    if ratio < 0.45:     return "expressive"
    return "dynamic"


def _classify_rhythm(tempo: float, speech_rate: float) -> str:
    if speech_rate < 2.5: return "slow_deliberate"
    if speech_rate < 4.0: return "measured"
    if speech_rate < 5.5: return "conversational"
    if speech_rate < 7.0: return "fast_paced"
    return "rapid"


def _compute_beat_regularity(beat_times: np.ndarray) -> float:
    if len(beat_times) < 2: return 0.0
    intervals = np.diff(beat_times)
    mean_iv = np.mean(intervals)
    if mean_iv == 0: return 0.0
    return float(max(0.0, 1.0 - np.std(intervals) / mean_iv))


def _estimate_speech_rate(y: np.ndarray, sr: int) -> float:
    """Estimate syllables/sec via onset detection."""
    try:
        onsets   = librosa.onset.onset_detect(y=y, sr=sr, units="time")
        duration = librosa.get_duration(y=y, sr=sr)
        return len(onsets) / duration if duration > 0 else 0.0
    except Exception:
        return 0.0


def _generate_style_summary(
    tone: str, tone_style: str, energy: str,
    rhythm: str, pitch_hz: float, speech_rate: float,
) -> str:
    summaries = {
        ("expressive", "high"):     "Energetic & expressive — great for motivational or tutorial content.",
        ("dynamic",    "high"):     "Highly dynamic, passionate delivery — perfect for storytelling or sales.",
        ("dynamic",    "very_high"):"Intense, high-energy speaker — ideal for hype or announcement videos.",
        ("calm",       "medium"):   "Calm, composed narrator — well-suited for educational or explainer videos.",
        ("monotone",   "low"):      "Soft monotone delivery — suits meditative, ASMR, or ambient content.",
        ("calm",       "low"):      "Gentle, soothing voice — ideal for wellness or bedtime story content.",
        ("expressive", "medium"):   "Clear, expressive voice — perfect for podcast-style or interview content.",
    }
    key = (tone_style, energy)
    return summaries.get(
        key,
        f"{tone_style.replace('_',' ').title()} voice with {energy} energy "
        f"at ~{round(speech_rate, 1)} syllables/sec. Best for structured video content.",
    )


def _recommend_caption_style(energy: str, rhythm: str) -> str:
    if energy in ("high", "very_high"):            return "bold_animated"
    if rhythm in ("slow_deliberate", "measured"):  return "subtitle_style"
    return "dynamic_word"


def _recommend_avatar_tone(tone_style: str, energy: str) -> str:
    mapping = {
        ("dynamic",    "very_high"): "excited",
        ("dynamic",    "high"):      "enthusiastic",
        ("expressive", "high"):      "friendly",
        ("expressive", "medium"):    "professional",
        ("calm",       "medium"):    "calm",
        ("calm",       "low"):       "soothing",
        ("monotone",   "low"):       "neutral",
    }
    return mapping.get((tone_style, energy), "professional")

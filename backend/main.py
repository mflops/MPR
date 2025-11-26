from fastapi import FastAPI
from pydantic import BaseModel
import subprocess
import tempfile
import os
import numpy as np
import librosa
import json
from joblib import load
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load ML components
scaler = load("models/scaler.joblib")
pca = load("models/pca.joblib")
kmeans = load("models/kmeans_model.joblib")

# Mood map based on cluster analysis and user testing
# Cluster characteristics analyzed: tempo, energy (RMS), spectral centroid, zero crossing rate
# Updated based on user feedback: Cluster 4 consistently classifies sad songs
mood_map = {
    0: "Calm & Peaceful",           # Medium tempo (124 BPM), medium energy, low frequencies
    1: "Bright & Reflective",       # Medium tempo (124 BPM), low energy, very high frequencies
    2: "Energetic & Upbeat",        # Slower tempo (117 BPM), high energy, mid frequencies
    3: "Relaxed & Chill",           # Medium tempo (124 BPM), low energy, low-mid frequencies
    4: "Melancholic & Emotional",   # Slower tempo (115 BPM), medium energy, mid frequencies - USER TESTED: Sad songs go here
    5: "Intense & Powerful",        # Slower tempo (116 BPM), high energy, high frequencies
    6: "Upbeat & Soft",             # Fast tempo (144 BPM), low energy, low frequencies
    7: "Tense & Dramatic"           # Medium-fast tempo (131 BPM), low energy, mid-high frequencies
}

# Request body
class AnalyzeRequest(BaseModel):
    url: str


# ---------- Feature extraction ----------
def extract_audio_features(path):
    y, sr = librosa.load(path, mono=True, sr=None)
    duration = len(y) / sr  # Duration in seconds
    y, _ = librosa.effects.trim(y)

    # All features MUST be scalars
    rms = float(np.mean(librosa.feature.rms(y=y)))
    zcr = float(np.mean(librosa.feature.zero_crossing_rate(y=y)))
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)

    centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
    bandwidth = float(np.mean(librosa.feature.spectral_bandwidth(y=y, sr=sr)))
    rolloff = float(np.mean(librosa.feature.spectral_rolloff(y=y, sr=sr)))

    contrast = librosa.feature.spectral_contrast(y=y, sr=sr)
    contrast = float(np.mean(contrast))  # <- FIXED

    # MFCCs
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfcc1 = float(np.mean(mfccs[0]))
    mfcc2 = float(np.mean(mfccs[1]))
    mfcc3 = float(np.mean(mfccs[2]))

    # Return both array for model and dict for API response
    feature_array = np.array([
        rms,
        zcr,
        float(tempo),
        centroid,
        bandwidth,
        rolloff,
        contrast,
        mfcc1,
        mfcc2,
        mfcc3
    ], dtype=float)
    
    feature_dict = {
        "rms": rms,
        "zcr": zcr,
        "tempo": float(tempo),
        "centroid": centroid,
        "bandwidth": bandwidth,
        "rolloff": rolloff,
        "contrast": contrast,
        "mfcc1": mfcc1,
        "mfcc2": mfcc2,
        "mfcc3": mfcc3,
        "duration": duration
    }
    
    return feature_array, feature_dict


# ---------- Get YouTube metadata ----------
def get_youtube_metadata(url):
    """Extract metadata from YouTube URL using yt-dlp"""
    cmd = [
        "yt-dlp",
        "--dump-single-json",
        "--no-playlist",
        url,
    ]
    
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        return None
    
    try:
        data = json.loads(result.stdout)
        return {
            "title": data.get("title", "Unknown Title"),
            "duration": data.get("duration", 0),
            "uploader": data.get("uploader", "Unknown Artist"),
            "thumbnail": data.get("thumbnail", ""),
        }
    except:
        return None


# ---------- Audio downloader ----------
def download_audio(url, out_dir):
    output_path = os.path.join(out_dir, "audio.%(ext)s")
    cmd = [
        "yt-dlp",
        "-f", "bestaudio",
        "-x",
        "--audio-format", "wav",
        "-o", output_path,
        url,
    ]

    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print(result.stderr)
        return None

    for f in os.listdir(out_dir):
        if f.endswith(".wav"):
            return os.path.join(out_dir, f)

    return None


# ---------- API Endpoint ----------
@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    url = req.url

    # Get YouTube metadata first
    metadata = get_youtube_metadata(url)
    
    with tempfile.TemporaryDirectory() as tmpdir:
        wav_path = download_audio(url, tmpdir)

        if wav_path is None:
            return {"error": "Could not download audio"}

        features_array, features_dict = extract_audio_features(wav_path)

    # Preprocess: scale → PCA → KMeans
    X_scaled = scaler.transform([features_array])
    X_pca = pca.transform(X_scaled)
    cluster = int(kmeans.predict(X_pca)[0])

    # Build response
    response = {
        "cluster": cluster,
        "mood": mood_map.get(cluster, "Unknown Mood"),
        "audio_features": features_dict
    }
    
    # Add metadata if available
    if metadata:
        response["metadata"] = metadata
    
    return response

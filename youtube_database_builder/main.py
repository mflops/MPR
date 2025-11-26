import os
import csv
import subprocess
import tempfile
import librosa
import numpy as np
import json


# ===============================================
# 1. EXTRACT URLS FROM PLAYLIST
# ===============================================
def get_playlist_urls(playlist_url):
    print("\nFetching playlist info...")
    cmd = [
        "yt-dlp",
        "--flat-playlist",
        "--dump-single-json",
        playlist_url
    ]

    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print("Error fetching playlist:", result.stderr)
        return []

    data = json.loads(result.stdout)

    urls = []
    for entry in data.get("entries", []):
        if "id" in entry:
            urls.append(f"https://www.youtube.com/watch?v={entry['id']}")

    print(f"Found {len(urls)} videos in playlist.")
    return urls


# ===============================================
# 2. DOWNLOAD YOUTUBE AUDIO AS WAV
# ===============================================
def download_audio(url, out_dir):
    output_path = os.path.join(out_dir, "audio.%(ext)s")
    cmd = [
        "yt-dlp",
        "-f", "bestaudio",
        "-x",
        "--audio-format", "wav",
        "-o", output_path,
        url
    ]

    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print("Error downloading:", result.stderr)
        return None

    for f in os.listdir(out_dir):
        if f.endswith(".wav"):
            return os.path.join(out_dir, f)

    return None


# ===============================================
# 3. EXTRACT AUDIO FEATURES (librosa)
# ===============================================
def extract_audio_features(path):
    y, sr = librosa.load(path, mono=True, sr=None)
    y, _ = librosa.effects.trim(y)

    rms = float(np.mean(librosa.feature.rms(y=y)))
    zcr = float(np.mean(librosa.feature.zero_crossing_rate(y=y)))
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)

    centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
    bandwidth = float(np.mean(librosa.feature.spectral_bandwidth(y=y, sr=sr)))
    rolloff = float(np.mean(librosa.feature.spectral_rolloff(y=y, sr=sr)))
    contrast = float(np.mean(librosa.feature.spectral_contrast(y=y, sr=sr)))

    # FIXED MFCC CODE
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfcc1 = float(np.mean(mfccs[0]))
    mfcc2 = float(np.mean(mfccs[1]))
    mfcc3 = float(np.mean(mfccs[2]))

    return {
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
    }


# ===============================================
# 4. LOAD EXISTING CSV URLS TO AVOID DUPLICATES
# ===============================================
def load_existing_urls(csv_path):
    if not os.path.isfile(csv_path):
        return set()

    existing_urls = set()
    with open(csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            existing_urls.add(row["url"])

    return existing_urls


# ===============================================
# 5. MAIN PIPELINE — PLAYLIST → FEATURES → CSV
# ===============================================
def process_playlist(playlist_url, csv_path="audio_features_dataset.csv"):
    urls = get_playlist_urls(playlist_url)
    if not urls:
        print("No URLs found. Exiting.")
        return

    # Load previously processed URLs
    already_done = load_existing_urls(csv_path)
    print(f"Already processed: {len(already_done)} songs")

    seen_in_this_run = set()  # avoid duplicates inside playlist

    for idx, url in enumerate(urls, start=1):
        print(f"\n[{idx}/{len(urls)}] Processing → {url}")

        # SKIP DUPLICATES
        if url in already_done:
            print("Skipping (already in CSV).")
            continue
        if url in seen_in_this_run:
            print("Skipping duplicate in same playlist.")
            continue

        seen_in_this_run.add(url)

        with tempfile.TemporaryDirectory() as tmpdir:
            wav_path = download_audio(url, tmpdir)
            if wav_path is None:
                print("Skipping… download failed.")
                continue

            try:
                feats = extract_audio_features(wav_path)
            except Exception as e:
                print("Error extracting features:", e)
                continue

            feats["url"] = url

            # Append row to CSV
            file_exists = os.path.isfile(csv_path)
            with open(csv_path, "a", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=feats.keys())
                if not file_exists:
                    writer.writeheader()
                writer.writerow(feats)

            print(f"→ Added to {csv_path}")


# ===============================================
# 6. RUN SCRIPT
# ===============================================
if __name__ == "__main__":
    playlist_url = input("Paste YouTube playlist URL: ").strip()
    process_playlist(playlist_url)
    print("\nDONE! Dataset saved as: audio_features_dataset.csv")

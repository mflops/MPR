import { FiSearch } from "react-icons/fi";
import { useState } from "react";
export default function Home() {
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const analyzeSong = async () => {
    if (!search.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setResult(null);
    
    try {
      const res = await fetch("http://localhost:8000/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: search }),
      });

      const data = await res.json();
      
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError("Failed to analyze song. Please try again.");
      console.error("Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e) => {
    if (e.key === "Enter") {
      analyzeSong();
    }
  };

  const handleNewSearch = () => {
    setResult(null);
    setError(null);
    setSearch("");
  };
  // Loading/Analyzing Page
  if (isLoading) {
    return (
      <>
        <div className="flex flex-col w-dvw h-dvh bg-gradient-to-br from-[#0a0a0a] via-[#1a1a1a] to-[#212121]">
          <div className="bg-gradient-to-r from-[#1a1a1a] to-[#212121] border-b border-[#2a2a2a] w-full h-20 sm:h-28 flex items-center px-4 sm:px-8 navbar justify-center z-20 shadow-lg">
            <h1 className="bg-gradient-to-r from-[#1db954] to-[#1ed760] bg-clip-text text-transparent font-bold text-2xl sm:text-3xl md:text-4xl p-2">Vibeify</h1>
          </div>

          <div className="h-full flex flex-col items-center justify-center gap-6 sm:gap-8 relative px-4">
            <div className="flex flex-col items-center gap-4 sm:gap-6">
              <div className="relative">
                <div className="w-16 h-16 sm:w-20 sm:h-20 border-4 border-[#1db954]/20 border-t-[#1db954] rounded-full animate-spin shadow-lg shadow-[#1db954]/20"></div>
              </div>
              <div className="text-center">
                <h2 className="bg-gradient-to-r from-white to-[#b3b3b3] bg-clip-text text-transparent text-2xl sm:text-3xl font-semibold mb-2">Analyzing</h2>
                <p className="text-[#b3b3b3] text-base sm:text-lg px-4">
                  Processing audio features and extracting mood data
                </p>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Helper function to format duration
  const formatDuration = (seconds) => {
    if (!seconds) return "Unknown";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Helper function to normalize values for visualization (0-100)
  const normalizeValue = (value, min, max) => {
    if (max === min) return 50;
    return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  };

  // Results Page
  if (result) {
    const features = result.audio_features || {};
    const metadata = result.metadata || {};
    
    // Normalize features for visualization
    const normalizedFeatures = {
      tempo: normalizeValue(features.tempo || 0, 60, 200),
      energy: normalizeValue((features.rms || 0) * 100, 0, 50),
      brightness: normalizeValue((features.centroid || 0) / 50, 0, 100),
      complexity: normalizeValue((features.zcr || 0) * 1000, 0, 150),
    };

    // Color palette for different features
    const featureColors = {
      tempo: { bg: 'from-[#ff6b6b] to-[#ee5a6f]', text: 'text-[#ff6b6b]', border: 'border-[#ff6b6b]/30' },
      energy: { bg: 'from-[#4ecdc4] to-[#44a08d]', text: 'text-[#4ecdc4]', border: 'border-[#4ecdc4]/30' },
      brightness: { bg: 'from-[#ffe66d] to-[#ffd93d]', text: 'text-[#ffe66d]', border: 'border-[#ffe66d]/30' },
      complexity: { bg: 'from-[#a8e6cf] to-[#88d8a3]', text: 'text-[#a8e6cf]', border: 'border-[#a8e6cf]/30' },
    };

    return (
      <>
        <div className="flex flex-col w-dvw h-dvh bg-gradient-to-br from-[#0a0a0a] via-[#1a1a1a] to-[#212121]">
          <div className="bg-gradient-to-r from-[#1a1a1a] to-[#212121] border-b border-[#2a2a2a] w-full h-20 sm:h-28 flex items-center px-4 sm:px-8 navbar justify-center z-20 shadow-lg">
            <h1 className="bg-gradient-to-r from-[#1db954] to-[#1ed760] bg-clip-text text-transparent font-bold text-2xl sm:text-3xl md:text-4xl p-2">Vibeify</h1>
          </div>

          <div className="h-full flex flex-col items-center gap-6 sm:gap-8 relative overflow-y-auto py-6 sm:py-12">
            <div className="flex flex-col items-center gap-6 sm:gap-8 max-w-4xl w-full px-4 sm:px-6 md:px-8">
              {/* Song Info */}
              {metadata.title && (
                <div className="text-center mb-2 sm:mb-4 w-full">
                  <h2 className="bg-gradient-to-r from-white via-[#e0e0e0] to-white bg-clip-text text-transparent text-xl sm:text-2xl md:text-3xl font-bold mb-2 wrap-break-word">{metadata.title}</h2>
                  {metadata.uploader && (
                    <p className="text-[#b3b3b3] text-base sm:text-lg md:text-xl">{metadata.uploader}</p>
                  )}
                  {metadata.duration && (
                    <p className="text-[#888] text-xs sm:text-sm mt-2">Duration: {formatDuration(metadata.duration)}</p>
                  )}
                </div>
              )}

              {/* Mood Card */}
              <div className="bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-sm rounded-xl sm:rounded-2xl p-6 sm:p-8 w-full border border-[#1db954]/40 shadow-xl shadow-[#1db954]/10">
                <div className="flex flex-col gap-4 sm:gap-6">
                  <div className="text-center">
                    <p className="text-[#888] text-xs sm:text-sm mb-3 uppercase tracking-wider font-semibold">Detected Mood</p>
                    <h3 className="bg-gradient-to-r from-[#1db954] via-[#1ed760] to-[#1db954] bg-clip-text text-transparent text-2xl sm:text-3xl md:text-4xl font-bold wrap-break-word animate-pulse">{result.mood}</h3>
                    <p className="text-[#666] text-xs sm:text-sm mt-3">Cluster ID: <span className="text-[#1db954] font-semibold">{result.cluster}</span></p>
                  </div>
                </div>
              </div>

              {/* Audio Features */}
              {features.tempo && (
                <div className="bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-sm rounded-xl sm:rounded-2xl p-6 sm:p-8 w-full border border-[#333]/50 shadow-xl">
                  <h3 className="bg-gradient-to-r from-white to-[#b3b3b3] bg-clip-text text-transparent text-xl sm:text-2xl font-bold mb-4 sm:mb-6">Audio Features</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    {/* Tempo */}
                    <div className="p-4 rounded-lg bg-gradient-to-br from-[#ff6b6b]/10 to-[#ee5a6f]/5 border border-[#ff6b6b]/20">
                      <div className="flex justify-between mb-2">
                        <span className="text-[#ff6b6b] text-sm sm:text-base font-medium">Tempo</span>
                        <span className="text-white font-semibold text-sm sm:text-base">{Math.round(features.tempo)} BPM</span>
                      </div>
                      <div className="w-full bg-[#0a0a0a] rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-[#ff6b6b] to-[#ee5a6f] h-3 rounded-full transition-all duration-500 shadow-lg shadow-[#ff6b6b]/30"
                          style={{ width: `${normalizedFeatures.tempo}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Energy */}
                    <div className="p-4 rounded-lg bg-gradient-to-br from-[#4ecdc4]/10 to-[#44a08d]/5 border border-[#4ecdc4]/20">
                      <div className="flex justify-between mb-2">
                        <span className="text-[#4ecdc4] text-sm sm:text-base font-medium">Energy</span>
                        <span className="text-white font-semibold text-sm sm:text-base">{(features.rms * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-[#0a0a0a] rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-[#4ecdc4] to-[#44a08d] h-3 rounded-full transition-all duration-500 shadow-lg shadow-[#4ecdc4]/30"
                          style={{ width: `${normalizedFeatures.energy}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Spectral Centroid (Brightness) */}
                    <div className="p-4 rounded-lg bg-gradient-to-br from-[#ffe66d]/10 to-[#ffd93d]/5 border border-[#ffe66d]/20">
                      <div className="flex justify-between mb-2">
                        <span className="text-[#ffe66d] text-sm sm:text-base font-medium">Brightness</span>
                        <span className="text-white font-semibold text-sm sm:text-base">{Math.round(features.centroid)} Hz</span>
                      </div>
                      <div className="w-full bg-[#0a0a0a] rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-[#ffe66d] to-[#ffd93d] h-3 rounded-full transition-all duration-500 shadow-lg shadow-[#ffe66d]/30"
                          style={{ width: `${normalizedFeatures.brightness}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Zero Crossing Rate (Complexity) */}
                    <div className="p-4 rounded-lg bg-gradient-to-br from-[#a8e6cf]/10 to-[#88d8a3]/5 border border-[#a8e6cf]/20">
                      <div className="flex justify-between mb-2">
                        <span className="text-[#a8e6cf] text-sm sm:text-base font-medium">Complexity</span>
                        <span className="text-white font-semibold text-sm sm:text-base">{(features.zcr * 1000).toFixed(2)}</span>
                      </div>
                      <div className="w-full bg-[#0a0a0a] rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-[#a8e6cf] to-[#88d8a3] h-3 rounded-full transition-all duration-500 shadow-lg shadow-[#a8e6cf]/30"
                          style={{ width: `${normalizedFeatures.complexity}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Additional Stats */}
                  <div className="mt-6 pt-6 border-t border-[#333] grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div className="text-center p-3 rounded-lg bg-[#0a0a0a]/50">
                      <p className="text-[#888] text-xs sm:text-sm mb-1">Bandwidth</p>
                      <p className="text-white font-semibold text-sm sm:text-base">{Math.round(features.bandwidth || 0)} Hz</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-[#0a0a0a]/50">
                      <p className="text-[#888] text-xs sm:text-sm mb-1">Rolloff</p>
                      <p className="text-white font-semibold text-sm sm:text-base">{Math.round(features.rolloff || 0)} Hz</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-[#0a0a0a]/50">
                      <p className="text-[#888] text-xs sm:text-sm mb-1">Contrast</p>
                      <p className="text-white font-semibold text-sm sm:text-base">{features.contrast?.toFixed(2) || 'N/A'}</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-[#0a0a0a]/50">
                      <p className="text-[#888] text-xs sm:text-sm mb-1">Duration</p>
                      <p className="text-white font-semibold text-sm sm:text-base">{formatDuration(features.duration)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Feature Comparison Chart */}
              {features.tempo && (
                <div className="bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-sm rounded-xl sm:rounded-2xl p-6 sm:p-8 w-full border border-[#333]/50 shadow-xl">
                  <h3 className="bg-gradient-to-r from-white to-[#b3b3b3] bg-clip-text text-transparent text-xl sm:text-2xl font-bold mb-4 sm:mb-6">Feature Comparison</h3>
                  <div className="space-y-3 sm:space-y-4">
                    {[
                      { label: 'Tempo', value: normalizedFeatures.tempo, gradient: 'from-[#ff6b6b] to-[#ee5a6f]', shadow: 'shadow-[#ff6b6b]/30' },
                      { label: 'Energy', value: normalizedFeatures.energy, gradient: 'from-[#4ecdc4] to-[#44a08d]', shadow: 'shadow-[#4ecdc4]/30' },
                      { label: 'Brightness', value: normalizedFeatures.brightness, gradient: 'from-[#ffe66d] to-[#ffd93d]', shadow: 'shadow-[#ffe66d]/30' },
                      { label: 'Complexity', value: normalizedFeatures.complexity, gradient: 'from-[#a8e6cf] to-[#88d8a3]', shadow: 'shadow-[#a8e6cf]/30' },
                    ].map((feature, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between mb-1">
                          <span className="text-[#b3b3b3] text-xs sm:text-sm font-medium">{feature.label}</span>
                          <span className="text-white text-xs sm:text-sm font-semibold">{Math.round(feature.value)}%</span>
                        </div>
                        <div className="w-full bg-[#0a0a0a] rounded-full h-3 sm:h-4 overflow-hidden">
                          <div 
                            className={`h-3 sm:h-4 rounded-full transition-all duration-700 ease-out bg-gradient-to-r ${feature.gradient} shadow-lg ${feature.shadow}`}
                            style={{ width: `${feature.value}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={handleNewSearch}
                className="mt-2 sm:mt-4 px-6 sm:px-8 py-2.5 sm:py-3 bg-gradient-to-r from-[#1db954] to-[#1ed760] hover:from-[#1ed760] hover:to-[#1db954] text-white font-semibold text-sm sm:text-base rounded-full transition-all duration-300 w-full sm:w-auto shadow-lg shadow-[#1db954]/30 hover:shadow-[#1db954]/50 transform hover:scale-105"
              >
                Analyze Another Song
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Error State
  if (error) {
    return (
      <>
        <div className="flex flex-col w-dvw h-dvh bg-gradient-to-br from-[#0a0a0a] via-[#1a1a1a] to-[#212121]">
          <div className="bg-gradient-to-r from-[#1a1a1a] to-[#212121] border-b border-[#2a2a2a] w-full h-20 sm:h-28 flex items-center px-4 sm:px-8 navbar justify-center z-20 shadow-lg">
            <h1 className="bg-gradient-to-r from-[#1db954] to-[#1ed760] bg-clip-text text-transparent font-bold text-2xl sm:text-3xl md:text-4xl p-2">Vibeify</h1>
          </div>

          <div className="h-full flex flex-col items-center justify-center gap-6 sm:gap-8 relative px-4">
            <div className="flex flex-col items-center gap-4 sm:gap-6 max-w-xl w-full">
              <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] border border-red-500/30 shadow-xl">
                <h2 className="bg-gradient-to-r from-red-400 to-red-500 bg-clip-text text-transparent text-2xl sm:text-3xl font-semibold mb-2">Error</h2>
                <p className="text-[#b3b3b3] text-base sm:text-lg wrap-break-word">{error}</p>
              </div>
              <button
                onClick={handleNewSearch}
                className="mt-2 sm:mt-4 px-6 sm:px-8 py-2.5 sm:py-3 bg-gradient-to-r from-[#1db954] to-[#1ed760] hover:from-[#1ed760] hover:to-[#1db954] text-white font-semibold text-sm sm:text-base rounded-full transition-all duration-300 w-full sm:w-auto shadow-lg shadow-[#1db954]/30 hover:shadow-[#1db954]/50 transform hover:scale-105"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Default Search Page
  return (
    <>
      <div className="flex flex-col w-dvw h-dvh bg-gradient-to-br from-[#0a0a0a] via-[#1a1a1a] to-[#212121]">
        <div className="bg-gradient-to-r from-[#1a1a1a] to-[#212121] border-b border-[#2a2a2a] w-full h-20 sm:h-28 flex items-center px-4 sm:px-8 navbar justify-center z-20 shadow-lg">
          <h1 className="bg-gradient-to-r from-[#1db954] to-[#1ed760] bg-clip-text text-transparent font-bold text-2xl sm:text-3xl md:text-4xl p-2">Vibeify</h1>
        </div>

        <div className="h-full flex flex-col items-center justify-center gap-6 sm:gap-8 relative px-4">
          <div className="search w-full max-w-2xl h-14 sm:h-16 bg-gradient-to-r from-[#1a1a1a] to-[#2a2a2a] rounded-full flex justify-between items-center px-4 sm:px-6 md:px-8 focus-within:ring-2 focus-within:ring-[#1db954]/50 focus-within:shadow-lg focus-within:shadow-[#1db954]/20 transition-all duration-300 z-30 border border-[#333]/50 shadow-xl">
            <input
              className="text-[#ffffff] text-base sm:text-lg md:text-xl placeholder:text-[#666] outline-none w-full bg-transparent"
              placeholder="Enter YouTube URL . . ."
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={handleSearch}
              value={search}
            />
            <FiSearch 
              color="#1db954" 
              size={"1.6em"} 
              className="cursor-pointer hover:text-[#1ed760] transition-colors shrink-0"
              onClick={analyzeSong}
            />
          </div>
          <div className="z-30 px-4">
            <h3 className="bg-gradient-to-r from-[#b3b3b3] via-white to-[#b3b3b3] bg-clip-text text-transparent text-base sm:text-lg md:text-xl lg:text-2xl max-w-2xl text-center font-medium">
              Discover the mood behind India's favourite songs. Search to
              explore tempo, energy and emotion with real data.
            </h3>
          </div>
        </div>
      </div>
    </>
  );
}

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { ActivityIndicator, AppState, View } from "react-native";
import { WebView } from "react-native-webview";

type VideoPlayerProps = {
  libraryId?: string;
  videoId?: string;
  onProgress?: (progress: number) => void;
  defaultQuality?: number; // e.g., 1080, 720, 480, 360
};

export type VideoRange = { start: number; end: number };
export type VideoTextTrack = {
  label?: string;
  language?: string;
  kind?: string;
  mode?: string;
};

export type QualityLevel = {
  height: number;
  width: number;
  bitrate: number;
  label: string; // e.g., "1080p", "720p", "480p"
};

export type VideoInfo = {
  currentTimeSeconds: number;
  currentTimeFormatted: string;
  durationSeconds: number;
  durationFormatted: string;
  progress: number; // 0..1

  paused: boolean;
  ended: boolean;
  seeking: boolean;
  volume: number; // 0..1
  muted: boolean;
  playbackRate: number;
  readyState: number;
  networkState: number;
  videoWidth: number;
  videoHeight: number;
  currentSrc?: string;

  buffered: VideoRange[];
  played: VideoRange[];
  seekable: VideoRange[];

  textTracks: VideoTextTrack[];

  isGradientVisible?: boolean;
  
  // Quality information
  currentQuality?: QualityLevel;
  availableQualities?: QualityLevel[];
  autoQualityEnabled?: boolean;
  
  // Speed information
  currentSpeed: number;
  availableSpeeds: number[];
  
  // Dominant color information
  dominantColor?: {
    rgb: string; // "rgb(255, 0, 0)"
    hex: string; // "#FF0000"
    count: number; // Number of pixels with this color
  };
};

export type VideoPlayerHandle = {
  play: () => void;
  pause: () => void;
  seek: (seekPercent: number) => void;
  getVideoInfo: () => Promise<VideoInfo>;
  getProgress?: () => Promise<number>;
  setQuality: (height: number) => void; // Set quality by height (e.g., 1080, 720, 480)
  setAutoQuality: (enabled: boolean) => void; // Enable/disable auto quality
  getAvailableQualities: () => Promise<QualityLevel[]>; // Get available quality levels
  setPlaybackRate: (rate: number) => void; // Set playback speed (e.g., 0.5, 1, 1.5, 2)
};

const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  (
    {
      libraryId = "517297",
      videoId = "3acce3a8-bc1b-48d4-ab55-c259ad9e8058",
      onProgress,
      defaultQuality,
    },
    ref
  ) => {
    const webViewRef = useRef<WebView | null>(null);
    const pendingRef = useRef<
      Record<
        string,
        { resolve: (v: any) => void; reject: (e?: any) => void; timeout: any }
      >
    >({});
    const [reloadKey, setReloadKey] = React.useState(0);
    const [hasError, setHasError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const retryCountRef = useRef(0);
    const currentQualityRef = useRef<number | null>(defaultQuality || null);
    const autoQualityRef = useRef<boolean>(true);

    const buildEmbedUrl = () => {
      // Validate videoId before building URL
      if (!videoId || videoId.trim() === '') {
        console.warn('VideoPlayer: videoId is required');
        return null;
      }
      
      let url = `https://video.bunnycdn.com/embed/${libraryId}/${videoId}?autoplay=false&muted=false&controls=false`;
      
      // Add cache buster for reload
      url += `&t=${reloadKey}`;
      
      return url;
    };

    const embedUrl = buildEmbedUrl();
    
    // Reset error state when videoId or libraryId changes
    useEffect(() => {
      setHasError(false);
      setIsLoading(true);
    }, [videoId, libraryId]);

    const injectedBefore = `
      (function() {
        try {
          if (window && window.HTMLVideoElement) {
            HTMLVideoElement.prototype.webkitEnterFullscreen = function() {};
            HTMLVideoElement.prototype.webkitEnterFullScreen = function() {};
            Object.defineProperty(HTMLVideoElement.prototype, 'webkitSupportsFullscreen', { get: function() { return false; }, configurable: true });
          }
          // Hide any error pages, error messages, and gradients early
          document.addEventListener('DOMContentLoaded', function() {
            try {
              const body = document.body;
              if (body) {
                body.style.backgroundColor = '#000000';
                body.style.color = '#000000';
                // Remove gradients selectively without affecting video
                const style = document.createElement('style');
                style.textContent = \`
                  [class*="gradient"]:not([class*="player"]):not([class*="container"]),
                  [class*="Gradient"]:not([class*="player"]):not([class*="container"]),
                  [class*="overlay"]:not([class*="player"]):not([class*="container"]):not(video),
                  [class*="Overlay"]:not([class*="player"]):not([class*="container"]):not(video) {
                    background-image: none !important;
                    background: transparent !important;
                  }
                \`;
                document.head.appendChild(style);
              }
            } catch(e) {}
          });
        } catch (e) {}
      })();
      true;
    `;

    const injectedAfter = `
      (function(){
        try {
          // Immediately hide any error pages, error messages, and gradients
          (function hideErrorsAndGradients() {
            try {
              document.body.style.backgroundColor = '#000000';
              const style = document.createElement('style');
              style.textContent = \`
                /* Remove gradients selectively without affecting video player */
                [class*="gradient"]:not([class*="player"]):not([class*="container"]):not(video),
                [class*="Gradient"]:not([class*="player"]):not([class*="container"]):not(video),
                [class*="overlay"]:not([class*="player"]):not([class*="container"]):not(video),
                [class*="Overlay"]:not([class*="player"]):not([class*="container"]):not(video) {
                  background-image: none !important;
                  background: transparent !important;
                }
                /* Hide default player controls */
                .plyr__controls,
                .vjs-control-bar,
                [class*="control-bar"]:not([class*="player"]) {
                  display: none !important;
                  visibility: hidden !important;
                  opacity: 0 !important;
                }
              \`;
              if (document.head) document.head.appendChild(style);
              
              // Hide common error elements only
              const errorSelectors = ['[class*="error"]', '[id*="error"]', '[class*="Error"]', '[id*="Error"]'];
              errorSelectors.forEach(selector => {
                try {
                  const elements = document.querySelectorAll(selector);
                  elements.forEach(el => {
                    if (el && el.tagName !== 'VIDEO') {
                      el.style.display = 'none';
                      el.style.visibility = 'hidden';
                      el.style.opacity = '0';
                    }
                  });
                } catch(e) {}
              });
            } catch(e) {}
          })();
          
          // Pause video when the page loses visibility/focus (prevents background audio)
          try {
            const pauseIfPlaying = () => {
              try { const v = document.querySelector('video'); if (v && !v.paused) v.pause(); } catch(e){}
            };
            document.addEventListener('visibilitychange', function(){ if (document.hidden) pauseIfPlaying(); });
            window.addEventListener('blur', pauseIfPlaying);
            window.addEventListener('pagehide', pauseIfPlaying);
          } catch(e) {}

          const post = (obj) => {
            try { window.ReactNativeWebView.postMessage(JSON.stringify(obj)); } catch(e) {}
          };

          const detectControlsVisibility = () => {
            try {
              const possibleSelectors = [
                '.plyr__controls',
                '[class*="controls"]',
                '[class*="control-bar"]',
                '.vjs-control-bar',
                '#player-controls',
                '.player-controls'
              ];
              
              let controlsElement = null;
              for (const selector of possibleSelectors) {
                controlsElement = document.querySelector(selector);
                if (controlsElement) break;
              }
              
              if (!controlsElement) {
                const allElements = document.querySelectorAll('[class*="control"]');
                for (let i = 0; i < allElements.length; i++) {
                  if (allElements[i].offsetHeight > 0 && allElements[i].offsetWidth > 0) {
                    controlsElement = allElements[i];
                    break;
                  }
                }
              }
              
              if (!controlsElement) return false;
              
              const style = window.getComputedStyle(controlsElement);
              const isVisible = controlsElement.offsetHeight > 0 && 
                                controlsElement.offsetWidth > 0 &&
                                style.display !== 'none' &&
                                style.visibility !== 'hidden' &&
                                parseFloat(style.opacity) > 0;
              
              return isVisible;
            } catch (e) {
              return false;
            }
          };

          const getHlsInstance = () => {
            // Try to find HLS.js instance
            if (window.Hls && window.Hls.instances && window.Hls.instances.length > 0) {
              return window.Hls.instances[0];
            }
            // Check for hls property on video element
            const video = document.querySelector('video');
            if (video && video.hls) {
              return video.hls;
            }
            // Check window.hls
            if (window.hls) {
              return window.hls;
            }
            return null;
          };

          const getQualityInfo = (v) => {
            if (!v) return { current: null, available: [], autoEnabled: true };
            
            try {
              const hls = getHlsInstance();
              
              if (hls && hls.levels && hls.levels.length > 0) {
                const levels = hls.levels;
                const currentLevel = hls.currentLevel;
                const autoLevel = hls.autoLevelEnabled;
                
                const available = levels.map((level, index) => ({
                  height: level.height || 0,
                  width: level.width || 0,
                  bitrate: level.bitrate || 0,
                  label: (level.height || 0) + 'p',
                  index: index
                }));
                
                const current = currentLevel >= 0 && currentLevel < levels.length
                  ? available[currentLevel]
                  : (available[0] || null);
                
                return {
                  current: current,
                  available: available,
                  autoEnabled: autoLevel || currentLevel === -1
                };
              }
              
              // Fallback to video dimensions
              if (v.videoHeight && v.videoWidth) {
                const current = {
                  height: v.videoHeight,
                  width: v.videoWidth,
                  bitrate: 0,
                  label: v.videoHeight + 'p',
                  index: 0
                };
                
                return {
                  current: current,
                  available: [current],
                  autoEnabled: true
                };
              }
            } catch (e) {
              console.error('Quality detection error:', e);
            }
            
            return { current: null, available: [], autoEnabled: true };
          };

          const getSpeedInfo = (v) => {
            // console.log('getSpeedInfo called with video:', !!v);
            if (!v) {
              // console.log('getSpeedInfo: No video element');
              return { current: 1, available: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] };
            }
            
            try {
              // Get current speed
              const currentSpeed = typeof v.playbackRate === 'number' ? v.playbackRate : 1;
              // console.log('getSpeedInfo: Current speed detected:', currentSpeed, 'type:', typeof v.playbackRate);
              
              // For now, let's use a standard set of speeds that are commonly supported
              // We can make this more sophisticated later if needed
              const availableSpeeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
              
              // console.log('getSpeedInfo: Using standard speeds:', availableSpeeds);
              
              const result = {
                current: currentSpeed,
                available: availableSpeeds
              };
              
              // console.log('getSpeedInfo: Returning result:', result);
              return result;
            } catch (e) {
              // console.error('Speed detection error:', e);
              return { current: 1, available: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] };
            }
          };

          // Global variables for color analysis
          let colorAnalysisCanvas = null;
          let colorAnalysisContext = null;
          let lastColorAnalysis = Date.now();
          let cachedDominantColor = null;

          const createColorAnalysisCanvas = (video) => {
            if (!video || !video.videoWidth || !video.videoHeight) return null;
            
            try {
              if (!colorAnalysisCanvas) {
                colorAnalysisCanvas = document.createElement('canvas');
                colorAnalysisContext = colorAnalysisCanvas.getContext('2d');
              }
              
              // Scale down for performance - max 200px wide
              const maxWidth = 200;
              const aspectRatio = video.videoHeight / video.videoWidth;
              const width = Math.min(maxWidth, video.videoWidth);
              const height = Math.floor(width * aspectRatio);
              
              colorAnalysisCanvas.width = width;
              colorAnalysisCanvas.height = height;
              
              return { canvas: colorAnalysisCanvas, context: colorAnalysisContext, width, height };
            } catch (e) {
              console.error('Failed to create color analysis canvas:', e);
              return null;
            }
          };

          const rgbToHex = (r, g, b) => {
            return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
          };

          const getDominantColor = (video) => {
            // Throttle color analysis to every 500ms for performance
            const now = Date.now();
            if (now - lastColorAnalysis < 500 && cachedDominantColor) {
              return cachedDominantColor;
            }
            
            try {
              const canvasData = createColorAnalysisCanvas(video);
              if (!canvasData) return null;
              
              const { canvas, context, width, height } = canvasData;
              
              // Draw current frame to canvas
              context.drawImage(video, 0, 0, width, height);
              
              // Get image data
              const imageData = context.getImageData(0, 0, width, height);
              const data = imageData.data;
              
              // Count colors
              const colorCount = {};
              const step = 4; // RGBA values
              
              for (let i = 0; i < data.length; i += step) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const a = data[i + 3];
                
                // Skip transparent pixels
                if (a < 128) continue;
                
                // Round colors to reduce variations (every 8 levels)
                const roundedR = Math.floor(r / 8) * 8;
                const roundedG = Math.floor(g / 8) * 8;
                const roundedB = Math.floor(b / 8) * 8;
                
                const colorKey = \`\${roundedR},\${roundedG},\${roundedB}\`;
                colorCount[colorKey] = (colorCount[colorKey] || 0) + 1;
              }
              
              // Find most frequent color
              let maxCount = 0;
              let dominantColor = null;
              
              for (const [colorKey, count] of Object.entries(colorCount)) {
                if (count > maxCount) {
                  maxCount = count;
                  const [r, g, b] = colorKey.split(',').map(Number);
                  dominantColor = {
                    rgb: \`rgb(\${r}, \${g}, \${b})\`,
                    hex: rgbToHex(r, g, b),
                    count: count
                  };
                }
              }
              
              lastColorAnalysis = now;
              cachedDominantColor = dominantColor;
              
              // Log to console as requested
              if (dominantColor) {
                console.log('Dominant color:', dominantColor.rgb, dominantColor.hex, 'Count:', dominantColor.count);
              }
              
              return dominantColor;
              
            } catch (e) {
              // console.error('Color analysis error:', e);
              return null;
            }
          };

          const formatTime = (s) => {
            if (!isFinite(s) || isNaN(s)) s = 0;
            s = Math.max(0, Math.floor(s));
            const hours = Math.floor(s / 3600);
            const minutes = Math.floor((s % 3600) / 60);
            const seconds = s % 60;
            const pad = (n) => n < 10 ? '0' + n : '' + n;
            if (hours > 0) return hours + ':' + pad(minutes) + ':' + pad(seconds);
            return pad(minutes) + ':' + pad(seconds);
          };

          const collectRanges = (tr) => {
            const arr = [];
            try {
              for (let i = 0; i < tr.length; i++) {
                arr.push({ start: tr.start(i), end: tr.end(i) });
              }
            } catch(e) {}
            return arr;
          };

          const computeInfo = (v) => {
            if (!v) return null;
            const duration = (typeof v.duration === 'number' && !isNaN(v.duration) && v.duration > 0) ? v.duration : 0;
            const current = (typeof v.currentTime === 'number' && !isNaN(v.currentTime)) ? v.currentTime : 0;
            const progress = duration === 0 ? 0 : Math.max(0, Math.min(1, current / duration));
            const textTracks = [];
            try {
              if (v.textTracks && v.textTracks.length) {
                for (let i = 0; i < v.textTracks.length; i++) {
                  const t = v.textTracks[i];
                  textTracks.push({ label: t.label || null, language: t.language || null, kind: t.kind || null, mode: t.mode || null });
                }
              }
            } catch(e) {}
            
            const isGradientVisible = detectControlsVisibility();
            const qualityInfo = getQualityInfo(v);
            const speedInfo = getSpeedInfo(v);
            const dominantColor = getDominantColor(v);
            
            // console.log('computeInfo: speedInfo =', speedInfo);
            // console.log('computeInfo: video playbackRate =', v ? v.playbackRate : 'no video');
            
            const videoInfo = {
              currentTimeSeconds: current,
              currentTimeFormatted: formatTime(current),
              durationSeconds: duration,
              durationFormatted: formatTime(duration),
              progress: progress,
              paused: !!v.paused,
              ended: !!v.ended,
              seeking: !!v.seeking,
              volume: typeof v.volume === 'number' ? v.volume : null,
              muted: !!v.muted,
              playbackRate: typeof v.playbackRate === 'number' ? v.playbackRate : null,
              readyState: typeof v.readyState === 'number' ? v.readyState : null,
              networkState: typeof v.networkState === 'number' ? v.networkState : null,
              videoWidth: typeof v.videoWidth === 'number' ? v.videoWidth : 0,
              videoHeight: typeof v.videoHeight === 'number' ? v.videoHeight : 0,
              currentSrc: v.currentSrc || v.src || null,
              buffered: collectRanges(v.buffered),
              played: collectRanges(v.played),
              seekable: collectRanges(v.seekable),
              textTracks: textTracks,
              isGradientVisible: isGradientVisible,
              currentQuality: qualityInfo.current,
              availableQualities: qualityInfo.available,
              autoQualityEnabled: qualityInfo.autoEnabled,
              currentSpeed: speedInfo.current,
              availableSpeeds: speedInfo.available,
              dominantColor: dominantColor
            };
            
            // console.log('computeInfo: final videoInfo currentSpeed =', videoInfo.currentSpeed);
            // console.log('computeInfo: final videoInfo availableSpeeds =', videoInfo.availableSpeeds);
            
            return videoInfo;
          };

          const removeGradients = () => {
            try {
              // Only target gradient and overlay elements, not the video or essential containers
              const gradientSelectors = [
                '[class*="gradient"]:not(video):not([class*="player"]):not([class*="container"])',
                '[class*="Gradient"]:not(video):not([class*="player"]):not([class*="container"])',
                '[class*="overlay"]:not(video):not([class*="player"]):not([class*="container"])',
                '[class*="Overlay"]:not(video):not([class*="player"]):not([class*="container"])'
              ];
              
              gradientSelectors.forEach(selector => {
                try {
                  const elements = document.querySelectorAll(selector);
                  elements.forEach(el => {
                    if (el && el.tagName !== 'VIDEO' && !el.querySelector('video')) {
                      el.style.backgroundImage = 'none';
                      el.style.background = 'transparent';
                      // Only hide if it's purely decorative
                      if (el.children.length === 0 && !el.textContent.trim()) {
                        el.style.display = 'none';
                      }
                    }
                  });
                } catch(e) {}
              });
            } catch(e) {}
          };

          const setup = () => {
            const v = document.querySelector('video');
            if (!v) return;

            try { v.removeAttribute('controls'); } catch(e){}
            try { v.setAttribute('playsinline',''); v.setAttribute('webkit-playsinline',''); } catch(e){}

            try {
              v.addEventListener('dblclick', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive:false });
              let lastTap = 0;
              v.addEventListener('touchend', function(e){ const now = Date.now(); if (now - lastTap < 300){ e.preventDefault(); e.stopPropagation(); } lastTap = now; }, { passive:false });
              document.addEventListener('gesturestart', function(e){ e.preventDefault(); }, { passive:false });
            } catch(e){}
            
            // Remove gradients periodically (less aggressive)
            removeGradients();
            if (!window.__rn_gradient_interval) {
              window.__rn_gradient_interval = setInterval(removeGradients, 500);
            }

            window.__rn_get_video_info_request_handler = function(requestId) {
              try {
                const info = computeInfo(v);
                post({ type: 'getVideoInfoResponse', requestId: requestId, info: info });
              } catch(e) {
                post({ type: 'getVideoInfoResponse', requestId: requestId, error: true });
              }
            };

            window.__rn_get_progress_request_handler = function(requestId) {
              try {
                const info = computeInfo(v);
                const p = (info && typeof info.progress === 'number') ? info.progress : 0;
                post({ type: 'getProgressResponse', requestId: requestId, progress: p });
              } catch(e) {
                post({ type: 'getProgressResponse', requestId: requestId, progress: 0 });
              }
            };

            window.__rn_get_qualities_request_handler = function(requestId) {
              try {
                const qualityInfo = getQualityInfo(v);
                post({ type: 'getQualitiesResponse', requestId: requestId, qualities: qualityInfo.available });
              } catch(e) {
                post({ type: 'getQualitiesResponse', requestId: requestId, qualities: [] });
              }
            };

            // Quality control handlers
            window.__rn_set_quality_handler = function(height) {
              try {
                const hls = getHlsInstance();
                
                if (hls && hls.levels && hls.levels.length > 0) {
                  // Find the level with matching height
                  let targetLevel = -1;
                  for (let i = 0; i < hls.levels.length; i++) {
                    if (hls.levels[i].height === height) {
                      targetLevel = i;
                      break;
                    }
                  }
                  
                  if (targetLevel >= 0) {
                    // Disable auto quality
                    hls.currentLevel = targetLevel;
                    post({ type: 'qualityChanged', height: height, auto: false });
                  } else {
                    post({ type: 'qualityError', message: 'Quality level not found' });
                  }
                } else {
                  post({ type: 'qualityError', message: 'HLS instance not available' });
                }
              } catch(e) {
                post({ type: 'qualityError', message: 'Error setting quality: ' + e.message });
                console.error('Set quality error:', e);
              }
            };

            window.__rn_set_auto_quality_handler = function(enabled) {
              try {
                const hls = getHlsInstance();
                
                if (hls) {
                  if (enabled) {
                    // Enable auto quality by setting currentLevel to -1
                    hls.currentLevel = -1;
                    post({ type: 'qualityChanged', auto: true });
                  } else {
                    // Lock to current level
                    const currentLevel = hls.currentLevel >= 0 ? hls.currentLevel : hls.levels.length - 1;
                    hls.currentLevel = currentLevel;
                    post({ type: 'qualityChanged', auto: false, level: currentLevel });
                  }
                } else {
                  post({ type: 'qualityError', message: 'HLS instance not available' });
                }
              } catch(e) {
                post({ type: 'qualityError', message: 'Error setting auto quality: ' + e.message });
                console.error('Set auto quality error:', e);
              }
            };

            window.__rn_set_playback_rate_handler = function(rate) {
              try {
            // console.log('__rn_set_playback_rate_handler called with rate:', rate);
                const v = document.querySelector('video');
                if (v) {
                  // console.log('Video element found, current playbackRate:', v.playbackRate);
                  v.playbackRate = rate;
                  // console.log('New playbackRate set to:', v.playbackRate);
                  post({ type: 'playbackRateChanged', rate: rate });
                } else {
                  console.error('Video element not found');
                  post({ type: 'playbackRateError', message: 'Video element not found' });
                }
              } catch(e) {
                console.error('Set playback rate error:', e);
                post({ type: 'playbackRateError', message: 'Error setting playback rate: ' + e.message });
              }
            };

            if (!window.__rn_progress_interval) {
              window.__rn_progress_interval = setInterval(function(){
                try {
                  const info = computeInfo(v);
                  post({ type: 'progress', progress: (info && typeof info.progress === 'number') ? info.progress : 0 });
                } catch(e){}
              }, 1000);
            }
          };

          setup();
          const observer = new MutationObserver(setup);
          observer.observe(document, { childList: true, subtree: true });
          setTimeout(setup, 1000);
          setTimeout(setup, 2000);
        } catch(e){}
      })();
      true;
    `;

    const injectCommand = useCallback((cmd: string) => {
      if (!webViewRef.current) return;
      const wrapped = `(function(){ try { ${cmd} } catch(e){ console.error('Inject error:', e); } })(); true;`;
      // @ts-ignore
      webViewRef.current.injectJavaScript(wrapped);
    }, []);

    // Cleanup pending requests on unmount to avoid leaks
    useEffect(() => {
      const webview = webViewRef.current;
      return () => {
        try {
          // Try to pause video explicitly on unmount to prevent background audio
          try {
            const cmd = `const v = document.querySelector('video'); if (v) { try { v.pause(); } catch(e){} }`;
            // @ts-ignore
            webview?.injectJavaScript(`(function(){ try { ${cmd} } catch(e){} })(); true;`);
          } catch {}

          Object.values(pendingRef.current).forEach((entry) => {
            try { clearTimeout(entry.timeout); } catch {}
            try { entry.reject?.(new Error('VideoPlayer unmounted')); } catch {}
          });
          pendingRef.current = {} as any;
        } catch {}
      };
    }, []);

    // Pause when app goes to background or becomes inactive
    useEffect(() => {
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'background' || state === 'inactive') {
          try {
            const cmd = `const v = document.querySelector('video'); if (v && !v.paused) { try { v.pause(); } catch(e){} }`;
            // @ts-ignore
            webViewRef.current?.injectJavaScript(`(function(){ try { ${cmd} } catch(e){} })(); true;`);
          } catch {}
        }
      });
      return () => {
        try { subscription.remove(); } catch {}
      };
    }, []);

    useImperativeHandle(
      ref,
      (): VideoPlayerHandle => ({
        play: () => {
          const cmd = `const v = document.querySelector('video'); if (v) v.play();`;
          injectCommand(cmd);
        },
        pause: () => {
          const cmd = `const v = document.querySelector('video'); if (v) v.pause();`;
          injectCommand(cmd);
        },
        seek: (seekPercent: number) => {
          const clamped = Math.max(0, Math.min(1, seekPercent));
          const cmd = `
          const v = document.querySelector('video');
          if (v && typeof v.duration === 'number' && !isNaN(v.duration)) {
            v.currentTime = Math.min(Math.max(0, ${clamped} * v.duration), v.duration);
          }
        `;
          injectCommand(cmd);
        },
        setQuality: (height: number) => {
          currentQualityRef.current = height;
          autoQualityRef.current = false;
          const cmd = `
            if (window && typeof window.__rn_set_quality_handler === 'function') {
              window.__rn_set_quality_handler(${height});
            }
          `;
          injectCommand(cmd);
        },
        setAutoQuality: (enabled: boolean) => {
          autoQualityRef.current = enabled;
          if (enabled) {
            currentQualityRef.current = null;
          }
          const cmd = `
            if (window && typeof window.__rn_set_auto_quality_handler === 'function') {
              window.__rn_set_auto_quality_handler(${enabled});
            }
          `;
          injectCommand(cmd);
        },
        getAvailableQualities: () => {
          return new Promise<QualityLevel[]>((resolve, reject) => {
            if (!webViewRef.current) {
              reject(new Error("WebView not ready"));
              return;
            }
            const requestId = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
            const timeout = setTimeout(() => {
              if (pendingRef.current[requestId]) {
                pendingRef.current[requestId].reject(
                  new Error("getAvailableQualities timeout")
                );
                delete pendingRef.current[requestId];
              }
            }, 3000);
            pendingRef.current[requestId] = { resolve, reject, timeout };
            const cmd = `
            if (window && typeof window.__rn_get_qualities_request_handler === 'function') {
              window.__rn_get_qualities_request_handler('${requestId}');
            } else {
              // Fallback: directly get qualities
              (function(){
                try {
                  const v = document.querySelector('video');
                  const getHlsInstance = () => {
                    if (window.Hls && window.Hls.instances && window.Hls.instances.length > 0) {
                      return window.Hls.instances[0];
                    }
                    if (v && v.hls) return v.hls;
                    if (window.hls) return window.hls;
                    return null;
                  };
                  const hls = getHlsInstance();
                  const qualities = [];
                  if (hls && hls.levels && hls.levels.length > 0) {
                    for (let i = 0; i < hls.levels.length; i++) {
                      qualities.push({
                        height: hls.levels[i].height || 0,
                        width: hls.levels[i].width || 0,
                        bitrate: hls.levels[i].bitrate || 0,
                        label: (hls.levels[i].height || 0) + 'p',
                        index: i
                      });
                    }
                  }
                  window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'getQualitiesResponse', 
                    requestId: '${requestId}', 
                    qualities: qualities 
                  }));
                } catch(e) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'getQualitiesResponse', 
                    requestId: '${requestId}', 
                    qualities: [] 
                  }));
                }
              })();
            }
          `;
            injectCommand(cmd);
          });
        },
        setPlaybackRate: (rate: number) => {
          console.log('setPlaybackRate called with rate:', rate);
          const cmd = `
            if (window && typeof window.__rn_set_playback_rate_handler === 'function') {
              window.__rn_set_playback_rate_handler(${rate});
            } else {
              console.error('__rn_set_playback_rate_handler not found');
            }
          `;
          injectCommand(cmd);
        },
        getVideoInfo: () => {
          return new Promise<VideoInfo>((resolve, reject) => {
            if (!webViewRef.current) {
              reject(new Error("WebView not ready"));
              return;
            }
            const requestId = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
            const timeout = setTimeout(() => {
              if (pendingRef.current[requestId]) {
                pendingRef.current[requestId].reject(
                  new Error("getVideoInfo timeout")
                );
                delete pendingRef.current[requestId];
              }
            }, 3000);
            pendingRef.current[requestId] = { resolve, reject, timeout };
            const cmd = `
            if (window && typeof window.__rn_get_video_info_request_handler === 'function') {
              window.__rn_get_video_info_request_handler('${requestId}');
            } else {
              // Fallback with inline implementation
              (function(){
                try {
                  const v = document.querySelector('video');
                  if (!v) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ 
                      type: 'getVideoInfoResponse', 
                      requestId: '${requestId}', 
                      error: true 
                    }));
                    return;
                  }
                  
                  const formatTime = (s) => {
                    if (!isFinite(s) || isNaN(s)) s = 0;
                    s = Math.max(0, Math.floor(s));
                    const hours = Math.floor(s / 3600);
                    const minutes = Math.floor((s % 3600) / 60);
                    const seconds = s % 60;
                    const pad = (n) => n < 10 ? '0' + n : '' + n;
                    if (hours > 0) return hours + ':' + pad(minutes) + ':' + pad(seconds);
                    return pad(minutes) + ':' + pad(seconds);
                  };
                  
                  const duration = (typeof v.duration === 'number' && !isNaN(v.duration) && v.duration > 0) ? v.duration : 0;
                  const current = (typeof v.currentTime === 'number' && !isNaN(v.currentTime)) ? v.currentTime : 0;
                  const progress = duration === 0 ? 0 : Math.max(0, Math.min(1, current / duration));
                  
                  const currentSpeed = typeof v.playbackRate === 'number' ? v.playbackRate : 1;
                  const availableSpeeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
                  const dominantColor = getDominantColor(v);
                  
                  console.log('Fallback getVideoInfo: currentSpeed =', currentSpeed, 'availableSpeeds =', availableSpeeds);
                  
                  const info = {
                    currentTimeSeconds: current,
                    currentTimeFormatted: formatTime(current),
                    durationSeconds: duration,
                    durationFormatted: formatTime(duration),
                    progress: progress,
                    paused: !!v.paused,
                    ended: !!v.ended,
                    seeking: !!v.seeking,
                    volume: typeof v.volume === 'number' ? v.volume : null,
                    muted: !!v.muted,
                    playbackRate: typeof v.playbackRate === 'number' ? v.playbackRate : null,
                    readyState: typeof v.readyState === 'number' ? v.readyState : null,
                    networkState: typeof v.networkState === 'number' ? v.networkState : null,
                    videoWidth: typeof v.videoWidth === 'number' ? v.videoWidth : 0,
                    videoHeight: typeof v.videoHeight === 'number' ? v.videoHeight : 0,
                    currentSrc: v.currentSrc || v.src || null,
                    buffered: [],
                    played: [],
                    seekable: [],
                    textTracks: [],
                    isGradientVisible: false,
                    currentQuality: v.videoHeight ? {
                      height: v.videoHeight,
                      width: v.videoWidth,
                      bitrate: 0,
                      label: v.videoHeight + 'p'
                    } : null,
                    availableQualities: [],
                    autoQualityEnabled: true,
                    currentSpeed: currentSpeed,
                    availableSpeeds: availableSpeeds,
                    dominantColor: dominantColor
                  };
                  
                  window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'getVideoInfoResponse', 
                    requestId: '${requestId}', 
                    info: info 
                  }));
                } catch(e) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'getVideoInfoResponse', 
                    requestId: '${requestId}', 
                    error: true 
                  }));
                }
              })();
            }
          `;
            injectCommand(cmd);
          });
        },
        getProgress: () => {
          return new Promise<number>((resolve, reject) => {
            if (!webViewRef.current) {
              reject(new Error("WebView not ready"));
              return;
            }
            const requestId = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
            const timeout = setTimeout(() => {
              if (pendingRef.current[requestId]) {
                pendingRef.current[requestId].reject(
                  new Error("getProgress timeout")
                );
                delete pendingRef.current[requestId];
              }
            }, 2000);
            pendingRef.current[requestId] = { resolve, reject, timeout };
            const cmd = `
            if (window && typeof window.__rn_get_progress_request_handler === 'function') {
              window.__rn_get_progress_request_handler('${requestId}');
            } else {
              // Fallback
              (function(){
                try {
                  const v = document.querySelector('video');
                  const p = (v && v.duration && !isNaN(v.duration) && v.duration !== 0) ? (v.currentTime / v.duration) : 0;
                  window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'getProgressResponse', 
                    requestId: '${requestId}', 
                    progress: p 
                  }));
                } catch(e) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({ 
                    type: 'getProgressResponse', 
                    requestId: '${requestId}', 
                    progress: 0 
                  }));
                }
              })();
            }
          `;
            injectCommand(cmd);
          });
        },
      }),
      [injectCommand]
    );

    const handleMessage = useCallback(
      (event: any) => {
        try {
          const data = JSON.parse(event.nativeEvent.data);
          if (!data || typeof data !== "object") return;

          if (data.type === "qualityChanged") {
            console.log("Quality changed:", data);
            return;
          }

          if (data.type === "qualityError") {
            console.error("Quality error:", data.message);
            return;
          }

          if (data.type === "playbackRateChanged") {
            console.log("Playback rate changed:", data.rate);
            return;
          }

          if (data.type === "playbackRateError") {
            console.error("Playback rate error:", data.message);
            return;
          }

          if (data.type === "getQualitiesResponse" && data.requestId) {
            const entry = pendingRef.current[data.requestId];
            if (entry) {
              clearTimeout(entry.timeout);
              entry.resolve(data.qualities || []);
              delete pendingRef.current[data.requestId];
            }
            return;
          }

          if (data.type === "getVideoInfoResponse" && data.requestId) {
            const entry = pendingRef.current[data.requestId];
            if (entry) {
              clearTimeout(entry.timeout);
              if (data.error) entry.reject(new Error("getVideoInfo failed"));
              else entry.resolve(data.info);
              delete pendingRef.current[data.requestId];
            }
            return;
          }

          if (data.type === "getProgressResponse" && data.requestId) {
            const entry = pendingRef.current[data.requestId];
            if (entry) {
              clearTimeout(entry.timeout);
              entry.resolve(
                typeof data.progress === "number" ? data.progress : 0
              );
              delete pendingRef.current[data.requestId];
            }
            return;
          }

          if (data.type === "progress" && typeof data.progress === "number") {
            if (typeof onProgress === "function") {
              try {
                onProgress(data.progress);
              } catch {}
            }
            return;
          }
        } catch {}
      },
      [onProgress]
    );

    const handleError = useCallback((syntheticEvent: any) => {
      const { nativeEvent } = syntheticEvent;
      console.warn('WebView error: ', nativeEvent);
      const code = nativeEvent?.code;
      const description = nativeEvent?.description || '';
      // Retry on transient network errors
      const isTimeout = code === -1001 || /timed out/i.test(description);
      const canRetry = retryCountRef.current < 3 && embedUrl;
      if (isTimeout && canRetry) {
        retryCountRef.current += 1;
        setHasError(false);
        setIsLoading(true);
        setReloadKey((k) => k + 1);
        return;
      }
      setHasError(true);
      setIsLoading(false);
    }, [embedUrl]);

    const handleHttpError = useCallback((syntheticEvent: any) => {
      const { nativeEvent } = syntheticEvent;
      console.warn('WebView HTTP error: ', nativeEvent);
      if (retryCountRef.current < 2 && embedUrl) {
        retryCountRef.current += 1;
        setHasError(false);
        setIsLoading(true);
        setReloadKey((k) => k + 1);
        return;
      }
      setHasError(true);
      setIsLoading(false);
    }, [embedUrl]);

    const handleLoadStart = useCallback(() => {
      setIsLoading(true);
      setHasError(false);
    }, []);

    const handleLoadEnd = useCallback(() => {
      setIsLoading(false);
    }, []);

    const handleLoad = useCallback(() => {
      setIsLoading(false);
      setHasError(false);
      retryCountRef.current = 0;
    }, []);

    // Show error UI if there's an error or invalid URL
    if (hasError || !embedUrl) {
      return (
        <View className="absolute top-0 left-0 right-0 bottom-0 bg-black">
          {/* Empty black screen - no error message shown */}
        </View>
      );
    }

    return (
      <View className="absolute top-0 left-0 right-0 bottom-0 bg-black">
        {isLoading && (
          <View className="absolute top-0 left-0 right-0 bottom-0 bg-black justify-center items-center z-10">
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}
        <WebView
          key={reloadKey}
          ref={webViewRef}
          source={{ uri: embedUrl }}
          javaScriptEnabled
          domStorageEnabled
          cacheEnabled={false}
          sharedCookiesEnabled
          setSupportMultipleWindows={false}
          allowsLinkPreview={false}
          contentMode="mobile"
          injectedJavaScriptBeforeContentLoaded={injectedBefore}
          injectedJavaScript={injectedAfter}
          onMessage={handleMessage}
          onError={handleError}
          onHttpError={handleHttpError}
          onContentProcessDidTerminate={() => {
            try {
              // @ts-ignore
              webViewRef.current?.reload();
            } catch {}
          }}
          onShouldStartLoadWithRequest={(req) => {
            try {
              const url = req?.url || '';
              const isTopFrame = (typeof (req as any)?.isTopFrame === 'boolean')
                ? (req as any).isTopFrame
                : ((req as any)?.mainDocumentURL ? (req as any).mainDocumentURL === url : true);
              if (isTopFrame) {
                console.log('WebView loading URL:', url);
              }
            } catch {}
            return true;
          }}
          onLoadStart={handleLoadStart}
          onLoadEnd={handleLoadEnd}
          onLoad={handleLoad}
          allowsInlineMediaPlayback={true}
          allowsFullscreenVideo={false}
          mediaPlaybackRequiresUserAction={false}
          startInLoadingState={false}
          renderError={() => (
            <View className="absolute top-0 left-0 right-0 bottom-0 bg-black" />
          )}
          originWhitelist={['*']}
          mixedContentMode="always"
          style={{ width: '100%', height: '100%', opacity: hasError ? 0 : 1 }}
        />
      </View>
    );
  }
);

VideoPlayer.displayName = "VideoPlayer";

export default VideoPlayer;
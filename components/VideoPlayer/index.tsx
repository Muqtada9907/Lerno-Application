import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { ActivityIndicator, AppState, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

// --- Types ---
type VideoPlayerProps = {
  libraryId?: string;
  videoId?: string;
  onProgress?: (progress: number) => void;
  defaultQuality?: number;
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
  label: string;
};

export type VideoInfo = {
  currentTimeSeconds: number;
  currentTimeFormatted: string;
  durationSeconds: number;
  durationFormatted: string;
  progress: number;
  paused: boolean;
  ended: boolean;
  seeking: boolean;
  volume: number;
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
  currentQuality?: QualityLevel;
  availableQualities?: QualityLevel[];
  autoQualityEnabled?: boolean;
  currentSpeed: number;
  availableSpeeds: number[];
  dominantColor?: {
    rgb: string;
    hex: string;
    count: number;
  };
};

export type VideoPlayerHandle = {
  play: () => void;
  pause: () => void;
  seek: (seekPercent: number) => void;
  getVideoInfo: () => Promise<VideoInfo>;
  getProgress?: () => Promise<number>;
  setQuality: (height: number) => void;
  setAutoQuality: (enabled: boolean) => void;
  getAvailableQualities: () => Promise<QualityLevel[]>;
  setPlaybackRate: (rate: number) => void;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
};

// --- Injected Scripts (Full Logic) ---

const INJECTED_BEFORE = `
  (function() {
    try {
      if (window && window.HTMLVideoElement) {
        HTMLVideoElement.prototype.webkitEnterFullscreen = function() {};
        HTMLVideoElement.prototype.webkitEnterFullScreen = function() {};
        Object.defineProperty(HTMLVideoElement.prototype, 'webkitSupportsFullscreen', { get: function() { return false; }, configurable: true });
      }
      document.addEventListener('DOMContentLoaded', function() {
        try {
          const body = document.body;
          if (body) {
            body.style.backgroundColor = '#000000';
            body.style.color = '#000000';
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

const INJECTED_AFTER = `
  (function(){
    try {
      (function hideErrorsAndGradients() {
        try {
          document.body.style.backgroundColor = '#000000';
          const style = document.createElement('style');
          style.textContent = \`
            [class*="gradient"]:not([class*="player"]):not([class*="container"]):not(video),
            [class*="Gradient"]:not([class*="player"]):not([class*="container"]):not(video),
            [class*="overlay"]:not([class*="player"]):not([class*="container"]):not(video),
            [class*="Overlay"]:not([class*="player"]):not([class*="container"]):not(video) {
              background-image: none !important;
              background: transparent !important;
            }
            .plyr__controls, .vjs-control-bar, [class*="control-bar"]:not([class*="player"]) {
              display: none !important;
              visibility: hidden !important;
              opacity: 0 !important;
            }
          \`;
          if (document.head) document.head.appendChild(style);
          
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

      // --- Helper Functions ---
      const post = (obj) => {
        try { window.ReactNativeWebView.postMessage(JSON.stringify(obj)); } catch(e) {}
      };

      const getHlsInstance = () => {
        if (window.Hls && window.Hls.instances && window.Hls.instances.length > 0) return window.Hls.instances[0];
        const video = document.querySelector('video');
        if (video && video.hls) return video.hls;
        if (window.hls) return window.hls;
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
            const current = currentLevel >= 0 && currentLevel < levels.length ? available[currentLevel] : (available[0] || null);
            return { current: current, available: available, autoEnabled: autoLevel || currentLevel === -1 };
          }
          if (v.videoHeight && v.videoWidth) {
            const current = { height: v.videoHeight, width: v.videoWidth, bitrate: 0, label: v.videoHeight + 'p', index: 0 };
            return { current: current, available: [current], autoEnabled: true };
          }
        } catch (e) {}
        return { current: null, available: [], autoEnabled: true };
      };

      const getSpeedInfo = (v) => {
        if (!v) return { current: 1, available: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] };
        try {
          const currentSpeed = typeof v.playbackRate === 'number' ? v.playbackRate : 1;
          return { current: currentSpeed, available: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] };
        } catch (e) {
          return { current: 1, available: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] };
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
        
        const qualityInfo = getQualityInfo(v);
        const speedInfo = getSpeedInfo(v);
        
        return {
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
          textTracks: [], // Simplified
          isGradientVisible: false, // Simplified
          currentQuality: qualityInfo.current,
          availableQualities: qualityInfo.available,
          autoQualityEnabled: qualityInfo.autoEnabled,
          currentSpeed: speedInfo.current,
          availableSpeeds: speedInfo.available,
          dominantColor: null // Removed expensive color computation for performance
        };
      };

      // --- Setup ---
      const setup = () => {
        const v = document.querySelector('video');
        if (!v) return;
        try { v.removeAttribute('controls'); } catch(e){}
        try { v.setAttribute('playsinline',''); v.setAttribute('webkit-playsinline',''); } catch(e){}
        
        // --- Handlers ---
        window.__rn_get_video_info_request_handler = (reqId) => {
           try {
             const info = computeInfo(v);
             post({ type: 'getVideoInfoResponse', requestId: reqId, info: info });
           } catch(e) {
             post({ type: 'getVideoInfoResponse', requestId: reqId, error: true });
           }
        };

        window.__rn_get_progress_request_handler = (reqId) => {
           try {
             const info = computeInfo(v);
             post({ type: 'getProgressResponse', requestId: reqId, progress: info ? info.progress : 0 });
           } catch(e) {
             post({ type: 'getProgressResponse', requestId: reqId, progress: 0 });
           }
        };

        window.__rn_get_qualities_request_handler = (reqId) => {
           try {
             const qualityInfo = getQualityInfo(v);
             post({ type: 'getQualitiesResponse', requestId: reqId, qualities: qualityInfo.available });
           } catch(e) {
             post({ type: 'getQualitiesResponse', requestId: reqId, qualities: [] });
           }
        };

        window.__rn_set_volume_handler = (vol) => {
           v.volume = vol;
           if(vol === 0) v.muted = true;
           post({ type: 'volumeChanged', volume: v.volume, muted: v.muted });
        };

        window.__rn_set_muted_handler = (muted) => {
           v.muted = !!muted;
           post({ type: 'mutedChanged', muted: v.muted });
        };

        window.__rn_set_quality_handler = (height) => {
          try {
            const hls = getHlsInstance();
            if (hls && hls.levels) {
               const idx = hls.levels.findIndex(l => l.height === height);
               if (idx !== -1) {
                  hls.currentLevel = idx;
                  post({ type: 'qualityChanged', height: height, auto: false });
               }
            }
          } catch(e){}
        };

        window.__rn_set_auto_quality_handler = (enabled) => {
          try {
            const hls = getHlsInstance();
            if (hls) {
               hls.currentLevel = enabled ? -1 : (hls.currentLevel >= 0 ? hls.currentLevel : hls.levels.length - 1);
               post({ type: 'qualityChanged', auto: enabled });
            }
          } catch(e){}
        };

        window.__rn_set_playback_rate_handler = (rate) => {
           v.playbackRate = rate;
           post({ type: 'playbackRateChanged', rate: rate });
        };

        // --- Progress Interval ---
        if (!window.__rn_progress_interval) {
          window.__rn_progress_interval = setInterval(() => {
            try {
               const info = computeInfo(v);
               post({ type: 'progress', progress: info ? info.progress : 0 });
            } catch(e){}
          }, 500); // 500ms heartbeat
        }
      };

      // Run Setup
      setup();
      const observer = new MutationObserver(setup);
      observer.observe(document, { childList: true, subtree: true });
      setTimeout(setup, 1000);
      setTimeout(setup, 3000); // Retry later for slow loads

    } catch(e){}
  })();
  true;
`;

const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  ({ libraryId = "517297", videoId = "3acce3a8-bc1b-48d4-ab55-c259ad9e8058", onProgress, defaultQuality }, ref) => {
    
    // --- State & Refs ---
    const webViewRef = useRef<WebView | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [hasError, setHasError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const retryCountRef = useRef(0);
    
    // Store promises for async bridge calls
    const pendingRef = useRef<Record<string, { resolve: (v: any) => void; reject: (e?: any) => void; timeout: NodeJS.Timeout }>>({});
    
    // Stable ref for onProgress to prevent useEffect/useCallback thrashing
    const onProgressRef = useRef(onProgress);
    useEffect(() => {
      onProgressRef.current = onProgress;
    }, [onProgress]);

    // --- Helpers ---
    const buildEmbedUrl = useCallback(() => {
      if (!videoId || videoId.trim() === '') return null;
      // Add cache buster and critical flags
      return `https://video.bunnycdn.com/embed/${libraryId}/${videoId}?autoplay=false&muted=false&controls=false&t=${reloadKey}`;
    }, [libraryId, videoId, reloadKey]);

    const embedUrl = buildEmbedUrl();

    // Reset state on video change
    useEffect(() => {
      setHasError(false);
      setIsLoading(true);
      retryCountRef.current = 0;
    }, [videoId, libraryId]);

    // Helper to safely inject JS
    const safeInject = useCallback((code: string) => {
      if (webViewRef.current) {
        const wrapped = `(function(){ try { ${code} } catch(e){ console.error('RN Inject Error:', e); } })(); true;`;
        webViewRef.current.injectJavaScript(wrapped);
      }
    }, []);

    // --- Bridge Logic ---
    useImperativeHandle(ref, () => ({
      play: () => safeInject(`const v = document.querySelector('video'); if (v) v.play();`),
      pause: () => safeInject(`const v = document.querySelector('video'); if (v) v.pause();`),
      seek: (seekPercent) => {
        const clamped = Math.max(0, Math.min(1, seekPercent));
        safeInject(`
          const v = document.querySelector('video');
          if (v && v.duration) v.currentTime = Math.min(Math.max(0, ${clamped} * v.duration), v.duration);
        `);
      },
      setVolume: (volume) => {
        const clamped = Math.max(0, Math.min(1, volume));
        safeInject(`if (window.__rn_set_volume_handler) window.__rn_set_volume_handler(${clamped});`);
      },
      setMuted: (muted) => {
        safeInject(`if (window.__rn_set_muted_handler) window.__rn_set_muted_handler(${muted});`);
      },
      setQuality: (height) => {
        safeInject(`if (window.__rn_set_quality_handler) window.__rn_set_quality_handler(${height});`);
      },
      setAutoQuality: (enabled) => {
        safeInject(`if (window.__rn_set_auto_quality_handler) window.__rn_set_auto_quality_handler(${enabled});`);
      },
      setPlaybackRate: (rate) => {
        safeInject(`if (window.__rn_set_playback_rate_handler) window.__rn_set_playback_rate_handler(${rate});`);
      },
      getVideoInfo: () => createBridgePromise<VideoInfo>('getVideoInfo'),
      getProgress: () => createBridgePromise<number>('getProgress'),
      getAvailableQualities: () => createBridgePromise<QualityLevel[]>('getQualities'),
    }), [safeInject]);

    const createBridgePromise = <T,>(type: string): Promise<T> => {
      return new Promise((resolve, reject) => {
        if (!webViewRef.current) {
          reject(new Error("WebView not ready"));
          return;
        }
        const requestId = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        const timeout = setTimeout(() => {
          if (pendingRef.current[requestId]) {
            delete pendingRef.current[requestId];
            reject(new Error(`${type} timeout`));
          }
        }, 3000);

        pendingRef.current[requestId] = { resolve, reject, timeout: timeout as unknown as NodeJS.Timeout };

        const handlerMap: Record<string, string> = {
          getVideoInfo: '__rn_get_video_info_request_handler',
          getProgress: '__rn_get_progress_request_handler',
          getQualities: '__rn_get_qualities_request_handler'
        };

        const handler = handlerMap[type];
        if (handler) {
          safeInject(`if (window.${handler}) window.${handler}('${requestId}');`);
        } else {
          clearTimeout(timeout);
          delete pendingRef.current[requestId];
          reject(new Error("Unknown bridge request type"));
        }
      });
    };

    // --- Message Handler ---
    const handleMessage = useCallback((event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (!data || typeof data !== "object") return;

        // Handle Progress Updates
        if (data.type === "progress" && typeof data.progress === "number") {
          onProgressRef.current?.(data.progress);
          return;
        }

        // Handle Promise Responses
        if (data.requestId && pendingRef.current[data.requestId]) {
          const { resolve, reject, timeout } = pendingRef.current[data.requestId];
          clearTimeout(timeout);
          delete pendingRef.current[data.requestId];

          if (data.error) reject(new Error("Bridge request failed"));
          else if (data.type === "getVideoInfoResponse") resolve(data.info);
          else if (data.type === "getProgressResponse") resolve(data.progress);
          else if (data.type === "getQualitiesResponse") resolve(data.qualities);
        }
      } catch (e) {
        // Silent
      }
    }, []);

    // --- Lifecycle Cleanup ---
    useEffect(() => {
      return () => {
        Object.values(pendingRef.current).forEach(p => {
          clearTimeout(p.timeout);
          p.reject(new Error("Unmounted"));
        });
        pendingRef.current = {};
      };
    }, []);

    // Pause on background
    useEffect(() => {
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'background' || state === 'inactive') {
          safeInject(`const v = document.querySelector('video'); if (v && !v.paused) v.pause();`);
        }
      });
      return () => sub.remove();
    }, [safeInject]);

    // --- Render ---

    if (hasError || !embedUrl) {
      return <View style={styles.container} />;
    }

    return (
      <View style={styles.container}>
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}
        <WebView
          key={reloadKey}
          ref={webViewRef}
          source={{ uri: embedUrl }}
          style={styles.webview}
          containerStyle={styles.container}
          
          // Performance & Capabilities
          javaScriptEnabled={true}
          domStorageEnabled={true}
          cacheEnabled={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          setSupportMultipleWindows={false}
          allowsLinkPreview={false}
          mixedContentMode="always" // Crucial for some CDNs
          
          // Injection
          injectedJavaScriptBeforeContentLoaded={INJECTED_BEFORE}
          injectedJavaScript={INJECTED_AFTER}
          
          // Handlers
          onMessage={handleMessage}
          onLoadStart={() => setIsLoading(true)}
          onLoadEnd={() => setIsLoading(false)}
          onError={() => {
            if (retryCountRef.current < 3) {
              retryCountRef.current++;
              setReloadKey(k => k + 1);
            } else {
              setHasError(true);
              setIsLoading(false);
            }
          }}
          onHttpError={() => {
             // Similar retry logic for HTTP errors
             if (retryCountRef.current < 3) {
                retryCountRef.current++;
                setReloadKey(k => k + 1);
              }
          }}
          
          // UI
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          originWhitelist={['*']}
        />
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    width: '100%',
    height: '100%',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
    opacity: 0.99,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
});

VideoPlayer.displayName = "VideoPlayer";

export default VideoPlayer;

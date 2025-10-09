import { usePreventScreenCapture } from 'expo-screen-capture';
import * as ScreenOrientation from 'expo-screen-orientation';
import { X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StatusBar, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

interface VideoPlayerProps {
  url?: string;
  style?: any;
  autoplay?: boolean;
  muted?: boolean;
  isFullscreen?: boolean;
  setIsFullscreen?: (isFullscreen: boolean) => void;
}

const isBunnyUrl = (url: string) =>
  /mediadelivery\.net|bunnycdn\.com|video\.bunnycdn\.com/.test(url || '');

const toBunnyEmbedUrl = (url: string) => {
  try {
    const u = new URL(url);
    const segments = u.pathname.split('/').filter(Boolean);
    let libraryId: string | null = null;
    let videoId: string | null = null;

    if (segments.length >= 3 && (segments[0] === 'play' || segments[0] === 'embed')) {
      libraryId = segments[1];
      videoId = segments[2];
    } else if (segments.length >= 2 && u.hostname.startsWith('iframe.')) {
      libraryId = segments[0];
      videoId = segments[1];
    }

    if (libraryId && videoId) {
        return `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}`;
    }

    if (u.hostname.startsWith('iframe.') && segments.length >= 2) return url;

    if (segments[0] === 'play' && segments.length >= 3) {
      return `https://iframe.mediadelivery.net/embed/${segments[1]}/${segments[2]}`;
    }
  } catch {}
  return url;
};

const disableIOSFullscreenJS = `
(function() {
  try {
    var lastTap = 0;

    function apply(video) {
      try { video.setAttribute('playsinline', ''); } catch(e){}
      try { video.setAttribute('webkit-playsinline', ''); } catch(e){}
      try { video.setAttribute('x5-playsinline', ''); } catch(e){}
      try { video.setAttribute('controlsList', 'nodownload nofullscreen'); } catch(e){}
      try { if (typeof video.webkitSetPresentationMode === 'function') video.webkitSetPresentationMode('inline'); } catch(e){}

      try {
        video.addEventListener('webkitpresentationmodechanged', function() {
          try {
            if (video.webkitPresentationMode !== 'inline' && typeof video.webkitSetPresentationMode === 'function') {
              video.webkitSetPresentationMode('inline');
            }
          } catch(_){}
        }, true);
      } catch(e){}

      try {
        video.addEventListener('webkitbeginfullscreen', function() {
          try { if (typeof video.webkitSetPresentationMode === 'function') video.webkitSetPresentationMode('inline'); } catch(_){}
          try { if (video.webkitExitFullscreen) video.webkitExitFullscreen(); } catch(_){}
        }, true);
      } catch(e){}

      // block double-tap -> fullscreen
      try {
        video.addEventListener('touchend', function(e) {
          var now = Date.now();
          if (now - lastTap < 350) {
            e.preventDefault();
            e.stopImmediatePropagation();
            return false;
          }
          lastTap = now;
        }, true);
      } catch(e){}
    }

    function run(){
      var vids = document.querySelectorAll('video');
      for (var i=0; i<vids.length; i++) apply(vids[i]);
    }

    // hide native fullscreen button
    try {
      var style = document.createElement('style');
      style.type = 'text/css';
      style.appendChild(document.createTextNode('video::-webkit-media-controls-fullscreen-button{display:none !important;}'));
      document.head && document.head.appendChild(style);
    } catch(e){}

    // prevent double-tap zoom being interpreted
    try {
      var meta = document.querySelector('meta[name="viewport"]');
      if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name','viewport'); document.head && document.head.appendChild(meta); }
      meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
    } catch(e){}

    run();
    new MutationObserver(run).
    observe(document.documentElement, { childList: true, subtree: true });
  } catch(e){}
})();
true;
`;

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  url,
  style,
  autoplay = false,
  muted = false,
  isFullscreen = false,
  setIsFullscreen = () => {},
}) => {
  usePreventScreenCapture();

  const insets = useSafeAreaInsets();
  const containerRef = useRef<View>(null);
  const [containerOffset, setContainerOffset] = useState({ x: 0, y: 0 });
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAndroid = Platform.OS === 'android';

  const measureContainerInWindow = useCallback(() => {
    return new Promise<{ x: number; y: number }>((resolve) => {
      if (!containerRef.current) return resolve({ x: 0, y: 0 });
      try {
        // @ts-ignore measureInWindow exists at runtime
        containerRef.current.measureInWindow((x: number, y: number) => {
          resolve({ x, y });
        });
      } catch {
        resolve({ x: 0, y: 0 });
      }
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    let subscription: ScreenOrientation.Subscription | null = null;

    const enterFullscreen = async () => {
      const coords = await measureContainerInWindow();
      if (!isMounted) return;
      setContainerOffset(coords);
      setIsFullscreen(true);
    };

    const exitFullscreen = () => setIsFullscreen(false);

    const handleOrientationState = (o: ScreenOrientation.Orientation) => {
      if (!isMounted) return;
      if (o === ScreenOrientation.Orientation.LANDSCAPE_LEFT || o === ScreenOrientation.Orientation.LANDSCAPE_RIGHT) {
        enterFullscreen();
      } else if (o === ScreenOrientation.Orientation.PORTRAIT_UP || o === ScreenOrientation.Orientation.PORTRAIT_DOWN) {
        exitFullscreen();
      }
    };

    (async () => {
      try {
        const current = await ScreenOrientation.getOrientationAsync();
        handleOrientationState(current);
      } catch {}
      subscription = ScreenOrientation.addOrientationChangeListener(({ orientationInfo }) => {
        handleOrientationState(orientationInfo.orientation);
      });
    })();

    return () => {
      isMounted = false;
      if (subscription) ScreenOrientation.removeOrientationChangeListener(subscription);
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
    };
  }, [measureContainerInWindow, setIsFullscreen]);

  if (!url) return null;

  // If it's not a Bunny URL, just open it in a WebView
  if (!isBunnyUrl(url)) {
    return (
      <WebView
        source={{ uri: url }}
        style={[{ flex: 1, backgroundColor: 'black' }, style]}
        allowsFullscreenVideo={false}
        allowsInlineMediaPlayback
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        mediaPlaybackRequiresUserAction={false}
      />
    );
  }

  const embedUrl = toBunnyEmbedUrl(url);
  const queryParams = new URLSearchParams({
    autoplay: String(autoplay),
    muted: String(muted),
  });

  const absoluteFullscreenStyle = isFullscreen && !isAndroid
    ? {
        position: 'absolute' as const,
        left: -containerOffset.x,
        top: -containerOffset.y,
        width: windowWidth,
        height: windowHeight,
        zIndex: 9999,
        elevation: 9999,
        backgroundColor: 'black',
      }
    : null;

  if (isAndroid) {
    return (
      <>
        <View ref={containerRef} style={[{ position: 'relative' }, style]}>
          {!isFullscreen && (
            <WebView
              source={{ uri: `${embedUrl}?${queryParams.toString()}` }}
              style={{ width: '100%', height: '100%', backgroundColor: 'black' }}
              originWhitelist={['*']}
              allowsFullscreenVideo={false}
              allowsInlineMediaPlayback
              injectedJavaScriptBeforeContentLoaded={disableIOSFullscreenJS}
              injectedJavaScript={disableIOSFullscreenJS}
              javaScriptEnabled
              domStorageEnabled
              startInLoadingState
              mediaPlaybackRequiresUserAction={false}
              allowsPictureInPictureMediaPlayback={false}
            />
          )}
        </View>

        <Modal
          visible={!!isFullscreen}
          presentationStyle="fullScreen"
          animationType="none"
          hardwareAccelerated
          statusBarTranslucent
          onRequestClose={async () => {
            try {
              await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
            } catch {}
            if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
            unlockTimerRef.current = setTimeout(() => {
              ScreenOrientation.unlockAsync().catch(() => {});
            }, 600);
          }}
        >
          <View style={{ flex: 1, backgroundColor: 'black' }}>
            <StatusBar hidden animated />
            <WebView
              source={{ uri: `${embedUrl}?${queryParams.toString()}` }}
              style={{ width: windowWidth, height: windowHeight, backgroundColor: 'black' }}
              originWhitelist={['*']}
              allowsFullscreenVideo={false}
              allowsInlineMediaPlayback
              injectedJavaScriptBeforeContentLoaded={disableIOSFullscreenJS}
              injectedJavaScript={disableIOSFullscreenJS}
              javaScriptEnabled
              domStorageEnabled
              startInLoadingState
              mediaPlaybackRequiresUserAction={false}
              allowsPictureInPictureMediaPlayback={false}
            />

            <Pressable
              onPress={async () => {
                try {
                  await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
                } catch {}
                if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
                unlockTimerRef.current = setTimeout(() => {
                  ScreenOrientation.unlockAsync().catch(() => {});
                }, 600);
              }}
              accessibilityLabel="Exit fullscreen"
              style={{
                position: 'absolute',
                top: Math.max(insets.top, 10),
                right: 12,
                padding: 10,
                borderRadius: 9999,
                backgroundColor: 'rgba(0,0,0,0.45)',
              }}
              hitSlop={8}
            >
              <X color="#ffffff" size={22} />
            </Pressable>
          </View>
        </Modal>
      </>
    );
  }

  return (
    <View ref={containerRef} style={[{ position: 'relative' }, style, absoluteFullscreenStyle]}>
      {isFullscreen && <StatusBar hidden animated />}

      <WebView
        source={{ uri: `${embedUrl}?${queryParams.toString()}` }}
        style={
          isFullscreen
            ? { width: windowWidth, height: windowHeight, backgroundColor: 'black' }
            : { width: '100%', height: '100%', backgroundColor: 'black' }
        }
        originWhitelist={['*']}
        allowsFullscreenVideo={false}
        allowsInlineMediaPlayback
        injectedJavaScriptBeforeContentLoaded={disableIOSFullscreenJS}
        injectedJavaScript={disableIOSFullscreenJS}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        mediaPlaybackRequiresUserAction={false}
        allowsPictureInPictureMediaPlayback={false}
      />

      {isFullscreen && (
        <Pressable
          onPress={async () => {
            try {
              await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
            } catch {}
            if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
            unlockTimerRef.current = setTimeout(() => {
              ScreenOrientation.unlockAsync().catch(() => {});
            }, 600);
          }}
          accessibilityLabel="Exit fullscreen"
          style={{
            position: 'absolute',
            top: Math.max(insets.top, 10),
            right: 12,
            padding: 10,
            borderRadius: 9999,
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
          hitSlop={8}
        >
          <X color="#ffffff" size={22} />
        </Pressable>
      )}
    </View>
  );
};

export default VideoPlayer;
import { VideoView, useVideoPlayer } from 'expo-video';
import React from 'react';
import { View } from 'react-native';
import WebView from 'react-native-webview';

interface VideoPlayerProps {
    url?: string;
    style?: any;
    autoplay?: boolean;
    muted?: boolean;
}

const isBunnyUrl = (url: string) => {
    return /mediadelivery\.net|bunnycdn\.com|video\.bunnycdn\.com/.test(url || "");
};

const toBunnyEmbedUrl = (url: string) => {
    try {
        const u = new URL(url);
        const segments = u.pathname.split('/').filter(Boolean);
        let libraryId = null;
        let videoId = null;
        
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
        
        if (segments[0] === 'play') {
            return `https://iframe.mediadelivery.net/embed/${segments[1]}/${segments[2]}`;
        }
    } catch {
    }
    return url;
};

const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
    url, 
    style, 
    autoplay = false, 
    muted = false 
}) => {
    const player = useVideoPlayer(url || '', player => {
        player.muted = muted;
        player.loop = false;
        if (autoplay) {
            player.play();
        }
    });

    if (!url) return null;

    if (isBunnyUrl(url)) {
        const embedUrl = toBunnyEmbedUrl(url);
        const queryParams = new URLSearchParams({
            autoplay: autoplay.toString(),
            muted: muted.toString()
        });
        
        return (
            <View>
                <WebView
                    source={{ uri: `${embedUrl}?${queryParams.toString()}` }}
                    style={style}
                    allowsFullscreenVideo
                    mediaPlaybackRequiresUserAction={false}
                    javaScriptEnabled
                    domStorageEnabled
                    allowsInlineMediaPlayback
                    startInLoadingState
                    scalesPageToFit
                />
            </View>
        );
    }

    return (
        <View>
            <VideoView
                style={style}
                player={player}
                allowsFullscreen
                allowsPictureInPicture
                contentFit="contain"
                nativeControls={true}
            />
        </View>
    );
};

export default VideoPlayer;

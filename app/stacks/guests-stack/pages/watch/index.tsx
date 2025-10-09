import Chapter from '@/components/Chapter';
import Tabs from '@/components/Tabs';
import VideoPlayer from '@/components/VideoPlayer';
import { supabase } from '@/hooks/supabase';
import { getThemeColors } from '@/theme';
import { useRoute } from '@react-navigation/native';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { BookOpenIcon, InfoIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

function WatchPage() {
    usePreventScreenCapture();
    const route = useRoute();
    const { id } = route.params as { id: string };
    const [video, setVideo] = useState<any>(null);
    const [chapters, setChapters] = useState<any>(null);
    const [videos, setVideos] = useState<any>(null);
    const [activeTab, setActiveTab] = useState(0);
    const tabs = [
        {
            label: "المحتوى",
            icon: <BookOpenIcon color={getThemeColors().text.primary} />,
            content: (
              <View className="mx-md">
                {chapters?.map((chapter: any) => (
                  <Chapter
                    key={chapter.id}
                    title={chapter.title}
                    items={videos?.filter(
                      (video: any) => video.chapter === chapter.id
                    )}
                  />
                ))}
              </View>
            ),
        },
        {
            label: "التفاصيل",
            icon: <InfoIcon color={getThemeColors().text.primary} />,
            content: (
                <View className="mx-sm">
                    <Text className='text-text-primary'>التفاصيل</Text>
                </View>
            ),
        },
    ];

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            try {
                const { data: videoData, error: videoError } = await supabase
                    .from('videos')
                    .select('*')
                    .eq('id', id)
                    .single();
                if (videoError) {
                    console.error('Error fetching video:', videoError.message);
                }
                if (isMounted) {
                    setVideo(videoData);
                }

                let courseId = videoData?.course;
                if (courseId) {
                    const { data: videosData, error: videosError } = await supabase
                        .from('videos')
                        .select('*')
                        .eq('course', courseId);

                    if (videosError) {
                        console.error('Error fetching related videos:', videosError.message);
                    }
                    if (isMounted) {
                        setVideos(videosData);
                    }

                    const chapterIds = Array.isArray(videosData)
                        ? [...new Set(videosData.map((v: any) => v.chapter).filter(Boolean))]
                        : [];

                    if (chapterIds.length > 0) {
                        const { data: chaptersData, error: chaptersError } = await supabase
                            .from('chapters')
                            .select('*')
                            .in('id', chapterIds);

                        if (chaptersError) {
                            console.error('Error fetching chapters:', chaptersError.message);
                        }
                        if (isMounted) {
                            setChapters(chaptersData);
                        }
                    } else {
                        if (isMounted) {
                            setChapters([]);
                        }
                    }
                } else {
                    if (isMounted) {
                        setVideos([]);
                        setChapters([]);
                    }
                }

            } catch (err) {
                console.error('Unexpected error fetching video and related data:', err);
            } finally {
            }
        };
        fetchData();
        return () => {
            isMounted = false;
        };
    }, [id]);

    return (
        <ScrollView className=''>
            <View style={{
                shadowColor: getThemeColors().background.secondary,
                shadowOpacity: 1,
                shadowRadius: 50,
            }}>
                <VideoPlayer
                    url={video?.url}
                    style={{ width: '100%', height: 230, backgroundColor: getThemeColors().background.primary }}
                    autoplay={false}
                    muted={false}
                />
            </View>
            <View className='flex-row items-center justify-between p-4'>
                <Text className='text-text-primary flex-1 text-right text-2xl font-bold'>
                    {video?.title}
                </Text>
            </View>
            <Tabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />
        </ScrollView>
    );
}

export default WatchPage;
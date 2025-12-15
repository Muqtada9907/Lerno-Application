import BottomSheet from "@/components/BottomSheet";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { ChevronDown, ChevronUp, Reply } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CText from "../CustomTextCom";

export type CommentProps = {
  comment: string;
  id: string;
  created_at: Date;
  user_id: string;
  course_id: string;
  video_id: string;
  state: string;
  replies: number;
  replied_to?: string;
};

type userType = {
  username: string;
  display_name: string;
  avatar_url: string;
};

const Comment = ({ comment, onSeek, onReply, onDelete }: { comment: CommentProps, onSeek?: (time: number) => void, onReply?: (display_name: string, id: string, comment: string) => void, onDelete?: () => void }) => {
  const { profile } = useStore();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<userType>();
  const [replies, setReplies] = useState<CommentProps[]>([]);
  const [showReplies, setShowReplies] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const { bottom } = useSafeAreaInsets()
  const deleteCommentBottomSheetRef = useRef<BottomSheetModal>(null);

  const fetchReplies = async () => {
    try {
      setLoadingReplies(true);
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("replied_to", comment.id);
      if (error) {
        console.error(error);
      }
      if (data) {
        setReplies(data);
        setShowReplies(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingReplies(false);
    }
  }

  useEffect(() => {
    async function fetchUser() {
      if (comment.user_id !== profile.id) {
        setLoading(true);
        try {
          const { data, error } = await supabase
            .from("profiles")
            .select("username, avatar_url, display_name, id")
            .eq("id", comment.user_id)
            .single();

          if (error) {
            console.error(error);
          }
          if (data) {
            setUser({
              avatar_url: data.avatar_url,
              display_name: data.display_name,
              username: data.username,
            });
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLoading(false);
        }
      } else {
        setUser({
          avatar_url: profile.avatar_url,
          display_name: profile.display_name,
          username: profile.username,
        });
      }
    }
    fetchUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comment.user_id]);

  const deleteComment = async () => {
    try {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", comment.id);
      if (error) {
        console.error(error);
      }
    } catch (e) {
      console.error(e);
    } finally {
      deleteCommentBottomSheetRef.current?.close();
      onDelete?.();
    }
  }

  return (
    <>
      <TouchableOpacity
        style={{
          opacity:
            comment.state === "denied" || comment.state === "pending" ? 0.5 : 1,
        }}
        className={`p-sm rounded-lg mb-sm ${comment.state === "reply" ? "bg-background-primary" : "bg-background-secondary"}`}
        onPress={() => {
          if (!(comment.state === "denied" || comment.state === "pending" || comment.user_id === profile.id)) {
            onReply?.(user?.display_name || "", comment.id || "", comment.comment || "")
          }
        }}
        onLongPress={() => {
          if (comment.state === "denied" || comment.state === "pending" || comment.user_id === profile.id) {
            deleteCommentBottomSheetRef.current?.present();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        }}
      >
        {loading && <ActivityIndicator />}
        {!loading && user && (
          <>
            <View className="flex-row-reverse gap-md items-start">
              <View className="w-16 h-16 rounded-full overflow-hidden">
                <Image
                  source={{ uri: user.avatar_url }}
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  style={{ width: "100%", height: "100%" }}
                />
              </View>
              <View className="items-end flex-1">
                <CText className="text-text-primary text-right text-lg h-[20px] leading-[30px] overflow-visible font-fsalbert-bold">{user.display_name}</CText>
                <CText className="text-text-secondary text-right text-sm">
                  {user.username}@
                </CText>
              </View>
              {(comment.state === "pending" || comment.state === "denied") ? (
                <View className="bg-primary-800 px-sm rounded-md">
                  <CText className="text-white">{comment.state === "pending" ? "معلق" : "تعليق غير مقبول!"}</CText>
                </View>
              ) : comment.user_id !== profile.id &&
              (
                <View className="bg-tertiary flex-row items-center gap-sm px-sm border-[0.5px] border-dashed rounded-md">
                  <Reply size={16} color="black" />
                  <CText className="text-black">رد</CText>
                </View>
              )
              }
            </View>
            <CText className="text-text-primary text-right mx-md">
              {comment.comment.split(/(\d{1,2}:\d{2}(?::\d{2})?)/g).map((part, index) => {
                const isTimestamp = /^\d{1,2}:\d{2}(?::\d{2})?$/.test(part);
                if (isTimestamp) {
                  return (
                    <Text
                      key={index}
                      onPress={() => {
                        if (onSeek) {
                          const parts = part.split(":").map(Number);
                          let seconds = 0;
                          if (parts.length === 3) {
                            seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
                          } else {
                            seconds = parts[0] * 60 + parts[1];
                          }
                          onSeek(seconds);
                        }
                      }}
                      className="text-primary-500 font-fsalbert-bold"
                    >
                      {part}
                    </Text>
                  );
                }
                return <Text key={index}>{part}</Text>;
              })}
            </CText>
            {showReplies && (
              <View className="p-xs">
                {replies.map((reply) => (
                  <Comment
                    key={reply.id}
                    comment={reply}
                    onSeek={onSeek}
                    onReply={onReply}
                    onDelete={() => setReplies(replies.filter((c) => c.id !== reply.id))}
                  />
                ))}
              </View>
            )}
            {comment.replies > 0 && (
              <TouchableOpacity onPress={() => { showReplies ? setShowReplies(false) : fetchReplies() }} className="flex-row items-center gap-sm">
                {loadingReplies ? <ActivityIndicator size={"small"} /> : showReplies ? <ChevronUp size={16} color="black" /> : <ChevronDown size={16} color="black" />}
                <CText className="text-text-secondary text-right text-sm">عرض {comment.replies} رد</CText>
              </TouchableOpacity>
            )}
          </>
        )}
      </TouchableOpacity>
      <BottomSheet
        ref={deleteCommentBottomSheetRef}
        snapPoints={["50%"]}
        enablePanDownToClose={false}
        modal
      >
        <CText className="text-text-primary text-center text-lg font-fsalbert-bold">هل انت متأكد من حذف التعليق؟</CText>
        <View className="flex-row items-center gap-sm" style={{ marginBottom: bottom }}>
          <TouchableOpacity onPress={deleteComment} className="p-sm flex-1 rounded-lg bg-gray-900">
            <CText className="text-white text-center text-lg font-fsalbert-bold">حذف</CText>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteCommentBottomSheetRef.current?.close()} className="p-sm flex-1 rounded-lg bg-gray-500">
            <CText className="text-white text-center text-lg font-fsalbert-bold">إلغاء</CText>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    </>
  );
};

export default Comment;

import SubscriptionCard from "@/components/Cards/SubscriptionCard";
import Empty from "@/components/Empty";
import { supabase } from "@/hooks/supabase";
import { useStore } from "@/hooks/useStore";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";

export default function MyCourses() {
  const [loading, setLoading] = useState(false);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const { profile } = useStore();

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      if (!profile?.id) {
        setSubscriptions([]);
        return;
      }
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", profile.id);
      if (error) {
        console.error(error);
      }
      if (data) {
        setSubscriptions(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return (
    <FlatList
      data={subscriptions}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <SubscriptionCard subs={item} />
      )}
      contentContainerStyle={{ paddingVertical: 16, paddingHorizontal: 0, flexGrow: 1 }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListEmptyComponent={
        <View className="items-center justify-center flex-1 py-2xl">
          {loading ? <ActivityIndicator /> : <Empty message="لا يوجد دورات لعرضها" />}
        </View>
      }
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={fetchCourses} />
      }
    />
  );
}

import { supabase } from "@/hooks/supabase";
import { useEffect, useState } from "react";
import Card from "../CourseCard";

export default function SubscriptionCard({ subs, className }: any) {
  const [Course, setCourse] = useState<any>();
  const [Loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      try {
        // Fetch course
        const { data: courseData, error: courseError } = await supabase
          .from("courses")
          .select("*")
          .eq("id", subs.course_id)
          .single();

        if (courseError) {
          console.error("Course fetch error:", courseError);
          setCourse(null);
          return;
        }
        setCourse(courseData);
      } catch (error) {
        console.error("Unexpected fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [subs.course_id]);

  return (
    <Card
      id={subs.course_id}
      image={Course?.thumbnail}
      title={Course?.title}
      category={Course?.category}
      type={Course?.type}
      loading={Loading}
      className={className}
    />
  );
}

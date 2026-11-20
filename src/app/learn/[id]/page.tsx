import { Suspense } from "react";
import { ProtectedRoute } from "@/components/RouteUtils";
import CoursePlayer from "@/views/CoursePlayer";

// Every lesson, free or paid, is for signed-in users only; visitors are sent to the login page
// and come back here afterwards.
export default function LearnPage() {
  return (
    <Suspense>
      <ProtectedRoute>
        <CoursePlayer />
      </ProtectedRoute>
    </Suspense>
  );
}

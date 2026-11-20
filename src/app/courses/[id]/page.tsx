import { Suspense } from "react";
import PageLoader from "@/components/PageLoader";
import { ProtectedRoute } from "@/components/RouteUtils";
import CourseDetails from "@/views/CourseDetails";

// A course's page lists its lessons, so it is for signed-in users only; visitors see the
// catalogue cards and are sent to the login page (and back here) when they open one.
export default function CourseDetailsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ProtectedRoute>
        <CourseDetails />
      </ProtectedRoute>
    </Suspense>
  );
}

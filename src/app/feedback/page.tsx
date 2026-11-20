import { Suspense } from "react";
import { ProtectedRoute } from "@/components/RouteUtils";
import Feedback from "@/views/Feedback";

export const metadata = { title: "Feedback — Lop-rig" };

export default function FeedbackPage() {
  return (
    <Suspense>
      <ProtectedRoute>
        <Feedback />
      </ProtectedRoute>
    </Suspense>
  );
}

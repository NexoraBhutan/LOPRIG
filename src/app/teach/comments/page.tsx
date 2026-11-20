import { Suspense } from "react";
import PageLoader from "@/components/PageLoader";
import TeachComments from "@/views/teach/TeachComments";

export const metadata = { title: "Comments — Lop-rig teacher portal" };

// TeachComments reads the linked thread from `?thread=`, so it needs a Suspense boundary.
export default function TeachCommentsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <TeachComments />
    </Suspense>
  );
}

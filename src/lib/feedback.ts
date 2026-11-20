/** Feedback from students to teachers: on a lesson, a whole course, or the teacher. */

export type FeedbackKind = "LESSON" | "COURSE" | "TUTOR";

export const KIND_LABEL: Record<FeedbackKind, string> = {
  COURSE: "Course",
  LESSON: "Lesson",
  TUTOR: "Teacher",
};

export interface MyFeedback {
  id: number;
  kind: FeedbackKind;
  course: { id: string; title: string };
  lesson: { id: number; title: string } | null;
  teacher: { name: string };
  rating: number;
  comment: string;
  anonymous: boolean;
  reply: string;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReceivedFeedback extends MyFeedback {
  /** Empty when the student chose to stay anonymous. */
  student: { name: string; avatar: string; avatar_color: string } | null;
  is_new: boolean;
}

export interface FeedbackSummary {
  total: number;
  new: number;
  average: number | null;
  by_kind: Record<FeedbackKind, { count: number; average: number | null }>;
  stars: Record<"1" | "2" | "3" | "4" | "5", number>;
  courses: { id: string; title: string; count: number; average: number | null }[];
}

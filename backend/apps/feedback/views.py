"""Feedback from students to their teachers.

- Students (enrolled in the course) rate a lesson, the course, or the teacher, 1-5 with an optional
  note, optionally anonymous. One per target: sending again updates it. They can delete their own.
- Teachers see only feedback about themselves and their courses, with averages, and can reply.
  New feedback notifies the teacher in the app; a reply notifies the student and emails them.
"""
from django.db import transaction
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.courses.models import Course, Lesson
from apps.enrollments.services import get_access_enrollment
from apps.notifications.emails import site
from apps.notifications.models import Notification
from apps.notifications.services import notify
from apps.users.permissions import IsStudent, IsTeacher

from .models import Feedback
from .serializers import FeedbackInputSerializer, FeedbackSerializer, ReceivedFeedbackSerializer, ReplyInputSerializer

RECEIVED_LIMIT = 300
Kind = Feedback.Kind


def _rounded(value) -> float | None:
    return round(float(value), 1) if value is not None else None


def _excerpt(text: str, length: int = 120) -> str:
    text = " ".join(text.split())
    return text if len(text) <= length else text[: length - 1].rstrip() + "…"


class MyFeedbackView(APIView):
    """GET: the feedback this student has sent. POST: send feedback, or update the one already sent."""

    permission_classes = [IsStudent]
    throttle_scope = "feedback"

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    @extend_schema(responses=FeedbackSerializer(many=True))
    def get(self, request):
        mine = Feedback.objects.filter(student=request.user).select_related("course", "lesson", "teacher")
        return Response(FeedbackSerializer(mine, many=True).data)

    @extend_schema(request=FeedbackInputSerializer, responses=FeedbackSerializer)
    def post(self, request):
        given = FeedbackInputSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        v = given.validated_data
        student = request.user

        course = get_object_or_404(Course.objects.select_related("teacher"), slug=v["course"])
        if get_access_enrollment(student, course) is None:
            raise PermissionDenied("Join this course before giving feedback on it.")

        kind, lesson = v["kind"], None
        if kind == Kind.LESSON:
            if not v.get("lesson"):
                raise ValidationError({"lesson": "Choose the lesson your feedback is about."})
            lesson = Lesson.objects.filter(pk=v["lesson"], module__course=course).first()
            if lesson is None:
                raise ValidationError({"lesson": "That lesson isn't part of this course."})

        key = {"student": student, "kind": kind}
        if kind == Kind.LESSON:
            key["lesson"] = lesson
        elif kind == Kind.COURSE:
            key["course"] = course
        else:
            key["teacher"] = course.teacher

        with transaction.atomic():
            feedback = Feedback.objects.select_for_update().filter(**key).first()
            created = feedback is None
            feedback = feedback or Feedback(**key)
            feedback.teacher = course.teacher
            feedback.course = course
            feedback.lesson = lesson
            feedback.rating = v["rating"]
            feedback.comment = v.get("comment", "").strip()
            feedback.anonymous = v.get("anonymous", False)
            feedback.read_at = None  # new or changed: the teacher sees it as new
            feedback.save()

        if created:
            who = "A student" if feedback.anonymous else student.name
            note = f" “{_excerpt(feedback.comment)}”" if feedback.comment else ""
            notify(
                course.teacher,
                Notification.Kind.FEEDBACK,
                title=f"New feedback on {feedback.target}",
                message=f"{who} gave {feedback.rating}/5.{note}",
                data={"link": "/teach/feedback", "course": course.slug},
            )
        return Response(FeedbackSerializer(feedback).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class MyFeedbackDetailView(APIView):
    """DELETE: take back feedback this student sent."""

    permission_classes = [IsStudent]

    def delete(self, request, pk):
        get_object_or_404(Feedback, pk=pk, student=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReceivedFeedbackView(APIView):
    """GET: feedback about this teacher and their courses, newest first, with a summary.

    Filters: ?kind=LESSON|COURSE|TUTOR, ?course=<slug>, ?new=1 (only unseen). The summary always
    covers all of it, so the numbers don't jump around while filtering.
    """

    permission_classes = [IsTeacher]

    def get(self, request):
        mine = Feedback.objects.filter(teacher=request.user)

        totals = mine.aggregate(total=Count("id"), average=Avg("rating"), new=Count("id", filter=Q(read_at__isnull=True)))
        by_kind = {k: {"count": 0, "average": None} for k in Kind.values}
        for row in mine.values("kind").annotate(count=Count("id"), average=Avg("rating")):
            by_kind[row["kind"]] = {"count": row["count"], "average": _rounded(row["average"])}
        stars = {str(n): 0 for n in range(1, 6)}
        for row in mine.values("rating").annotate(count=Count("id")):
            stars[str(row["rating"])] = row["count"]
        courses = [
            {"id": row["course__slug"], "title": row["course__title"], "count": row["count"], "average": _rounded(row["average"])}
            for row in mine.values("course__slug", "course__title").annotate(count=Count("id"), average=Avg("rating")).order_by("course__title")
        ]

        shown = mine.select_related("course", "lesson", "teacher", "student")
        if request.query_params.get("kind") in Kind.values:
            shown = shown.filter(kind=request.query_params["kind"])
        if request.query_params.get("course"):
            shown = shown.filter(course__slug=request.query_params["course"])
        if request.query_params.get("new") == "1":
            shown = shown.filter(read_at__isnull=True)

        return Response({
            "summary": {
                "total": totals["total"],
                "new": totals["new"],
                "average": _rounded(totals["average"]),
                "by_kind": by_kind,
                "stars": stars,
                "courses": courses,
            },
            "results": ReceivedFeedbackSerializer(shown[:RECEIVED_LIMIT], many=True).data,
        })


class ReceivedFeedbackCountView(APIView):
    """GET: how much feedback this teacher hasn't seen yet (for the portal menu badge)."""

    permission_classes = [IsTeacher]

    def get(self, request):
        return Response({"count": Feedback.objects.filter(teacher=request.user, read_at__isnull=True).count()})


class ReceivedFeedbackReadView(APIView):
    """POST: mark all of this teacher's feedback as seen."""

    permission_classes = [IsTeacher]

    @extend_schema(request=None)
    def post(self, request):
        updated = Feedback.objects.filter(teacher=request.user, read_at__isnull=True).update(read_at=timezone.now())
        return Response({"updated": updated})


class ReceivedFeedbackReplyView(APIView):
    """POST {reply}: answer a student's feedback (an empty reply removes it). The student is told."""

    permission_classes = [IsTeacher]

    @extend_schema(request=ReplyInputSerializer, responses=ReceivedFeedbackSerializer)
    def post(self, request, pk):
        feedback = get_object_or_404(
            Feedback.objects.select_related("course", "lesson", "student", "teacher"), pk=pk, teacher=request.user
        )
        given = ReplyInputSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        reply = given.validated_data["reply"].strip()
        changed = reply != feedback.reply

        feedback.reply = reply
        feedback.replied_at = timezone.now() if reply else None
        feedback.read_at = feedback.read_at or timezone.now()
        feedback.save(update_fields=["reply", "replied_at", "read_at", "updated_at"])

        if reply and changed:
            teacher = request.user.name
            notify(
                feedback.student,
                Notification.Kind.FEEDBACK,
                title=f"{teacher} replied to your feedback",
                message=_excerpt(reply),
                data={"link": "/feedback", "course": feedback.course.slug},
                email=True,
                email_body=[
                    f"{teacher} replied to your feedback on {feedback.target}:",
                    reply,
                ],
                email_button=("See the reply", site("/feedback")),
            )
        return Response(ReceivedFeedbackSerializer(feedback).data)

"""Lesson discussion and view counts.

Who can do what:
- read comments: anyone who can watch the lesson, plus the course's teacher and admins;
- post: enrolled students (or students on a free course), the course's teacher, admins;
- delete: the author, the course's teacher, admins (deleting a comment removes its replies).
Teachers also get an inbox of every thread on their lessons (/learning/comments/received/), with
the ones still waiting for them counted on the portal menu.
Views are unique students: one LessonView row per student per lesson.
"""
from django.db.models import BigIntegerField, Count, F, OuterRef, Q, Subquery
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.exceptions import NotAuthenticated, PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.courses.models import Lesson
from apps.notifications.models import Notification
from apps.notifications.services import notify
from apps.users.permissions import IsTeacher

from . import services
from .models import LessonComment, LessonView

MAX_THREADS = 100  # newest top-level comments returned per lesson
PREVIEW_CHARS = 120


def _notify_about(comment: LessonComment) -> None:
    """A reply tells the person replied to; a new comment tells the course's teacher. Never yourself.

    A student following up in a thread the teacher has answered tells the teacher too, so the
    conversation doesn't stall after the first answer.
    """
    lesson = comment.lesson
    course = lesson.module.course
    body = comment.body if len(comment.body) <= PREVIEW_CHARS else f"{comment.body[:PREVIEW_CHARS]}…"
    data = {"course": course.slug, "lesson": lesson.id, "comment": comment.parent_id or comment.id}
    who = comment.author.name
    parent = comment.parent
    if parent and parent.author_id != comment.author_id:
        notify(parent.author, Notification.Kind.COMMENT, f"{who} replied to your comment",
               f"On “{lesson.title}”: {body}", data=data)
    if not parent and course.teacher_id != comment.author_id:
        notify(course.teacher, Notification.Kind.COMMENT, f"New question on “{lesson.title}”",
               f"{who}: {body}", data=data)
    elif (parent and course.teacher_id not in (comment.author_id, parent.author_id)
          and parent.replies.filter(author_id=course.teacher_id).exists()):
        notify(course.teacher, Notification.Kind.COMMENT, f"New reply on “{lesson.title}”",
               f"{who}: {body}", data=data)


def _lesson(pk) -> Lesson:
    return get_object_or_404(Lesson.objects.select_related("module__course"), pk=pk)


def can_moderate(user, lesson: Lesson) -> bool:
    return user.is_authenticated and (user.is_platform_admin or lesson.module.course.teacher_id == user.pk)


def check_read_access(user, lesson: Lesson) -> None:
    if not can_moderate(user, lesson):
        services.check_lesson_access(user, lesson)  # raises when they can't watch it


def check_post_access(user, lesson: Lesson) -> None:
    if not user.is_authenticated:
        raise NotAuthenticated("Log in to join the discussion.")
    if can_moderate(user, lesson):
        return
    # A preview lesson is watchable without enrolling, but only students in the course can comment.
    if services.check_lesson_access(user, lesson) is None:
        raise PermissionDenied("Enroll in this course to join the discussion.")


class CommentAuthorSerializer(serializers.Serializer):
    name = serializers.CharField()
    avatar = serializers.CharField(source="avatar_url")
    avatar_color = serializers.CharField()
    role = serializers.CharField()


class LessonCommentSerializer(serializers.ModelSerializer):
    author = CommentAuthorSerializer(read_only=True)
    is_instructor = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField()

    class Meta:
        model = LessonComment
        fields = ["id", "body", "created_at", "parent", "author", "is_instructor", "can_delete", "replies"]

    def get_is_instructor(self, obj) -> bool:
        return obj.author_id == self.context["teacher_id"]

    def get_can_delete(self, obj) -> bool:
        user = self.context["request"].user
        return self.context["moderator"] or (user.is_authenticated and obj.author_id == user.pk)

    def get_replies(self, obj) -> list:
        if obj.parent_id:
            return []
        replies = sorted(obj.replies.all(), key=lambda r: r.created_at)  # prefetched; oldest first
        return LessonCommentSerializer(replies, many=True, context=self.context).data


class CommentInputSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=LessonComment.BODY_MAX, trim_whitespace=True, error_messages={
        "blank": "Write something before posting.",
        "max_length": f"Comments can be up to {LessonComment.BODY_MAX} characters.",
    })
    parent = serializers.IntegerField(required=False, allow_null=True)


def _context(request, lesson):
    return {"request": request, "teacher_id": lesson.module.course.teacher_id,
            "moderator": can_moderate(request.user, lesson)}


class LessonCommentsView(APIView):
    """GET: the lesson's discussion, newest first, with replies. POST: add a comment or a reply."""

    permission_classes = [AllowAny]
    throttle_scope = "comments"

    def get_throttles(self):
        # Only posting is rate limited; reading the discussion isn't.
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    @extend_schema(responses=inline_serializer("LessonComments", {
        "count": serializers.IntegerField(), "results": LessonCommentSerializer(many=True),
    }))
    def get(self, request, pk):
        lesson = _lesson(pk)
        check_read_access(request.user, lesson)
        threads = (
            LessonComment.objects.filter(lesson=lesson, parent__isnull=True)
            .select_related("author")
            .prefetch_related("replies__author")[:MAX_THREADS]
        )
        return Response({
            "count": LessonComment.objects.filter(lesson=lesson).count(),
            "results": LessonCommentSerializer(threads, many=True, context=_context(request, lesson)).data,
        })

    @extend_schema(request=CommentInputSerializer, responses={201: LessonCommentSerializer})
    def post(self, request, pk):
        lesson = _lesson(pk)
        check_post_access(request.user, lesson)
        data = CommentInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        parent = None
        if parent_id := data.validated_data.get("parent"):
            parent = get_object_or_404(LessonComment, pk=parent_id, lesson=lesson)
            parent = parent.parent or parent  # replies stay one level deep
        comment = LessonComment.objects.create(
            lesson=lesson, author=request.user, parent=parent, body=data.validated_data["body"],
        )
        _notify_about(comment)
        return Response(LessonCommentSerializer(comment, context=_context(request, lesson)).data,
                        status=status.HTTP_201_CREATED)


class LessonCommentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={204: None})
    def delete(self, request, pk):
        comment = get_object_or_404(LessonComment.objects.select_related("lesson__module__course"), pk=pk)
        if comment.author_id != request.user.pk and not can_moderate(request.user, comment.lesson):
            raise PermissionDenied("You can only delete your own comments.")
        comment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LessonViewView(APIView):
    """Count this student as a viewer of the lesson (once per student). Returns the view count."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses=inline_serializer("LessonViews", {"views": serializers.IntegerField()}))
    def post(self, request, pk):
        lesson = _lesson(pk)
        check_read_access(request.user, lesson)
        if request.user.is_student:  # teachers and admins checking a lesson don't count
            LessonView.objects.get_or_create(lesson=lesson, student=request.user)
        return Response({"views": LessonView.objects.filter(lesson=lesson).count()})


# --- The teacher's inbox ---------------------------------------------------------------------

MAX_INBOX = 100  # threads returned per request, most recent activity first


def received_threads(teacher):
    """Top-level comments on the teacher's lessons, with who spoke last and when.

    A thread waits for the teacher while its last message (the comment itself, or its newest
    reply) is from someone else.
    """
    latest = LessonComment.objects.filter(parent=OuterRef("pk")).order_by("-created_at")
    return (
        LessonComment.objects.filter(parent__isnull=True, lesson__module__course__teacher=teacher)
        .annotate(
            last_author=Coalesce(Subquery(latest.values("author_id")[:1]), F("author_id"),
                                 output_field=BigIntegerField()),
            last_at=Coalesce(Subquery(latest.values("created_at")[:1]), F("created_at")),
        )
    )


class ReceivedCommentSerializer(LessonCommentSerializer):
    lesson = serializers.SerializerMethodField()
    course = serializers.SerializerMethodField()
    needs_reply = serializers.SerializerMethodField()
    last_at = serializers.DateTimeField(read_only=True)

    class Meta(LessonCommentSerializer.Meta):
        fields = [*LessonCommentSerializer.Meta.fields, "lesson", "course", "needs_reply", "last_at"]

    def get_lesson(self, obj) -> dict:
        return {"id": obj.lesson_id, "title": obj.lesson.title}

    def get_course(self, obj) -> dict:
        course = obj.lesson.module.course
        return {"slug": course.slug, "title": course.title}

    def get_needs_reply(self, obj) -> bool:
        return obj.last_author != self.context["teacher_id"]


class ReceivedCommentsView(APIView):
    """GET: the teacher's comment inbox.

    Filters: status=open (waiting for the teacher) or answered, course=<slug>, q=<text>.
    Replying and deleting use the lesson discussion endpoints, so students see the same thread.
    """

    permission_classes = [IsAuthenticated, IsTeacher]

    def get(self, request):
        teacher = request.user
        threads = received_threads(teacher)
        everything = LessonComment.objects.filter(parent__isnull=True, lesson__module__course__teacher=teacher)
        courses = (
            everything.values(slug=F("lesson__module__course__slug"), title=F("lesson__module__course__title"))
            .annotate(count=Count("id")).order_by("title")
        )
        summary = {
            "total": everything.count(),
            "open": threads.exclude(last_author=teacher.pk).count(),
            "courses": list(courses),
        }

        status_filter = request.query_params.get("status")
        if status_filter == "open":
            threads = threads.exclude(last_author=teacher.pk)
        elif status_filter == "answered":
            threads = threads.filter(last_author=teacher.pk)
        if course := request.query_params.get("course"):
            threads = threads.filter(lesson__module__course__slug=course)
        if q := request.query_params.get("q", "").strip():
            matching = LessonComment.objects.filter(
                Q(body__icontains=q) | Q(author__name__icontains=q) | Q(lesson__title__icontains=q)
            )
            threads = threads.filter(
                Q(pk__in=matching.filter(parent__isnull=True).values("id"))
                | Q(pk__in=matching.filter(parent__isnull=False).values("parent_id"))
            )

        threads = (
            threads.select_related("author", "lesson__module__course")
            .prefetch_related("replies__author")
            .order_by("-last_at")[:MAX_INBOX]
        )
        context = {"request": request, "teacher_id": teacher.pk, "moderator": True}
        return Response({
            "summary": summary,
            "results": ReceivedCommentSerializer(threads, many=True, context=context).data,
        })


class ReceivedCommentsCountView(APIView):
    """How many threads are waiting for the teacher: the number on the portal menu."""

    permission_classes = [IsAuthenticated, IsTeacher]

    @extend_schema(responses=inline_serializer("OpenComments", {"count": serializers.IntegerField()}))
    def get(self, request):
        return Response({"count": received_threads(request.user).exclude(last_author=request.user.pk).count()})

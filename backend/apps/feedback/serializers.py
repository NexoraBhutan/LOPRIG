from rest_framework import serializers

from .models import Feedback


class FeedbackSerializer(serializers.ModelSerializer):
    """Feedback as its student sees it, with the teacher's reply."""

    course = serializers.SerializerMethodField()
    lesson = serializers.SerializerMethodField()
    teacher = serializers.SerializerMethodField()

    class Meta:
        model = Feedback
        fields = [
            "id", "kind", "course", "lesson", "teacher", "rating", "comment", "anonymous",
            "reply", "replied_at", "created_at", "updated_at",
        ]

    def get_course(self, f) -> dict:
        return {"id": f.course.slug, "title": f.course.title}

    def get_lesson(self, f) -> dict | None:
        return {"id": f.lesson_id, "title": f.lesson.title} if f.lesson_id else None

    def get_teacher(self, f) -> dict:
        return {"name": f.teacher.name}


class ReceivedFeedbackSerializer(FeedbackSerializer):
    """Feedback as the teacher sees it: the student's name is left out when they asked to stay anonymous."""

    student = serializers.SerializerMethodField()
    is_new = serializers.SerializerMethodField()

    class Meta(FeedbackSerializer.Meta):
        fields = FeedbackSerializer.Meta.fields + ["student", "is_new"]

    def get_student(self, f) -> dict | None:
        if f.anonymous:
            return None
        return {"name": f.student.name, "avatar": f.student.avatar_url, "avatar_color": f.student.avatar_color}

    def get_is_new(self, f) -> bool:
        return f.read_at is None


class FeedbackInputSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=Feedback.Kind.choices)
    course = serializers.SlugField()
    lesson = serializers.IntegerField(required=False, allow_null=True)
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(required=False, allow_blank=True, max_length=2000)
    anonymous = serializers.BooleanField(required=False, default=False)


class ReplyInputSerializer(serializers.Serializer):
    reply = serializers.CharField(allow_blank=True, max_length=2000)

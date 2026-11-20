from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q


class Feedback(models.Model):
    """A student's rating (1-5) and note for a teacher: on one lesson, a whole course, or the teacher.

    One per student per target: sending again updates it (and shows it as new to the teacher again).
    The course is always set; for teacher feedback it is the course the student knows them from.
    """

    class Kind(models.TextChoices):
        LESSON = "LESSON", "Lesson"
        COURSE = "COURSE", "Course"
        TUTOR = "TUTOR", "Teacher"

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="feedback_given")
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="feedback_received")
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="feedback")
    lesson = models.ForeignKey("courses.Lesson", on_delete=models.CASCADE, null=True, blank=True, related_name="feedback")
    kind = models.CharField(max_length=10, choices=Kind.choices)
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, max_length=2000)
    anonymous = models.BooleanField(default=False, help_text="The teacher sees “Anonymous student” instead of the name.")
    reply = models.TextField(blank=True, max_length=2000)
    replied_at = models.DateTimeField(null=True, blank=True)
    read_at = models.DateTimeField(null=True, blank=True, help_text="When the teacher last saw it; empty = new.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "feedback"
        ordering = ["-updated_at"]
        verbose_name_plural = "feedback"
        indexes = [models.Index(fields=["teacher", "read_at"])]
        constraints = [
            models.UniqueConstraint(fields=["student", "lesson"], condition=Q(kind="LESSON"), name="feedback_one_per_lesson"),
            models.UniqueConstraint(fields=["student", "course"], condition=Q(kind="COURSE"), name="feedback_one_per_course"),
            models.UniqueConstraint(fields=["student", "teacher"], condition=Q(kind="TUTOR"), name="feedback_one_per_teacher"),
            models.CheckConstraint(condition=Q(rating__gte=1, rating__lte=5), name="feedback_rating_1_to_5"),
        ]

    def __str__(self):
        return f"{self.get_kind_display()} feedback from {self.student_id}: {self.rating}/5"

    @property
    def target(self) -> str:
        """What the feedback is about, in words."""
        if self.kind == self.Kind.LESSON and self.lesson_id:
            return f"“{self.lesson.title}”"
        if self.kind == self.Kind.COURSE:
            return self.course.title
        return "your teaching"

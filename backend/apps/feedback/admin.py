from django.contrib import admin
from unfold.admin import ModelAdmin

from .models import Feedback


@admin.register(Feedback)
class FeedbackAdmin(ModelAdmin):
    """Students' ratings and notes to teachers. Remove anything abusive."""

    list_display = ["kind", "rating", "course", "lesson", "teacher", "student", "anonymous", "updated_at"]
    list_filter = ["kind", "rating", "anonymous", ("teacher", admin.RelatedOnlyFieldListFilter)]
    list_select_related = ["course", "lesson", "teacher", "student"]
    search_fields = ["comment", "reply", "student__name", "student__email", "teacher__name", "course__title"]
    date_hierarchy = "created_at"
    raw_id_fields = ["student", "teacher", "course", "lesson"]

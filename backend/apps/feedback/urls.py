from django.urls import path

from .views import (
    MyFeedbackDetailView,
    MyFeedbackView,
    ReceivedFeedbackCountView,
    ReceivedFeedbackReadView,
    ReceivedFeedbackReplyView,
    ReceivedFeedbackView,
)

urlpatterns = [
    path("", MyFeedbackView.as_view(), name="feedback-mine"),
    path("<int:pk>/", MyFeedbackDetailView.as_view(), name="feedback-detail"),
    path("received/", ReceivedFeedbackView.as_view(), name="feedback-received"),
    path("received/unread/", ReceivedFeedbackCountView.as_view(), name="feedback-unread"),
    path("received/read/", ReceivedFeedbackReadView.as_view(), name="feedback-read"),
    path("received/<int:pk>/reply/", ReceivedFeedbackReplyView.as_view(), name="feedback-reply"),
]

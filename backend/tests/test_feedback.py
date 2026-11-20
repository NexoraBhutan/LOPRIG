from django.core import mail
from rest_framework.test import APITestCase

from apps.enrollments.models import Enrollment
from apps.feedback.models import Feedback
from apps.notifications.models import Notification

from .factories import lessons_of, make_course, make_teacher, make_user

URL = "/api/v1/feedback/"
RECEIVED = "/api/v1/feedback/received/"


class FeedbackTests(APITestCase):
    def setUp(self):
        self.teacher = make_teacher()
        self.course = make_course("python-101", price="500", teacher=self.teacher)
        self.lesson = lessons_of(self.course)[0]
        self.student = make_user()
        Enrollment.objects.create(student=self.student, course=self.course, status=Enrollment.Status.ACTIVE)
        self.client.force_authenticate(self.student)

    def send(self, **body):
        return self.client.post(URL, {"kind": "COURSE", "course": "python-101", "rating": 4, **body}, format="json")

    def test_student_sends_and_updates_course_feedback(self):
        res = self.send(comment="Clear and practical")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(Notification.objects.filter(user=self.teacher, kind="FEEDBACK").count(), 1)

        res = self.send(rating=5, comment="Even better now")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Feedback.objects.count(), 1)
        self.assertEqual(Feedback.objects.get().rating, 5)
        # Updating doesn't ping the teacher again.
        self.assertEqual(Notification.objects.filter(user=self.teacher, kind="FEEDBACK").count(), 1)

    def test_needs_an_enrollment(self):
        other = make_course("java-101", price="500", teacher=self.teacher)
        self.assertEqual(self.send(course=other.slug).status_code, 403)

    def test_lesson_must_belong_to_the_course(self):
        other = make_course("java-101", teacher=self.teacher)
        foreign = lessons_of(other)[0]
        self.assertEqual(self.send(kind="LESSON").status_code, 400)
        self.assertEqual(self.send(kind="LESSON", lesson=foreign.id).status_code, 400)
        res = self.send(kind="LESSON", lesson=self.lesson.id)
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["lesson"]["title"], self.lesson.title)

    def test_one_teacher_feedback_per_teacher(self):
        second = make_course("python-201", teacher=self.teacher)
        Enrollment.objects.create(student=self.student, course=second, status=Enrollment.Status.ACTIVE)
        self.assertEqual(self.send(kind="TUTOR").status_code, 201)
        self.assertEqual(self.send(kind="TUTOR", course=second.slug, rating=2).status_code, 200)
        self.assertEqual(Feedback.objects.filter(kind="TUTOR").count(), 1)

    def test_rating_must_be_1_to_5(self):
        self.assertEqual(self.send(rating=0).status_code, 400)
        self.assertEqual(self.send(rating=6).status_code, 400)

    def test_teachers_cannot_send_and_students_cannot_read_received(self):
        self.assertEqual(self.client.get(RECEIVED).status_code, 403)
        self.client.force_authenticate(self.teacher)
        self.assertEqual(self.send().status_code, 403)

    def test_teacher_sees_summary_and_anonymous_names_are_hidden(self):
        self.send(rating=4, comment="Good", anonymous=True)
        self.send(kind="LESSON", lesson=self.lesson.id, rating=2)
        self.client.force_authenticate(self.teacher)
        res = self.client.get(RECEIVED)
        self.assertEqual(res.status_code, 200)
        summary = res.data["summary"]
        self.assertEqual((summary["total"], summary["new"], summary["average"]), (2, 2, 3.0))
        self.assertEqual(summary["by_kind"]["LESSON"], {"count": 1, "average": 2.0})
        self.assertEqual(summary["stars"]["4"], 1)
        names = {row["kind"]: row["student"] for row in res.data["results"]}
        self.assertIsNone(names["COURSE"])
        self.assertEqual(names["LESSON"]["name"], self.student.name)

        self.assertEqual(self.client.get(RECEIVED, {"kind": "LESSON"}).data["results"][0]["kind"], "LESSON")
        self.assertEqual(self.client.get("/api/v1/feedback/received/unread/").data["count"], 2)
        self.client.post("/api/v1/feedback/received/read/")
        self.assertEqual(self.client.get("/api/v1/feedback/received/unread/").data["count"], 0)

    def test_other_teachers_see_nothing(self):
        self.send()
        self.client.force_authenticate(make_teacher("other@example.com"))
        self.assertEqual(self.client.get(RECEIVED).data["summary"]["total"], 0)
        feedback = Feedback.objects.get()
        self.assertEqual(self.client.post(f"{RECEIVED}{feedback.id}/reply/", {"reply": "Hi"}).status_code, 404)

    def test_reply_reaches_the_student(self):
        self.send(comment="Could you add more examples?")
        feedback = Feedback.objects.get()
        self.client.force_authenticate(self.teacher)
        mail.outbox = []
        res = self.client.post(f"{RECEIVED}{feedback.id}/reply/", {"reply": "Yes, coming next week."}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Notification.objects.filter(user=self.student, kind="FEEDBACK").count(), 1)
        self.assertEqual(len(mail.outbox), 1)

        self.client.force_authenticate(self.student)
        mine = self.client.get(URL).data
        self.assertEqual(mine[0]["reply"], "Yes, coming next week.")

    def test_student_deletes_own_feedback_only(self):
        self.send()
        feedback = Feedback.objects.get()
        intruder = make_user("intruder@example.com")
        self.client.force_authenticate(intruder)
        self.assertEqual(self.client.delete(f"{URL}{feedback.id}/").status_code, 404)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.delete(f"{URL}{feedback.id}/").status_code, 204)
        self.assertFalse(Feedback.objects.exists())

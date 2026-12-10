from html import escape

from .emails import first_name, layout, p, send, signature
from .models import Notification


def notify(
    user,
    kind: str,
    title: str,
    message: str = "",
    data: dict | None = None,
    email: bool = False,
    email_body: list[str] | None = None,
    email_button: tuple[str, str] | None = None,
    sender=None,
) -> Notification:
    """Store an in-app notification and optionally email it.

    `email_body` is the email's paragraphs (plain text; the greeting and sign-off are added here).
    `sender` is the person the email is signed by (e.g. the admin who approved a course); without
    one it is signed by the Lop-rig team.
    Without it, the in-app message is used. Email is sent inline for now; move it to a Celery task
    once Celery + Redis are added, so a slow mail server never slows down the request.
    """
    notification = Notification.objects.create(user=user, kind=kind, title=title, message=message, data=data or {})
    if email:
        paragraphs = email_body or [message]
        name = first_name(user)
        text = f"Hello {name},\n\n" + "\n\n".join(paragraphs)
        if email_button:
            text += f"\n\n{email_button[0]}: {email_button[1]}"
        sign_text, sign_html = signature(sender)
        text += f"\n\n{sign_text}"
        html = layout(
            paragraphs[0],
            p(f"Hello {escape(name)},", "font-size:18px;font-weight:700")
            + "".join(p(escape(para)) for para in paragraphs),
            button=email_button,
            sign_off=sign_html,
        )
        # A failed email must never undo an enrollment or payment; send() logs it instead.
        send(title, [user.email], text, html)
    return notification

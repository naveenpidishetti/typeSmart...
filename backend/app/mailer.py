import os, smtplib, logging
from email.message import EmailMessage

log = logging.getLogger("typesmart.mail")
DEV = os.getenv("TYPESMART_DEV", "1") == "1"   # set TYPESMART_DEV=0 in production
APP_URL = os.getenv("APP_URL", "http://localhost:5173")


def send_mail(to: str, subject: str, body: str) -> bool:
    """Sends via SMTP when SMTP_HOST is configured. Otherwise logs it (dev) and returns False."""
    host = os.getenv("SMTP_HOST")
    if not host:
        log.warning("[mail not sent — no SMTP_HOST] to=%s subject=%s\n%s", to, subject, body)
        return False
    msg = EmailMessage()
    msg["From"] = os.getenv("SMTP_FROM", "TypeSmart <no-reply@typesmart.local>")
    msg["To"], msg["Subject"] = to, subject
    msg.set_content(body)
    with smtplib.SMTP(host, int(os.getenv("SMTP_PORT", "587"))) as s:
        s.starttls()
        if os.getenv("SMTP_USER"):
            s.login(os.getenv("SMTP_USER"), os.getenv("SMTP_PASSWORD", ""))
        s.send_message(msg)
    return True

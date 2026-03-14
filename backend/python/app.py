import json
import os
import re
import smtplib
from email.message import EmailMessage
from pathlib import Path
from uuid import uuid4

import bleach
import httpx
from better_profanity import profanity
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

load_dotenv()
profanity.load_censor_words()

PORT = int(os.getenv("PORT", "8000"))
ALLOWED_ORIGINS = [origin.strip() for origin in os.getenv("ALLOWED_ORIGINS", "").split(",") if origin.strip()]
MESSAGE_LOG_PATH = Path(os.getenv("CONTACT_MESSAGE_LOG", "./data/contact-messages.jsonl"))
MODERATION_BLOCK_THRESHOLD = float(os.getenv("MODERATION_BLOCK_THRESHOLD", "0.85"))
RATE_LIMIT = os.getenv("RATE_LIMIT", "10/minute")
BANNED_REGEX = re.compile(r"\b(?:spam|scam|idiot|moron|stupid|hate|kill|damn)\b", re.IGNORECASE)

limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="Nansen Contact API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS or ["*"],
    allow_credentials=False,
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


class ContactPayload(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str
    email: EmailStr
    subject: str
    message: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        cleaned = sanitize_text(value, 120)
        if len(cleaned) < 2:
            raise ValueError("Name must contain at least 2 characters.")
        return cleaned

    @field_validator("subject")
    @classmethod
    def validate_subject(cls, value: str) -> str:
        cleaned = sanitize_text(value, 120)
        if len(cleaned) < 2:
            raise ValueError("Choose or enter a valid subject.")
        return cleaned

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = sanitize_message(value, 4000)
        if len(cleaned) < 10:
            raise ValueError("Message must contain at least 10 characters.")
        if "http://" in cleaned.lower() or "https://" in cleaned.lower():
            raise ValueError("Links are not allowed in the message.")
        return cleaned


def sanitize_text(value: str, max_length: int) -> str:
    normalized = " ".join(str(value or "").replace("\x00", " ").split())[:max_length]
    return bleach.clean(normalized, tags=[], attributes={}, strip=True)


def sanitize_message(value: str, max_length: int) -> str:
    normalized = str(value or "").replace("\x00", " ").replace("\r\n", "\n").replace("\r", "\n").strip()[:max_length]
    return bleach.clean(normalized, tags=[], attributes={}, strip=True)


async def run_openai_moderation(text: str):
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(
            "https://api.openai.com/v1/moderations",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": os.getenv("OPENAI_MODERATION_MODEL", "omni-moderation-latest"),
                "input": text,
            },
        )
        response.raise_for_status()
        data = response.json()
        result = (data.get("results") or [{}])[0]
        scores = result.get("category_scores") or {}
        return {
            "source": "openai",
            "blocked": bool(result.get("flagged")),
            "score": max(scores.values()) if scores else 0,
        }


async def run_perspective_moderation(text: str):
    api_key = os.getenv("PERSPECTIVE_API_KEY")
    if not api_key:
        return None

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(
            f"https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key={api_key}",
            json={
                "comment": {"text": text},
                "languages": ["en"],
                "requestedAttributes": {"TOXICITY": {}},
            },
        )
        response.raise_for_status()
        data = response.json()
        score = data.get("attributeScores", {}).get("TOXICITY", {}).get("summaryScore", {}).get("value", 0)
        return {
            "source": "perspective",
            "blocked": score >= MODERATION_BLOCK_THRESHOLD,
            "score": score,
        }


async def run_cleantalk_moderation(text: str, email: str):
    api_key = os.getenv("CLEANTALK_API_KEY")
    if not api_key:
        return None

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(
            "https://moderate.cleantalk.org/api2.0",
            json={
                "auth_key": api_key,
                "message": text,
                "sender_email": email,
            },
        )
        response.raise_for_status()
        data = response.json()
        return {
            "source": "cleantalk",
            "blocked": bool(data.get("allow") == 0 or data.get("stop_queue")),
            "score": 1 if data.get("fast_submit") else 0,
        }


async def run_api_moderation(text: str, email: str):
    providers = [
        lambda: run_openai_moderation(text),
        lambda: run_perspective_moderation(text),
        lambda: run_cleantalk_moderation(text, email),
    ]

    for provider in providers:
        try:
            result = await provider()
            if result:
                return result
        except Exception as exc:  # noqa: BLE001
            print(f"Moderation provider failed: {exc}")

    return None


def run_library_moderation(text: str):
    blocked = profanity.contains_profanity(text)
    return {
        "source": "better_profanity",
        "blocked": blocked,
        "score": 1 if blocked else 0,
    }


def run_regex_moderation(text: str):
    blocked = bool(BANNED_REGEX.search(text))
    return {
        "source": "regex",
        "blocked": blocked,
        "score": 1 if blocked else 0,
    }


async def moderate_message(payload: ContactPayload):
    level1 = await run_api_moderation(payload.message, payload.email)
    if level1 and level1["blocked"]:
        return {"allowed": False, "level": 1, "source": level1["source"]}

    level2 = run_library_moderation(payload.message)
    if level2["blocked"]:
        return {"allowed": False, "level": 2, "source": level2["source"]}

    level3 = run_regex_moderation(payload.message)
    if level3["blocked"]:
        return {"allowed": False, "level": 3, "source": level3["source"]}

    return {"allowed": True, "source": (level1 or level2 or level3)["source"]}


def save_message(payload: ContactPayload, request: Request):
    MESSAGE_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    record = {
        "id": str(uuid4()),
        "createdAt": __import__("datetime").datetime.utcnow().isoformat() + "Z",
        "ip": request.client.host if request.client else "",
        "userAgent": request.headers.get("user-agent", ""),
        "name": payload.name,
        "email": payload.email,
        "subject": payload.subject,
        "message": payload.message,
    }
    with MESSAGE_LOG_PATH.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, ensure_ascii=False) + "\n")


def maybe_send_email(payload: ContactPayload):
    if os.getenv("MAIL_ENABLED", "false").lower() != "true":
        return

    message = EmailMessage()
    message["Subject"] = f"[Contact] {payload.subject}"
    message["From"] = os.getenv("MAIL_FROM")
    message["To"] = os.getenv("MAIL_TO")
    message["Reply-To"] = payload.email
    message.set_content(
        f"Name: {payload.name}\n"
        f"Email: {payload.email}\n"
        f"Subject: {payload.subject}\n\n"
        f"{payload.message}"
    )

    with smtplib.SMTP(os.getenv("MAIL_HOST"), int(os.getenv("MAIL_PORT", "587"))) as smtp:
        smtp.starttls()
        smtp.login(os.getenv("MAIL_USER"), os.getenv("MAIL_PASS"))
        smtp.send_message(message)


@app.get("/health")
async def health():
    return {"ok": True}


@app.post("/api/contact")
@limiter.limit(RATE_LIMIT)
async def contact(request: Request):
    try:
        payload = ContactPayload(**(await request.json()))
    except Exception as exc:  # noqa: BLE001
        return JSONResponse(
            status_code=400,
            content={"success": False, "message": str(exc)},
        )

    moderation = await moderate_message(payload)
    if not moderation["allowed"]:
        return JSONResponse(
            status_code=422,
            content={
                "success": False,
                "message": "Your message was blocked by content moderation.",
                "moderation": moderation,
            },
        )

    try:
        save_message(payload, request)
        maybe_send_email(payload)
    except Exception as exc:  # noqa: BLE001
        return JSONResponse(
            status_code=500,
            content={"success": False, "message": f"The server could not process the message: {exc}"},
        )

    return JSONResponse(
        status_code=201,
        content={
            "success": True,
            "message": "Your message has been received.",
            "moderation": moderation,
        },
    )

# Contact Form Backend Setup

This repository now includes:

- frontend form submission logic: `js/contact-form.js`
- Python FastAPI backend: `backend/python`

## Frontend

The existing HTML form layout was not changed. The frontend sends the form with `fetch()` to:

```txt
POST http://localhost:8000/api/contact
```

File:

- `js/contact-form.js`

If you want to point the frontend to another backend URL, define:

```html
<script>
  window.CONTACT_API_URL = "http://localhost:8000/api/contact";
</script>
```

before loading `js/contact-form.js`.

## Python FastAPI backend

Files:

- `backend/python/app.py`
- `backend/python/requirements.txt`
- `backend/python/.env.example`

### Install

```bash
cd backend/python
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

### Run

```bash
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

### Python moderation flow

1. Level 1: OpenAI / Perspective / CleanTalk if API keys are configured
2. Level 2: `better_profanity`
3. Level 3: regex fallback

## Security included

Both backend examples include:

- POST-only contact endpoint at `/api/contact`
- input validation for `name`, `email`, `subject`, `message`
- sanitization and XSS stripping
- email validation
- rate limiting
- CORS configuration
- content moderation before storing or sending
- optional email delivery
- JSON responses with clear errors

## Example moderation configuration

### Python `.env`

```env
PORT=8000
ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500
CONTACT_MESSAGE_LOG=./data/contact-messages.jsonl

MAIL_ENABLED=false
MAIL_HOST=smtp.example.com
MAIL_PORT=587
MAIL_USER=mailer@example.com
MAIL_PASS=super-secret-password
MAIL_FROM=website@example.com
MAIL_TO=sekretariat@nansen.edu.pl

OPENAI_API_KEY=
OPENAI_MODERATION_MODEL=omni-moderation-latest
PERSPECTIVE_API_KEY=
CLEANTALK_API_KEY=

MODERATION_BLOCK_THRESHOLD=0.85
RATE_LIMIT=10/minute
```

## API response examples

### Success

```json
{
  "success": true,
  "message": "Your message has been received."
}
```

### Validation error

```json
{
  "success": false,
  "message": "Enter a valid email address."
}
```

### Moderation blocked

```json
{
  "success": false,
  "message": "Your message was blocked by content moderation.",
  "moderation": {
    "allowed": false,
    "level": 2,
    "source": "better_profanity"
  }
}
```

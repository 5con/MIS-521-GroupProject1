# Clearlane API

FastAPI backend for the Clearlane demo platform.

## LLM assist (optional)

When `OPENAI_API_KEY` is set (see `OPENAI_MODEL`, default `gpt-4o-mini`):

| Endpoint | Purpose |
|----------|---------|
| `POST /v1/jobs/assist/structure` | NL → structured job |
| `POST /v1/assist/profile-refine` | Refine candidate text |
| `POST /v1/assist/profile-draft` | Candidate profile from free-text prompt |
| `POST /v1/assist/organization-profile` | Employer org blurb from notes |
| `GET /v1/discover/jobs` and `GET /v1/discover/jobs/{id}` | Batch **Why** interpretive summaries from grounded factors |

If the key is missing or a call fails, assists and Why summaries fall back to heuristics / templates (`usedLiveLlm: false` or Why `kind: heuristic`).

## Configuration

Copy `.env.example` to `.env` in this directory (or set variables in your process / Docker). See the root `README.md` for database and vector settings.

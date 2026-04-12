## Clearlane

Clearlane is a trust-first freelance marketplace demo built from the docs in `docs/`.

What is implemented:
- React + Vite frontend in `apps/web`
- FastAPI backend in `services/api`
- discovery with grounded Why panels
- employer NL to structured drafting and indexing status
- candidate apply and mismatch/dispute flows
- operator queue, lineage, and config tuning
- mock billing and integration stubs
- bash start, test, and deploy scripts

### Demo accounts

All accounts use password `demo1234`.

**Home page quick picks (three candidates + employer + operator):**

- **Candidates:** `jordan@clearlane.dev`, `alex@clearlane.dev`, `sam@clearlane.dev`
- **Employer:** `morgan@clearlane.dev`
- **Operator:** `riley@clearlane.dev`

**Additional seeded users (sign in manually for extra ranking / applicant diversity):**

- **Candidates:** `taylor@clearlane.dev`, `casey@clearlane.dev`
- **Employers (other orgs):** `dana@clearlane.dev`, `chris@clearlane.dev`, `jamie@clearlane.dev`

The seed includes jobs across multiple organizations (marketplace/React clusters, search/ML, logistics/Java outliers, analytics, creative roles), uneven applicant coverage, and a larger dispute queue (including reviewing / resolved / escalated).

### Optional OpenAI assist

With `OPENAI_API_KEY` set (default model `gpt-4o-mini`; override with `OPENAI_MODEL`):

- Job drafting — `POST /jobs/assist/structure`
- Candidate profile refine — `POST /assist/profile-refine`
- Candidate profile **draft from description** — `POST /assist/profile-draft`
- Employer organization copy — `POST /assist/organization-profile`
- Discovery **“Why” interpretive summaries** — generated in batch from grounded ranker factors on `GET /discover/jobs` and `GET /discover/jobs/{id}` when the key is present; otherwise a labeled template summary is used.

Without a key, the API uses local heuristics for assists and template summaries for Why. See [`services/api/.env.example`](services/api/.env.example).

### Local start

```bash
bash scripts/start.sh
```

- Web: `http://localhost:5173`
- API: `http://localhost:8000`

### Test

```bash
bash scripts/test.sh
```

### Docker deploy

```bash
bash scripts/deploy.sh
```

- Web: `http://localhost:8080`
- API: `http://localhost:8000`

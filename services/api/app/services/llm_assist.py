"""OpenAI-backed assist for job structuring and profile refinement with heuristic fallback."""

from __future__ import annotations

import json
import logging
import re
from typing import Any

from openai import OpenAI

logger = logging.getLogger(__name__)


def _heuristic_job_from_prompt(prompt: str) -> dict[str, Any]:
    text = prompt.strip()
    title = text.split("\n", 1)[0][:140] if text else "New freelance role"
    skills = re.findall(
        r"\b(?:React|TypeScript|Python|FastAPI|SQL|Design|Product|Search|Ranking|Data)\b",
        text,
        flags=re.IGNORECASE,
    )
    skills = list(dict.fromkeys(skill.title() for skill in skills)) or [
        "TypeScript",
        "React",
        "Product Thinking",
    ]
    sentences = [
        segment.strip() for segment in re.split(r"[.!?]\s+", text) if segment.strip()
    ]
    summary = (
        sentences[0]
        if sentences
        else "A trust-first freelance role created from natural language."
    )
    return {
        "title": title,
        "summary": summary,
        "location": "Remote",
        "remote": True,
        "employmentType": "Contract",
        "compensationMin": 80,
        "compensationMax": 130,
        "skills": skills,
        "responsibilities": sentences[1:4]
        or [
            "Ship product quality work",
            "Collaborate across functions",
            "Leave crisp documentation",
        ],
        "requirements": [
            "Comfort with ambiguity",
            "Strong communication",
            "Evidence-led product decisions",
        ],
        "placementType": "organic",
    }


def _heuristic_refine_profile(profile_text: str, full_name: str) -> dict[str, Any]:
    words = [
        segment.strip()
        for segment in profile_text.replace("\n", " ").split(".")
        if segment.strip()
    ]
    highlights = words[:3] or [
        "Trust-heavy delivery",
        "Clear communication",
        "Hybrid product execution",
    ]
    return {
        "headline": f"{full_name} - trust-first freelance operator",
        "summary": " ".join(f"{item}." for item in highlights),
        "suggestedBullets": [
            "Emphasize measurable outcomes and durable collaboration.",
            "Make your strongest stack signals explicit in the first paragraph.",
            "Call out how you work when matching is degraded or requirements are ambiguous.",
        ],
        "visibilityNote": "Draft refinements stay private until you save them into your profile.",
    }


def _coaching_for_heuristic_job(base: dict[str, Any]) -> tuple[str, list[str]]:
    skills_preview = ", ".join(base.get("skills", [])[:5])
    summary = (
        "Structured draft from your description using local heuristics (no live model). "
        f"Detected emphasis around: {skills_preview or 'general delivery'}."
    )
    tips = [
        "Tighten the summary to one concrete outcome the hire will own in 30 days.",
        "List must-have tools separately from nice-to-have so indexing stays honest.",
        "Add budget and timezone expectations if the role is contract-heavy.",
    ]
    return summary, tips


def _coaching_for_heuristic_profile() -> tuple[str, list[str]]:
    return (
        "Refinements use local text parsing. Add a live OpenAI key for richer coaching.",
        [
            "Lead with stack + domain (e.g. React + regulated markets).",
            "Add two quantified wins (latency, revenue, incident reduction).",
            "State how you want to work async vs meetings for trust with employers.",
        ],
    )


_JOB_JSON_INSTRUCTIONS = """You help employers turn rough role descriptions into structured job posts for a trust-first freelance marketplace.
Return a single JSON object with these keys (use camelCase exactly):
- title (string)
- summary (string, one short paragraph)
- location (string)
- remote (boolean)
- employmentType (string, e.g. Contract)
- compensationMin (integer, USD hourly low)
- compensationMax (integer, USD hourly high)
- skills (array of strings, 4-10 items)
- responsibilities (array of strings, 3-6 bullets)
- requirements (array of strings, 3-5 bullets)
- placementType (string: organic or sponsored)
- coachingSummary (string, 2-4 sentences: how this role reads to candidates and what to watch for)
- recommendations (array of strings, 3-5 concrete edits before publishing)

Infer reasonable compensation from seniority if not stated. Stay factual; do not invent company names."""


_PROFILE_JSON_INSTRUCTIONS = """You help candidates refine their freelance profile for a marketplace that emphasizes transparent matching.
Return a single JSON object with these keys (camelCase):
- headline (string, <= 140 chars)
- summary (string, 2-3 sentences)
- suggestedBullets (array of strings, 4-6 resume-style bullets)
- visibilityNote (string, one sentence on what stays private until they save)
- coachingSummary (string, paragraph of tailored advice)
- recommendations (array of strings, 3-5 actionable improvements)

Base output on the resume text provided; do not invent employers or credentials."""


def _normalize_job_payload(raw: dict[str, Any], fallback: dict[str, Any]) -> dict[str, Any]:
    out = dict(fallback)
    if isinstance(raw.get("title"), str):
        out["title"] = raw["title"][:160]
    if isinstance(raw.get("summary"), str):
        out["summary"] = raw["summary"]
    if isinstance(raw.get("location"), str):
        out["location"] = raw["location"]
    if isinstance(raw.get("remote"), bool):
        out["remote"] = raw["remote"]
    if isinstance(raw.get("employmentType"), str):
        out["employmentType"] = raw["employmentType"]
    for key in ("compensationMin", "compensationMax"):
        if isinstance(raw.get(key), int):
            out[key] = raw[key]
        elif isinstance(raw.get(key), float):
            out[key] = int(raw[key])
    if isinstance(raw.get("skills"), list):
        out["skills"] = [str(s) for s in raw["skills"] if s][:20]
    for arr_key in ("responsibilities", "requirements"):
        if isinstance(raw.get(arr_key), list):
            out[arr_key] = [str(s) for s in raw[arr_key] if s][:12]
    if isinstance(raw.get("placementType"), str) and raw["placementType"] in (
        "organic",
        "sponsored",
    ):
        out["placementType"] = raw["placementType"]
    cs = raw.get("coachingSummary")
    out["coachingSummary"] = cs if isinstance(cs, str) else ""
    rec = raw.get("recommendations")
    out["recommendations"] = [str(x) for x in rec] if isinstance(rec, list) else []
    return out


def _normalize_profile_payload(
    raw: dict[str, Any], fallback: dict[str, Any]
) -> dict[str, Any]:
    out = dict(fallback)
    if isinstance(raw.get("headline"), str):
        out["headline"] = raw["headline"][:160]
    if isinstance(raw.get("summary"), str):
        out["summary"] = raw["summary"]
    if isinstance(raw.get("suggestedBullets"), list):
        out["suggestedBullets"] = [str(s) for s in raw["suggestedBullets"] if s][:10]
    if isinstance(raw.get("visibilityNote"), str):
        out["visibilityNote"] = raw["visibilityNote"]
    cs = raw.get("coachingSummary")
    out["coachingSummary"] = cs if isinstance(cs, str) else ""
    rec = raw.get("recommendations")
    out["recommendations"] = [str(x) for x in rec] if isinstance(rec, list) else []
    return out


def structure_job_from_prompt(
    prompt: str, *, api_key: str | None, model: str
) -> dict[str, Any]:
    base = _heuristic_job_from_prompt(prompt)
    h_summary, h_tips = _coaching_for_heuristic_job(base)

    if not (api_key and api_key.strip()):
        result = {**base}
        result["coachingSummary"] = h_summary
        result["recommendations"] = h_tips
        result["usedLiveLlm"] = False
        result["model"] = None
        return result

    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _JOB_JSON_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": f"Role description:\n{prompt.strip() or '(empty)'}",
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        if not isinstance(parsed, dict):
            raise ValueError("expected JSON object")
        merged = _normalize_job_payload(parsed, base)
        if not merged.get("coachingSummary"):
            merged["coachingSummary"] = h_summary
        if not merged.get("recommendations"):
            merged["recommendations"] = h_tips
        merged["usedLiveLlm"] = True
        merged["model"] = model
        return merged
    except Exception as exc:
        logger.warning("OpenAI job assist failed, using heuristic: %s", exc)
        result = {**base}
        result["coachingSummary"] = h_summary
        result["recommendations"] = h_tips
        result["usedLiveLlm"] = False
        result["model"] = None
        return result


def refine_profile_assist(
    profile_text: str, full_name: str, *, api_key: str | None, model: str
) -> dict[str, Any]:
    base = _heuristic_refine_profile(profile_text, full_name)
    h_summary, h_tips = _coaching_for_heuristic_profile()

    if not (api_key and api_key.strip()):
        result = {**base}
        result["coachingSummary"] = h_summary
        result["recommendations"] = h_tips
        result["usedLiveLlm"] = False
        result["model"] = None
        return result

    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _PROFILE_JSON_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": f"Candidate name: {full_name}\n\nResume / profile text:\n{profile_text.strip() or '(empty)'}",
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        if not isinstance(parsed, dict):
            raise ValueError("expected JSON object")
        merged = _normalize_profile_payload(parsed, base)
        if not merged.get("coachingSummary"):
            merged["coachingSummary"] = h_summary
        if not merged.get("recommendations"):
            merged["recommendations"] = h_tips
        merged["usedLiveLlm"] = True
        merged["model"] = model
        return merged
    except Exception as exc:
        logger.warning(
            "OpenAI profile assist failed, using heuristic: %s", exc
        )
        result = {**base}
        result["coachingSummary"] = h_summary
        result["recommendations"] = h_tips
        result["usedLiveLlm"] = False
        result["model"] = None
        return result


_WHY_BATCH_INSTRUCTIONS = """You explain why specific job postings appear in a candidate's discovery feed for Clearlane, a trust-first freelance marketplace.

You receive JSON with viewerContext (may be anonymous) and jobs: each has jobId, title, summary, skills, placement, scores (organic/lexical/semantic), personalizationMode, and groundedFactors (label/detail objects from the ranker — treat these as facts).

For EVERY jobId, return one narrative object. Write 2-3 sentences per job that:
- Ground claims ONLY in the provided factors and scores; do not invent employers, degrees, or tools not implied by the text.
- If organic score is low or factors are thin, say the match is tentative or catalog-driven — transparency matters.
- Mention sponsored placement only when placement is "sponsored" (separate from organic fit).

Return a single JSON object: {"narratives": [{"jobId": "<uuid>", "summary": "<text>", "caveat": "<optional short hedge>"}]}
Include exactly one entry per input job, same jobIds, same order as input."""


def merge_why_narratives_llm(
    results: list[dict],
    viewer_context: dict[str, Any],
    *,
    api_key: str | None,
    model: str,
) -> None:
    """Mutates each result['why']['narrative'] when LLM succeeds and narrative is present."""
    if not results:
        return
    if not (api_key and api_key.strip()):
        return
    payload_jobs: list[dict[str, Any]] = []
    targets: list[dict] = []
    for item in results:
        why = item.get("why") or {}
        if why.get("narrative") is None:
            continue
        payload_jobs.append(
            {
                "jobId": item.get("jobId"),
                "title": item.get("title"),
                "summary": (item.get("summary") or "")[:400],
                "skills": (item.get("skills") or [])[:8],
                "placement": item.get("placement"),
                "scores": item.get("scores"),
                "personalizationMode": (item.get("capability") or {}).get(
                    "personalizationMode"
                ),
                "groundedFactors": why.get("factors") or [],
            }
        )
        targets.append(item)
    if not payload_jobs:
        return
    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _WHY_BATCH_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": json.dumps(
                        {"viewerContext": viewer_context, "jobs": payload_jobs},
                        default=str,
                    )[:120000],
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        rows = parsed.get("narratives") if isinstance(parsed, dict) else None
        if not isinstance(rows, list):
            raise ValueError("expected narratives array")
        by_id: dict[str, Any] = {}
        for row in rows:
            if isinstance(row, dict) and row.get("jobId"):
                by_id[str(row["jobId"])] = row
        for item in targets:
            jid = str(item.get("jobId"))
            row = by_id.get(jid)
            if not row:
                continue
            summary = row.get("summary")
            if not isinstance(summary, str) or not summary.strip():
                continue
            caveat = row.get("caveat")
            detail = summary.strip()
            if isinstance(caveat, str) and caveat.strip():
                detail = f"{detail} {caveat.strip()}"
            item["why"]["narrative"] = {
                "label": "Assist summary",
                "detail": detail[:1200],
                "kind": "llm-assisted",
            }
    except Exception as exc:
        logger.warning("OpenAI why narrative batch failed: %s", exc)


_DISCOVER_FIT_INSTRUCTIONS = """You score how well a freelance job fits a candidate for Clearlane discovery ranking.

You receive JSON: viewerContext and jobs[]. Each job has jobId, title, summary, skills, deterministicOrganic (0-1 ranker score from lexical+embedding+structured signals), and candidateProfile (headline, summary, skills).

For every jobId return fitScore (number 0-1, independent judgment that can disagree slightly with deterministicOrganic) and rationale (one short sentence, grounded in the texts).

Return JSON: {"fits": [{"jobId": "<uuid>", "fitScore": 0.0, "rationale": "..."}]}
Same order and count as input jobs."""


def merge_discover_llm_fit(
    results: list[dict],
    viewer_context: dict[str, Any],
    *,
    config: Any,
    api_key: str | None,
    model: str,
) -> None:
    """Blend LLM fit into scores.organic using config.llm_fit_weight; mutates results."""
    w = float(getattr(config, "llm_fit_weight", 0.2) or 0.0)
    w = max(0.0, min(1.0, w))
    if not results:
        return
    for item in results:
        scores = item.setdefault("scores", {})
        det = float(scores.get("deterministicOrganic", scores.get("organic", 0.0)))
        scores["deterministicOrganic"] = det
        scores["llmFit"] = None
        scores["organic"] = det

    if w <= 0 or not (api_key and api_key.strip()):
        return

    mode = (viewer_context.get("role") or "") if isinstance(viewer_context, dict) else ""
    if mode != "candidate":
        return

    payload_jobs: list[dict[str, Any]] = []
    targets: list[dict] = []
    for item in results:
        cap = item.get("capability") or {}
        if cap.get("personalizationMode") != "personalized":
            continue
        scores = item.get("scores") or {}
        payload_jobs.append(
            {
                "jobId": item.get("jobId"),
                "title": item.get("title"),
                "summary": (item.get("summary") or "")[:500],
                "skills": (item.get("skills") or [])[:12],
                "deterministicOrganic": scores.get("deterministicOrganic"),
                "candidateProfile": {
                    "headline": viewer_context.get("headline"),
                    "summary": viewer_context.get("summary"),
                    "skills": viewer_context.get("skillsSample") or [],
                },
            }
        )
        targets.append(item)
    if not payload_jobs:
        return
    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _DISCOVER_FIT_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": json.dumps(
                        {"viewerContext": viewer_context, "jobs": payload_jobs},
                        default=str,
                    )[:120000],
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        rows = parsed.get("fits") if isinstance(parsed, dict) else None
        if not isinstance(rows, list):
            raise ValueError("expected fits array")
        by_id: dict[str, Any] = {}
        for row in rows:
            if isinstance(row, dict) and row.get("jobId"):
                by_id[str(row["jobId"])] = row
        for item in targets:
            jid = str(item.get("jobId"))
            row = by_id.get(jid)
            if not row:
                continue
            raw = row.get("fitScore")
            try:
                llm = float(raw)
            except (TypeError, ValueError):
                continue
            llm = max(0.0, min(1.0, llm))
            scores = item.setdefault("scores", {})
            det = float(scores.get("deterministicOrganic", 0.0))
            scores["llmFit"] = round(llm, 3)
            scores["organic"] = round((1.0 - w) * det + w * llm, 3)
            lineage = item.setdefault("lineage", {})
            lineage["llmFit"] = scores["llmFit"]
            lineage["deterministicOrganic"] = det
    except Exception as exc:
        logger.warning("OpenAI discover fit batch failed: %s", exc)


_APPLICANT_FIT_INSTRUCTIONS = """You score how well a candidate fits a posted freelance role for an employer view (display only, not a hiring decision).

Input JSON has "pairs": [{applicationId, jobText, candidateText}, ...].

Return JSON: {"fits": [{"applicationId": "<uuid>", "fitScore": 0.0, "rationale": "one sentence"}]}
Include every applicationId once; fitScore 0-1 grounded in the texts."""


def merge_applicant_ai_fit_batch(
    db: Any,
    job: Any,
    rows: list[dict],
    *,
    api_key: str | None,
    model: str,
) -> None:
    from app.models import Application

    if not rows or not (api_key and api_key.strip()):
        for row in rows:
            row["aiFitScore"] = None
            row["aiFitRationale"] = None
        return

    job_text = "\n".join(
        [
            job.title,
            job.summary,
            " ".join(job.skills or []),
            " ".join(job.requirements or []),
        ]
    )[:4000]

    payload: list[dict[str, Any]] = []
    app_by_id: dict[str, Application] = {}
    for row in rows:
        aid = row.get("id")
        if not aid:
            row["aiFitScore"] = None
            row["aiFitRationale"] = None
            continue
        application = db.get(Application, aid)
        if not application:
            row["aiFitScore"] = None
            row["aiFitRationale"] = None
            continue
        app_by_id[str(aid)] = application
        cache = application.ai_fit_cache or {}
        if (
            isinstance(cache, dict)
            and cache.get("jobVersionId") == row.get("jobVersionId")
            and cache.get("score") is not None
        ):
            row["aiFitScore"] = float(cache["score"])
            row["aiFitRationale"] = str(cache.get("rationale") or "")
            continue
        cand = row.get("candidate") or {}
        candidate_text = "\n".join(
            [
                str(cand.get("headline") or ""),
                " ".join(cand.get("skills") or []),
            ]
        )[:2000]
        payload.append(
            {
                "applicationId": aid,
                "jobText": job_text,
                "candidateText": candidate_text,
            }
        )

    if not payload:
        return

    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _APPLICANT_FIT_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": json.dumps({"pairs": payload}, default=str)[:120000],
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        fits = parsed.get("fits") if isinstance(parsed, dict) else None
        if not isinstance(fits, list):
            raise ValueError("expected fits")
        by_aid: dict[str, Any] = {}
        for fit in fits:
            if isinstance(fit, dict) and fit.get("applicationId"):
                by_aid[str(fit["applicationId"])] = fit
        for row in rows:
            aid = str(row.get("id") or "")
            if not aid:
                continue
            if row.get("aiFitScore") is not None and "aiFitRationale" in row:
                continue
            fit = by_aid.get(aid)
            if not fit:
                row["aiFitScore"] = None
                row["aiFitRationale"] = None
                continue
            try:
                fs = float(fit.get("fitScore", 0))
            except (TypeError, ValueError):
                fs = 0.0
            fs = max(0.0, min(1.0, fs))
            rat = fit.get("rationale")
            rationale = str(rat).strip() if isinstance(rat, str) else ""
            row["aiFitScore"] = round(fs, 3)
            row["aiFitRationale"] = rationale
            application = app_by_id.get(aid)
            if application:
                application.ai_fit_cache = {
                    "jobVersionId": row.get("jobVersionId"),
                    "score": row["aiFitScore"],
                    "rationale": rationale,
                }
                db.add(application)
    except Exception as exc:
        logger.warning("OpenAI applicant fit batch failed: %s", exc)
        for row in rows:
            if row.get("aiFitScore") is None:
                row["aiFitScore"] = None
                row["aiFitRationale"] = None


_PROFILE_FROM_PROMPT_INSTRUCTIONS = """You draft a freelance candidate profile from the user's free-text description for Clearlane.
Return JSON (camelCase keys):
- headline (string, <=140 chars)
- summary (string, 2-4 sentences)
- skills (array of strings, 5-12)
- preferredRoles (array of strings, 2-6 job titles they want)
- rateMin (integer USD/hr lower bound, realistic)
- rateMax (integer USD/hr upper bound, >= rateMin)
- resumeText (string, short first-person bio paragraph suitable for resume_text field)
- coachingSummary (string)
- recommendations (array of strings, 3-5 bullets)
Do not invent employers, degrees, or certifications not implied by the prompt."""


def profile_from_prompt_assist(
    prompt: str, full_name: str, *, api_key: str | None, model: str
) -> dict[str, Any]:
    text = (prompt or "").strip()
    base = _heuristic_refine_profile(text or "Experienced freelance operator.", full_name)
    base["skills"] = re.findall(
        r"\b(?:React|TypeScript|Python|FastAPI|SQL|Design|Product|Search|Ranking|Data|Java|Go|AWS)\b",
        text,
        flags=re.IGNORECASE,
    )
    base["skills"] = list(dict.fromkeys(s.title() for s in base["skills"])) or [
        "TypeScript",
        "Product",
    ]
    base["preferredRoles"] = ["Software engineer", "Contractor"]
    base["rateMin"] = 70
    base["rateMax"] = 120
    base["resumeText"] = text[:2000] if text else base["summary"]
    h_summary, h_tips = _coaching_for_heuristic_profile()

    if not (api_key and api_key.strip()):
        out = {**base}
        out["coachingSummary"] = h_summary
        out["recommendations"] = h_tips
        out["usedLiveLlm"] = False
        out["model"] = None
        return out

    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _PROFILE_FROM_PROMPT_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": f"Candidate display name: {full_name}\n\nSelf-description:\n{text or '(empty)'}",
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        if not isinstance(parsed, dict):
            raise ValueError("expected JSON object")
        out = {**base}
        for key, src in (
            ("headline", "headline"),
            ("summary", "summary"),
            ("resumeText", "resumeText"),
            ("coachingSummary", "coachingSummary"),
        ):
            v = parsed.get(src)
            if isinstance(v, str) and v.strip():
                out[key] = v.strip()[:4000] if key == "resumeText" else v.strip()[:500]
        sk = parsed.get("skills")
        if isinstance(sk, list):
            out["skills"] = [str(s) for s in sk if s][:20]
        pr = parsed.get("preferredRoles")
        if isinstance(pr, list):
            out["preferredRoles"] = [str(s) for s in pr if s][:12]
        for rk, ik in (("rateMin", "rateMin"), ("rateMax", "rateMax")):
            v = parsed.get(ik)
            if isinstance(v, int):
                out[rk] = v
            elif isinstance(v, float):
                out[rk] = int(v)
        rec = parsed.get("recommendations")
        out["recommendations"] = (
            [str(x) for x in rec] if isinstance(rec, list) else h_tips
        )
        if not out.get("coachingSummary"):
            out["coachingSummary"] = h_summary
        out["usedLiveLlm"] = True
        out["model"] = model
        return out
    except Exception as exc:
        logger.warning("OpenAI profile-from-prompt failed: %s", exc)
        out = {**base}
        out["coachingSummary"] = h_summary
        out["recommendations"] = h_tips
        out["usedLiveLlm"] = False
        out["model"] = None
        return out


_ORG_ASSIST_INSTRUCTIONS = """You refine employer organization blurbs for a freelance marketplace employer profile.
Return JSON (camelCase):
- summary (string, 2-4 sentences: who they hire, how they work)
- industry (string, short label e.g. "FinTech")
- hiringFocus (string, one sentence on typical contract roles)
- coachingSummary (string)
- recommendations (array of strings, 3-5 edits)
Stay factual; do not invent company names beyond what is given."""


def organization_profile_assist(
    prompt: str, organization_name: str, *, api_key: str | None, model: str
) -> dict[str, Any]:
    text = (prompt or "").strip()
    base = {
        "summary": text[:500]
        if text
        else f"{organization_name} hires trusted freelance operators.",
        "industry": "Software",
        "hiringFocus": "Product and engineering contract roles.",
        "coachingSummary": "Local draft from your notes. Add an API key for live assist.",
        "recommendations": [
            "Name the problems contractors own in the first sentence.",
            "Add timezone, stack, and engagement length expectations.",
            "Clarify how you run discovery and disputes with candidates.",
        ],
        "usedLiveLlm": False,
        "model": None,
    }
    if not (api_key and api_key.strip()):
        return base
    try:
        client = OpenAI(api_key=api_key.strip())
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": _ORG_ASSIST_INSTRUCTIONS},
                {
                    "role": "user",
                    "content": f"Organization name: {organization_name}\n\nNotes:\n{text or '(empty)'}",
                },
            ],
            response_format={"type": "json_object"},
        )
        content = completion.choices[0].message.content
        if not content:
            raise ValueError("empty completion")
        parsed = json.loads(content)
        if not isinstance(parsed, dict):
            raise ValueError("expected JSON object")
        out = {**base}
        for k in ("summary", "industry", "hiringFocus", "coachingSummary"):
            v = parsed.get(k)
            if isinstance(v, str) and v.strip():
                out[k] = v.strip()[:2000]
        rec = parsed.get("recommendations")
        if isinstance(rec, list):
            out["recommendations"] = [str(x) for x in rec if x][:8]
        out["usedLiveLlm"] = True
        out["model"] = model
        return out
    except Exception as exc:
        logger.warning("OpenAI org assist failed: %s", exc)
        return base

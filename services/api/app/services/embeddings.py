"""OpenAI text embeddings with L2 normalization for cosine similarity."""

from __future__ import annotations

import logging
import math
from typing import Sequence

from openai import OpenAI

from app.config import get_settings

logger = logging.getLogger(__name__)


def _l2_normalize(vec: list[float]) -> list[float]:
    s = math.sqrt(sum(x * x for x in vec))
    if s <= 0:
        return vec
    return [x / s for x in vec]


def cosine_similarity(a: Sequence[float], b: Sequence[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    return float(sum(x * y for x, y in zip(a, b, strict=True)))


def embed_texts(texts: list[str], *, api_key: str | None, model: str | None) -> list[list[float] | None]:
    """Batch-embed; returns aligned list (None entries on skip/failure)."""
    if not texts:
        return []
    key = (api_key or "").strip()
    if not key:
        return [None] * len(texts)
    m = model or get_settings().openai_embedding_model
    try:
        client = OpenAI(api_key=key)
        # OpenAI allows batch input
        resp = client.embeddings.create(model=m, input=texts)
        by_index: dict[int, list[float]] = {}
        for item in resp.data:
            raw = list(item.embedding)
            by_index[item.index] = _l2_normalize(raw)
        return [by_index.get(i) for i in range(len(texts))]
    except Exception as exc:
        logger.warning("Embedding batch failed: %s", exc)
        return [None] * len(texts)


def embed_single(text: str, *, api_key: str | None, model: str | None) -> list[float] | None:
    out = embed_texts([text], api_key=api_key, model=model)
    return out[0] if out else None

from __future__ import annotations

import re
from collections import Counter

from app.adapters.vector import VectorDocument
from app.config import get_settings
from app.services.embeddings import cosine_similarity, embed_single


TOKEN_RE = re.compile(r"[a-z0-9+#.-]{2,}")


def _token_counter(*parts: str) -> Counter[str]:
    tokens: list[str] = []
    for part in parts:
        tokens.extend(TOKEN_RE.findall(part.lower()))
    return Counter(tokens)


def _document_text(document: VectorDocument) -> str:
    return "\n".join(
        [
            document.title,
            document.summary,
            " ".join(document.skills),
            " ".join(document.requirements),
            " ".join(document.responsibilities),
            document.location,
        ]
    )


class DemoVectorStoreAdapter:
    """In-memory job vectors with cosine similarity; neighbors from token overlap."""

    name = "demo-vector-cosine"

    def __init__(self) -> None:
        self._documents: dict[str, tuple[VectorDocument, Counter[str]]] = {}
        self._vectors: dict[str, list[float]] = {}

    def reset(self) -> None:
        self._documents = {}
        self._vectors = {}

    def upsert_job_version(self, document: VectorDocument) -> None:
        counter = _token_counter(
            document.title,
            document.summary,
            " ".join(document.skills),
            " ".join(document.requirements),
            " ".join(document.responsibilities),
            document.location,
        )
        self._documents[document.job_version_id] = (document, counter)
        settings = get_settings()
        text = _document_text(document)
        vec = embed_single(
            text,
            api_key=settings.openai_api_key,
            model=settings.openai_embedding_model,
        )
        if vec:
            self._vectors[document.job_version_id] = vec
        else:
            self._vectors.pop(document.job_version_id, None)

    def remove_job_version(self, job_version_id: str) -> None:
        self._documents.pop(job_version_id, None)
        self._vectors.pop(job_version_id, None)

    def semantic_score(
        self,
        job_version_id: str,
        query_text: str,
        *,
        query_embedding: list[float] | None = None,
    ) -> tuple[float, list[str]]:
        payload = self._documents.get(job_version_id)
        if not payload:
            return 0.0, []

        _document, doc_counter = payload
        job_vec = self._vectors.get(job_version_id)
        q_emb = query_embedding
        settings = get_settings()
        if q_emb is None and query_text.strip():
            q_emb = embed_single(
                query_text.strip(),
                api_key=settings.openai_api_key,
                model=settings.openai_embedding_model,
            )

        neighbors: list[str] = []
        query_counter = _token_counter(query_text)
        if query_counter and doc_counter:
            shared = doc_counter & query_counter
            neighbors = [term for term, _count in shared.most_common(4)]

        if job_vec and q_emb:
            score = round(float(cosine_similarity(q_emb, job_vec)), 3)
            score = max(0.0, min(1.0, (score + 1.0) / 2.0))
            return score, neighbors

        return 0.0, neighbors

    def iter_indexed_embeddings(self) -> Iterator[tuple[str, list[float]]]:
        for vid, vec in self._vectors.items():
            yield vid, vec

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterator, Protocol


@dataclass(slots=True)
class VectorDocument:
    job_id: str
    job_version_id: str
    title: str
    summary: str
    skills: list[str]
    requirements: list[str]
    responsibilities: list[str]
    location: str


class VectorStoreAdapter(Protocol):
    name: str

    def reset(self) -> None: ...

    def upsert_job_version(self, document: VectorDocument) -> None: ...

    def remove_job_version(self, job_version_id: str) -> None: ...

    def semantic_score(
        self,
        job_version_id: str,
        query_text: str,
        *,
        query_embedding: list[float] | None = None,
    ) -> tuple[float, list[str]]: ...

    def iter_indexed_embeddings(self) -> Iterator[tuple[str, list[float]]]: ...

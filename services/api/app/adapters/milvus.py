from __future__ import annotations

from collections.abc import Iterator

from app.adapters.demo_vector import DemoVectorStoreAdapter
from app.adapters.vector import VectorDocument


class MilvusVectorStoreAdapter(DemoVectorStoreAdapter):
    """Milvus wiring placeholder; dense cosine uses in-process store like demo."""

    name = "milvus-adapter"

    def __init__(self, endpoint: str | None, collection_name: str) -> None:
        super().__init__()
        self.endpoint = endpoint
        self.collection_name = collection_name

    def upsert_job_version(self, document: VectorDocument) -> None:
        super().upsert_job_version(document)

    def iter_indexed_embeddings(self) -> Iterator[tuple[str, list[float]]]:
        yield from super().iter_indexed_embeddings()

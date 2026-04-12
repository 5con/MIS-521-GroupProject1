from functools import lru_cache

from app.adapters.demo_vector import DemoVectorStoreAdapter
from app.adapters.milvus import MilvusVectorStoreAdapter
from app.adapters.vector import VectorStoreAdapter
from app.config import get_settings


@lru_cache
def get_vector_store() -> VectorStoreAdapter:
    settings = get_settings()
    if settings.vector_backend == "milvus":
        return MilvusVectorStoreAdapter(
            endpoint=settings.milvus_endpoint,
            collection_name=settings.milvus_collection,
        )
    return DemoVectorStoreAdapter()

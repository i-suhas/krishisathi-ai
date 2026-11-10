
from backend.rag.embeddings import EmbeddingEngine
from backend.rag.vector_store import VectorStore


class Retriever:
    """Search agricultural knowledge using semantic similarity."""

    def __init__(
        self,
        embedding_engine: EmbeddingEngine | None = None,
        vector_store: VectorStore | None = None
    ):
        self.embedding_engine = (
            embedding_engine or EmbeddingEngine()
        )

        self.vector_store = (
            vector_store or VectorStore()
        )

    def search(
        self,
        question: str,
        top_k: int = 5,
        language: str | None = None
    ) -> list[dict]:

        if not question.strip():
            raise ValueError("Question cannot be empty.")

        # Step 1: Convert question into a vector.
        query_embedding = (
            self.embedding_engine.embed_query(question)
        )

        # Step 2: Apply optional language filter.
        where = None

        if language:
            where = {"language": language.lower()}

        # Step 3: Search ChromaDB.
        results = self.vector_store.query(
            query_embedding=query_embedding,
            top_k=top_k,
            where=where
        )

        retrieved = []

        # Step 4: Format retrieved results.
        for index, content in enumerate(
            results["documents"][0]
        ):

            metadata = results["metadatas"][0][index]

            distance = results["distances"][0][index]

            retrieved.append({
                "content": content,
                "source": metadata.get(
                    "source", "Unknown"
                ),
                "title": metadata.get(
                    "title", "Untitled"
                ),
                "page": metadata.get("page"),
                "language": metadata.get(
                    "language", "unknown"
                ),
                "similarity": round(
                    1 - distance, 4
                ),
                "metadata": metadata
            })

        return retrieved

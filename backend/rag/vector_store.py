
from pathlib import Path
import chromadb


class VectorStore:
    """Persistent vector database for KrishiSathi AI."""

    def __init__(
        self,
        persist_directory: str = "data/vector_db",
        collection_name: str = "krishisathi_agri_knowledge"
    ):
        self.persist_directory = str(
            Path(persist_directory)
        )

        Path(self.persist_directory).mkdir(
            parents=True,
            exist_ok=True
        )

        self.client = chromadb.PersistentClient(
            path=self.persist_directory
        )

        self.collection = self.client.get_or_create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"}
        )

    @staticmethod
    def clean_metadata(metadata: dict) -> dict:
        """Retain values supported by ChromaDB metadata."""

        cleaned = {}

        for key, value in metadata.items():

            if value is None:
                continue

            if isinstance(value, (str, int, float, bool)):
                cleaned[key] = value

        return cleaned

    def upsert_chunks(
        self,
        chunks: list[dict],
        embeddings: list[list[float]]
    ) -> None:
        """Store or update document chunks and embeddings."""

        if len(chunks) != len(embeddings):
            raise ValueError(
                "Number of chunks and embeddings must match."
            )

        if not chunks:
            return

        ids = []
        documents = []
        metadatas = []

        for index, chunk in enumerate(chunks):

            metadata = chunk["metadata"]

            document_id = metadata.get(
                "document_id", "unknown"
            )

            page = metadata.get("page", 0)

            chunk_index = metadata.get(
                "chunk_index", index
            )

            chunk_id = (
                f"{document_id}_{page}_{chunk_index}"
            )

            ids.append(chunk_id)
            documents.append(chunk["content"])

            metadatas.append(
                self.clean_metadata(metadata)
            )

        self.collection.upsert(
            ids=ids,
            documents=documents,
            metadatas=metadatas,
            embeddings=embeddings
        )

    def count(self) -> int:
        """Return total number of stored chunks."""

        return self.collection.count()

    def query(
        self,
        query_embedding: list[float],
        top_k: int = 5,
        where: dict | None = None
    ) -> dict:
        """Retrieve the most similar document chunks."""

        if top_k < 1:
            raise ValueError("top_k must be at least 1.")

        total_chunks = self.collection.count()

        if total_chunks == 0:
            return {
                "ids": [[]],
                "documents": [[]],
                "metadatas": [[]],
                "distances": [[]]
            }

        arguments = {
            "query_embeddings": [query_embedding],
            "n_results": min(top_k, total_chunks)
        }

        if where:
            arguments["where"] = where

        return self.collection.query(**arguments)

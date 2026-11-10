
from sentence_transformers import SentenceTransformer


class EmbeddingEngine:
    """
    Converts agricultural documents and questions
    into multilingual numerical vectors.
    """

    def __init__(
        self,
        model_name: str = "intfloat/multilingual-e5-small"
    ):
        self.model_name = model_name

        print(f"Loading embedding model: {model_name}")

        self.model = SentenceTransformer(
            model_name,
            device="cpu"
        )

        print("Embedding model loaded successfully.")

    def embed_documents(
        self,
        texts: list[str]
    ) -> list[list[float]]:
        """Generate embeddings for document chunks."""

        if not texts:
            return []

        prepared_texts = [
            f"passage: {text.strip()}"
            for text in texts
        ]

        embeddings = self.model.encode(
            prepared_texts,
            batch_size=16,
            show_progress_bar=True,
            normalize_embeddings=True,
            convert_to_numpy=True
        )

        return embeddings.tolist()

    def embed_query(self, query: str) -> list[float]:
        """Generate an embedding for a user's question."""

        if not query.strip():
            raise ValueError("Query cannot be empty.")

        prepared_query = f"query: {query.strip()}"

        embedding = self.model.encode(
            prepared_query,
            normalize_embeddings=True,
            convert_to_numpy=True
        )

        return embedding.tolist()

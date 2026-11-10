
import argparse

from backend.rag.ingestion import load_chunks
from backend.rag.embeddings import EmbeddingEngine
from backend.rag.vector_store import VectorStore


def main():

    parser = argparse.ArgumentParser(
        description="Build KrishiSathi AI vector database."
    )

    parser.add_argument(
        "--input",
        default="data/processed/chunks.jsonl"
    )

    parser.add_argument(
        "--batch-size",
        type=int,
        default=16
    )

    args = parser.parse_args()

    if args.batch_size < 1:
        raise ValueError("Batch size must be positive.")

    # Step 1: Load Phase 2 chunks.
    chunks = load_chunks(args.input)

    if not chunks:
        raise ValueError(
            "No chunks found. Run Phase 2 ingestion first."
        )

    print(f"Loaded {len(chunks)} chunks.")

    # Step 2: Initialize embedding model and database.
    embedding_engine = EmbeddingEngine()
    vector_store = VectorStore()

    # Step 3: Process chunks in batches.
    for start in range(0, len(chunks), args.batch_size):

        batch = chunks[start:start + args.batch_size]

        texts = [
            chunk["content"]
            for chunk in batch
        ]

        embeddings = embedding_engine.embed_documents(
            texts
        )

        # Step 4: Save vectors and metadata.
        vector_store.upsert_chunks(
            chunks=batch,
            embeddings=embeddings
        )

        processed = min(
            start + len(batch),
            len(chunks)
        )

        print(
            f"Processed {processed}/{len(chunks)} chunks."
        )

    print("\nVector database built successfully.")

    print(
        "Total stored chunks:",
        vector_store.count()
    )


if __name__ == "__main__":
    main()

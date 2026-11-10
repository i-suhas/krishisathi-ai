
from langchain_text_splitters import RecursiveCharacterTextSplitter


def create_chunks(
    pages: list[dict],
    chunk_size: int = 1200,
    chunk_overlap: int = 200
) -> list[dict]:
    """
    Split extracted PDF pages into smaller text chunks.
    Preserve document and page metadata.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive.")

    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError(
            "chunk_overlap must be non-negative and smaller than chunk_size."
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
        add_start_index=True
    )

    all_chunks = []

    for page in pages:
        content = page.get("content", "").strip()

        if not content:
            continue

        documents = splitter.create_documents(
            texts=[content],
            metadatas=[{
                "document_id": page["document_id"],
                "source": page["source"],
                "title": page["title"],
                "page": page["page"],
                "total_pages": page["total_pages"],
                "language": page["language"],
                "file_type": page["file_type"]
            }]
        )

        for chunk_index, document in enumerate(documents):
            all_chunks.append({
                "content": document.page_content,
                "metadata": {
                    **document.metadata,
                    "chunk_index": chunk_index,
                    "start_index": document.metadata.get(
                        "start_index", 0
                    )
                }
            })

    return all_chunks


def build_context(
    documents: list[dict],
    max_documents: int = 4,
    max_chars_per_document: int = 1800
) -> tuple[str, list[dict]]:
    """
    Prepare retrieved documents for grounded generation.
    Assign source identifiers for citations.
    """

    selected = documents[:max_documents]

    context_parts = []
    sources = []

    for index, document in enumerate(selected, start=1):

        source_id = f"S{index}"

        content = document["content"][:max_chars_per_document]

        source = {
            "id": source_id,
            "source": document.get("source", "Unknown"),
            "title": document.get("title", "Untitled"),
            "page": document.get("page"),
            "language": document.get("language", "unknown"),
            "similarity": document.get("similarity")
        }

        sources.append(source)

        context_parts.append(
            f"""
[{source_id}]
Document: {source['source']}
Title: {source['title']}
Page: {source['page']}
Language: {source['language']}

Content:
{content}
"""
        )

    return "\n\n".join(context_parts), sources


from backend.rag.retrieval import Retriever


def main():

    print("=" * 60)
    print("KRISHISATHI AI - SEMANTIC RETRIEVAL")
    print("=" * 60)

    retriever = Retriever()

    print(
        "\nStored document chunks:",
        retriever.vector_store.count()
    )

    if retriever.vector_store.count() == 0:
        print(
            "\nNo documents found. "
            "Build the vector database first."
        )
        return

    print("\nEnter 'exit' to stop.")

    while True:

        question = input(
            "\nAsk an agricultural question: "
        ).strip()

        if question.lower() in {"exit", "quit"}:
            break

        if not question:
            print("Please enter a question.")
            continue

        language = input(
            "Language filter (english/kannada/all): "
        ).strip().lower()

        if language == "all":
            language = None

        try:
            results = retriever.search(
                question=question,
                top_k=3,
                language=language
            )

            if not results:
                print("\nNo relevant passages found.")
                continue

            print("\nRETRIEVED EVIDENCE")
            print("-" * 60)

            for rank, result in enumerate(
                results, start=1
            ):

                print(f"\nResult {rank}")
                print("Title:", result["title"])
                print("Source:", result["source"])
                print("Page:", result["page"])
                print("Language:", result["language"])
                print(
                    "Similarity:",
                    result["similarity"]
                )
                print("\nContent:")
                print(result["content"])

                print("-" * 60)

        except Exception as error:
            print("Retrieval error:", error)


if __name__ == "__main__":
    main()

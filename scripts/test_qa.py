
from backend.graph.workflow import create_qa_graph


def main():

    graph = create_qa_graph()

    questions = [
        "What are the water management practices for paddy cultivation?",

        "ಭತ್ತದ ಬೆಳೆಯಲ್ಲಿ ನೀರಿನ ನಿರ್ವಹಣೆ ಹೇಗೆ ಮಾಡಬೇಕು?"
    ]

    for question in questions:

        print("\n" + "=" * 70)
        print("QUESTION:", question)
        print("=" * 70)

        result = graph.invoke({
            "question": question
        })

        print("\nANSWER:\n")
        print(result.get("answer", "No answer generated"))

        print("\nSTATUS:")
        print(result.get("status"))

        print("\nSOURCES:")

        for source in result.get("sources", []):

            print(
                f"{source['source_id']} "
                f"{source['source']} "
                f"| Page: {source['page']} "
                f"| Language: {source['language']}"
            )

            if source.get("similarity") is not None:
                print(
                    f"  Similarity: "
                    f"{source['similarity']}"
                )


if __name__ == "__main__":
    main()

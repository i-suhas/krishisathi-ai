
import argparse
from pathlib import Path

from backend.rag.ingestion import process_pdf, save_chunks


def main():
    parser = argparse.ArgumentParser(
        description="Ingest agricultural PDF documents."
    )

    parser.add_argument(
        "--input",
        default="data/knowledge_base",
        help="Directory containing agricultural PDFs."
    )

    parser.add_argument(
        "--output",
        default="data/processed/chunks.jsonl",
        help="Output JSONL file."
    )

    args = parser.parse_args()

    input_directory = Path(args.input)

    if not input_directory.exists():
        raise FileNotFoundError(
            f"Knowledge base directory not found: {input_directory}"
        )

    pdf_files = list(input_directory.rglob("*.pdf"))

    if not pdf_files:
        print("No PDF documents found.")
        return

    all_chunks = []

    for pdf_file in pdf_files:
        print(f"\nProcessing: {pdf_file}")

        try:
            chunks = process_pdf(pdf_file)
            all_chunks.extend(chunks)

            print(f"Generated {len(chunks)} chunks.")

        except Exception as error:
            print(f"Failed to process {pdf_file}: {error}")

    if not all_chunks:
        raise RuntimeError(
            "No chunks were generated. Check your PDF files."
        )

    save_chunks(all_chunks, args.output)

    print("\nIngestion completed.")
    print("Documents found:", len(pdf_files))
    print("Total chunks:", len(all_chunks))
    print("Output:", args.output)


if __name__ == "__main__":
    main()

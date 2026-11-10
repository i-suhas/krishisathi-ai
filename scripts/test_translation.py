
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from IndicTransToolkit import IndicProcessor

MODEL_NAME = "ai4bharat/indictrans2-en-indic-dist-200M"

SOURCE_LANGUAGE = "eng_Latn"
TARGET_LANGUAGE = "kan_Knda"
DEVICE = "cpu"

def main():
    print("=" * 60)
    print("KrishiSathi AI - IndicTrans2 Translation Test")
    print("=" * 60)

    # 1. Initialize IndicProcessor
    print("\n[1/4] Initializing IndicProcessor...")
    processor = IndicProcessor(inference=True)
    print("IndicProcessor initialized.")

    # 2. Load tokenizer and model
    print("\n[2/4] Loading translation model...")
    print("First run may download model files. Please wait.")

    tokenizer = AutoTokenizer.from_pretrained(
        MODEL_NAME,
        trust_remote_code=True
    )

    model = AutoModelForSeq2SeqLM.from_pretrained(
        MODEL_NAME,
        trust_remote_code=True
    ).to(DEVICE)

    model.eval()
    print("Model loaded successfully.")

    # 3. English agricultural test sentences
    sentences = [
        "Drip irrigation delivers water directly to the root zone of crops and reduces water loss.",
        "Farmers should test the soil before applying fertilizers.",
        "Regular monitoring of crops helps farmers identify pest attacks at an early stage."
    ]

    print("\n[3/4] Preprocessing English sentences...")

    batch = processor.preprocess_batch(
        sentences,
        src_lang=SOURCE_LANGUAGE,
        tgt_lang=TARGET_LANGUAGE,
        visualize=False
    )

    inputs = tokenizer(
        batch,
        padding="longest",
        truncation=True,
        max_length=256,
        return_tensors="pt"
    ).to(DEVICE)

    # 4. Generate Kannada translations
    print("\n[4/4] Generating Kannada translations...")

    with torch.inference_mode():
        generated_tokens = model.generate(
            **inputs,
            num_beams=5,
            num_return_sequences=1,
            max_length=256
        )

    decoded = tokenizer.batch_decode(
        generated_tokens,
        skip_special_tokens=True,
        clean_up_tokenization_spaces=True
    )

    translations = processor.postprocess_batch(
        decoded,
        lang=TARGET_LANGUAGE
    )

    print("\n" + "=" * 60)
    print("TRANSLATION RESULTS")
    print("=" * 60)

    for index, (english, kannada) in enumerate(
        zip(sentences, translations), start=1
    ):
        print(f"\nTest {index}")
        print("English :", english)
        print("Kannada :", kannada)
        print("-" * 60)

    print("\nTranslation test completed.")


if __name__ == "__main__":
    main()

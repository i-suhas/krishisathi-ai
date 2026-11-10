from config.settings import settings

def test_default_model_is_configured():
    assert settings.ollama_model
    assert settings.ollama_base_url.startswith("http")

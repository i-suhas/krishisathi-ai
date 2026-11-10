"""
KrishiSathi AI — Ollama HTTP Client

Thin wrapper around the Ollama REST API for chat inference.
Supports system + user prompt structure required by the QA workflow.
"""

import logging
import os

import requests

logger = logging.getLogger(__name__)


class OllamaClient:
    """
    HTTP client for the local Ollama inference server.

    Attributes:
        base_url: Ollama server URL (default: http://localhost:11434)
        model:    Model name (default: qwen3:1.7b)
    """

    def __init__(self) -> None:
        self.base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        self.model = os.getenv("OLLAMA_MODEL", "qwen3:1.7b")
        self.timeout = int(os.getenv("OLLAMA_TIMEOUT", "180"))

    def chat(self, system_prompt: str, user_prompt: str) -> str:
        """
        Send a chat request to Ollama and return the response text.

        Args:
            system_prompt: The system context / instructions for the model.
            user_prompt:   The user's question or request.

        Returns:
            The model's response text.

        Raises:
            RuntimeError: If the request fails or the response is malformed.
        """
        url = f"{self.base_url}/api/chat"

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": False,
            "think": False,
            "options": {
                "temperature": 0.2,
                "num_predict": 600,
            },
        }

        logger.debug(
            "Ollama request: model=%s, user_prompt_chars=%d",
            self.model,
            len(user_prompt),
        )

        try:
            response = requests.post(
                url,
                json=payload,
                timeout=(10, self.timeout),
            )

            if not response.ok:
                raise RuntimeError(
                    f"Ollama HTTP {response.status_code}: {response.text}"
                )

            result = response.json()
            content = result["message"]["content"].strip()

            logger.debug("Ollama response: %d chars", len(content))
            return content

        except requests.RequestException as error:
            raise RuntimeError(
                f"Ollama request failed: {error}"
            ) from error

        except (KeyError, ValueError) as error:
            raise RuntimeError(
                "Unexpected response received from Ollama."
            ) from error

    def list_models(self) -> list[dict]:
        """
        List available models from the Ollama server.

        Returns:
            List of model info dicts.

        Raises:
            RuntimeError: If Ollama is unreachable or returns an error.
        """
        url = f"{self.base_url}/api/tags"

        try:
            response = requests.get(url, timeout=5)
            if not response.ok:
                raise RuntimeError(
                    f"Ollama /api/tags returned HTTP {response.status_code}"
                )
            return response.json().get("models", [])

        except requests.RequestException as error:
            raise RuntimeError(
                f"Cannot reach Ollama at {self.base_url}: {error}"
            ) from error

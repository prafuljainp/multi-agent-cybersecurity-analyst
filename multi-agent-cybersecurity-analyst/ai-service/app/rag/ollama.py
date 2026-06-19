from __future__ import annotations

import hashlib
import logging
from typing import Any

import httpx

from app.core.config import Settings

logger = logging.getLogger(__name__)


class OllamaClient:
    """Small Ollama HTTP client with deterministic local fallbacks for tests."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.client = httpx.Client(base_url=settings.ollama_base_url, timeout=30.0)

    def generate(self, prompt: str) -> str:
        try:
            response = self.client.post(
                "/api/generate",
                json={
                    "model": self.settings.ollama_llm_model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.2},
                },
            )
            response.raise_for_status()
            payload = response.json()
            text = str(payload.get("response", "")).strip()
            if text:
                return text
        except Exception as exc:  # pragma: no cover - exercised only when dependency is down
            logger.warning("Ollama generation fallback used: %s", exc)
        return "Local LLM unavailable; generated deterministic analyst summary from workflow evidence."

    def embed(self, text: str) -> list[float]:
        for path, body in (
            ("/api/embeddings", {"model": self.settings.ollama_embedding_model, "prompt": text}),
            ("/api/embed", {"model": self.settings.ollama_embedding_model, "input": text}),
        ):
            try:
                response = self.client.post(path, json=body)
                response.raise_for_status()
                payload: dict[str, Any] = response.json()
                if "embedding" in payload:
                    return self._fit_vector(payload["embedding"])
                if "embeddings" in payload and payload["embeddings"]:
                    return self._fit_vector(payload["embeddings"][0])
            except Exception as exc:  # pragma: no cover - dependency fallback
                logger.debug("Ollama embedding endpoint %s unavailable: %s", path, exc)
        return self._deterministic_embedding(text)

    def health(self) -> dict[str, Any]:
        try:
            response = self.client.get("/api/tags", timeout=5.0)
            return {"ok": response.status_code < 500, "status_code": response.status_code}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}

    def _fit_vector(self, values: list[float]) -> list[float]:
        vector = [float(value) for value in values[: self.settings.vector_size]]
        if len(vector) < self.settings.vector_size:
            vector.extend([0.0] * (self.settings.vector_size - len(vector)))
        return vector

    def _deterministic_embedding(self, text: str) -> list[float]:
        digest = hashlib.sha256(text.encode("utf-8")).digest()
        values = []
        for index in range(self.settings.vector_size):
            byte = digest[index % len(digest)]
            values.append((byte / 255.0) - 0.5)
        return values

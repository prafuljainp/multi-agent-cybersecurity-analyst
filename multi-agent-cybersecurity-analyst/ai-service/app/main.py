from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse

from app.agents.workflow import build_workflow
from app.api.routes import router
from app.core.config import settings
from app.rag.ollama import OllamaClient
from app.rag.qdrant_store import QdrantKnowledgeStore

logging.basicConfig(level=logging.INFO)

PUBLIC_PATHS = {"/api/v1/health", "/docs", "/redoc", "/openapi.json"}


def create_app() -> FastAPI:
    app = FastAPI(
        title="Multi-Agent Cybersecurity Analyst AI Service",
        version="0.1.0",
        description="LangGraph-powered local AI service for cybersecurity incident analysis.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def require_service_token(request: Request, call_next):
        expected_token = settings.ai_service_api_key
        if expected_token and request.url.path not in PUBLIC_PATHS:
            supplied_token = request.headers.get("X-Service-Token")
            if supplied_token != expected_token:
                return JSONResponse(status_code=401, content={"detail": "Missing or invalid service token"})
        return await call_next(request)

    ollama = OllamaClient(settings)
    knowledge_store = QdrantKnowledgeStore(settings, ollama)
    knowledge_store.seed_defaults()
    app.state.ollama = ollama
    app.state.knowledge_store = knowledge_store
    app.state.workflow = build_workflow(settings, knowledge_store, ollama)
    app.include_router(router)
    return app


app = create_app()

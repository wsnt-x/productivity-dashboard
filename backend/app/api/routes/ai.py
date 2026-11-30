import asyncio
import json
import logging

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from starlette.requests import ClientDisconnect

from app.services.gemini_service import GeminiService, GeminiServiceError

logger = logging.getLogger(__name__)

router = APIRouter()

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


class ChatRequest(BaseModel):
    prompt: str


class AnalyzeRequest(BaseModel):
    text: str
    question: str


def sse_event(payload: dict | str) -> str:
    if isinstance(payload, str):
        return f"data: {payload}\n\n"
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


@router.post("/chat")
async def chat(payload: ChatRequest, request: Request) -> StreamingResponse:
    async def event_stream():
        service = GeminiService()
        try:
            async for chunk in service.generate_stream(payload.prompt):
                if await request.is_disconnected():
                    logger.info("Client disconnected, stopping stream")
                    return
                yield sse_event({"text": chunk})
            yield sse_event("[DONE]")
        except (ClientDisconnect, asyncio.CancelledError):
            logger.info("Client disconnected during streaming")
            return
        except GeminiServiceError as exc:
            logger.exception("Gemini streaming failed")
            yield sse_event({"error": str(exc)})
            yield sse_event("[DONE]")
        except Exception as exc:
            logger.exception("Unexpected streaming error")
            yield sse_event({"error": f"Unexpected error: {exc}"})
            yield sse_event("[DONE]")

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )


@router.post("/analyze")
async def analyze(payload: AnalyzeRequest) -> dict[str, str]:
    try:
        service = GeminiService()
        result = await service.analyze_text(payload.text, payload.question)
        return {"result": result}
    except GeminiServiceError as exc:
        logger.exception("Analyze request failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected analyze error")
        raise HTTPException(status_code=500, detail=f"Unexpected error: {exc}") from exc

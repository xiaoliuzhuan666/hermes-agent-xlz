"""Hermes Ingestion dashboard plugin backend."""

from fastapi import APIRouter

from plugins.hermes_control_common import ingestion_snapshot

router = APIRouter()


@router.get("/snapshot")
async def snapshot():
    return ingestion_snapshot()

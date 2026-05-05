"""Hermes Learning dashboard plugin backend."""

from fastapi import APIRouter

from plugins.hermes_control_common import learning_snapshot

router = APIRouter()


@router.get("/snapshot")
async def snapshot():
    return learning_snapshot()

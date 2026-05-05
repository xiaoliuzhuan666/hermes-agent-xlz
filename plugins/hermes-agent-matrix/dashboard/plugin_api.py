"""Hermes Agent Matrix dashboard plugin backend."""

from fastapi import APIRouter

from plugins.hermes_control_common import agent_matrix_snapshot

router = APIRouter()


@router.get("/matrix")
async def matrix():
    return agent_matrix_snapshot()

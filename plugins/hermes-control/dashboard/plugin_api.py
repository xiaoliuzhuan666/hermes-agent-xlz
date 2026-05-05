"""Hermes Control dashboard plugin backend."""

from fastapi import APIRouter

from plugins.hermes_control_common import control_summary

router = APIRouter()


@router.get("/summary")
async def summary():
    return control_summary()

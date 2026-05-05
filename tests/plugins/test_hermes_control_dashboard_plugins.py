from __future__ import annotations

import json
from pathlib import Path

import yaml


def test_config_snapshot_does_not_expose_secrets(tmp_path, monkeypatch):
    home = tmp_path / ".hermes"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))
    monkeypatch.setattr(Path, "home", lambda: tmp_path)

    (home / "config.yaml").write_text(
        yaml.safe_dump(
            {
                "model": {
                    "default": "hermes-test-model",
                    "provider": "custom",
                    "base_url": "https://example.test/v1",
                    "api_key": "test-secret-api-key",
                },
                "memory": {
                    "provider": "mem0",
                    "providers": {
                        "mem0": {
                            "api_key": "test-secret-memory-key",
                            "enabled": True,
                        }
                    },
                },
                "terminal": {"backend": "local", "cwd": "."},
            }
        )
    )

    from plugins.hermes_control_common import config_snapshot

    snapshot = config_snapshot()
    encoded = json.dumps(snapshot, sort_keys=True)

    assert snapshot["model"]["default"] == "hermes-test-model"
    assert snapshot["model"]["provider"] == "custom"
    assert snapshot["memory"]["provider"] == "mem0"
    assert "test-secret-api-key" not in encoded
    assert "test-secret-memory-key" not in encoded
    assert "api_key" not in encoded

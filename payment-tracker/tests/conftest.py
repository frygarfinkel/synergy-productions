import pytest


@pytest.fixture(autouse=True)
def _isolate_report_dir(tmp_path, monkeypatch):
    monkeypatch.setenv("TRACKER_REPORT_DIR", str(tmp_path / "reports"))

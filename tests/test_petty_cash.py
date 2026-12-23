import asyncio
import importlib
import os
import sys
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from bson import ObjectId

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "cash_hub_test")
os.environ.setdefault("JWT_SECRET", "test-secret")


def test_batch_deleting_petty_cash_does_not_credit_member_savings(monkeypatch):
    sys.modules.pop("backend.server", None)
    with patch("motor.motor_asyncio.AsyncIOMotorClient", return_value=MagicMock()):
        server = importlib.import_module("backend.server")

    petty_cash_routes = importlib.import_module("backend.routes.petty_cash")
    entry_id = ObjectId()
    fake_db = MagicMock()
    fake_db.petty_cash.find_one = AsyncMock(return_value={
        "_id": entry_id,
        "user_id": str(ObjectId()),
        "amount": 5000,
    })
    fake_db.petty_cash.delete_one = AsyncMock(
        return_value=SimpleNamespace(deleted_count=1)
    )
    fake_db.users.update_one = AsyncMock()
    monkeypatch.setattr(petty_cash_routes, "db", fake_db)

    result = asyncio.run(petty_cash_routes.batch_delete_petty_cash(
        SimpleNamespace(order_ids=[str(entry_id)]),
        user={"id": str(ObjectId())},
    ))

    assert result == {"deleted": [str(entry_id)], "errors": []}
    fake_db.users.update_one.assert_not_awaited()
    server.client.close()

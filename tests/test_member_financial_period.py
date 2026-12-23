import asyncio
import importlib
import os
import sys
from datetime import date, datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from bson import ObjectId
from fastapi import HTTPException

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "cash_hub_test")
os.environ.setdefault("JWT_SECRET", "test-secret")


@pytest.fixture
def server_module():
    sys.modules.pop("backend.server", None)
    with patch("motor.motor_asyncio.AsyncIOMotorClient", return_value=MagicMock()):
        module = importlib.import_module("backend.server")
        yield module


def test_member_financial_period_is_closed_until_treasurer_configures_it(server_module):
    server_module.db.settings = MagicMock()
    server_module.db.settings.find_one = AsyncMock(return_value=None)

    result = asyncio.run(
        server_module.get_member_financial_period_status(date(2027, 1, 1))
    )

    assert result["is_open"] is False
    assert "Treasurer sets the dates" in result["message"]


def test_member_financial_period_includes_start_and_end_dates(server_module):
    server_module.db.settings = MagicMock()
    server_module.db.settings.find_one = AsyncMock(return_value={
        "start_date": "2027-01-01",
        "end_date": "2027-12-31",
    })

    on_start = asyncio.run(
        server_module.get_member_financial_period_status(date(2027, 1, 1))
    )
    on_end = asyncio.run(
        server_module.get_member_financial_period_status(date(2027, 12, 31))
    )
    after_end = asyncio.run(
        server_module.get_member_financial_period_status(date(2028, 1, 1))
    )

    assert on_start["is_open"] is True
    assert on_end["is_open"] is True
    assert after_end["is_open"] is False


def test_closed_period_blocks_member_loan_request(server_module, monkeypatch):
    loans_route = importlib.import_module("backend.routes.loans")
    monkeypatch.setattr(
        loans_route,
        "get_member_financial_period_status",
        AsyncMock(return_value={"is_open": False, "message": "Requests open next year."}),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(loans_route.request_loan(
            server_module.LoanRequest(amount=1000, guarantor_id=str(ObjectId())),
            user={"id": str(ObjectId()), "membership_type": "premium"},
        ))

    assert error.value.status_code == 403
    assert error.value.detail == "Requests open next year."


def test_closed_period_blocks_savings_deposit_but_not_loan_repayment(server_module, monkeypatch):
    deposits_route = importlib.import_module("backend.routes.deposits")
    monkeypatch.setattr(
        deposits_route,
        "get_member_financial_period_status",
        AsyncMock(return_value={"is_open": False, "message": "Savings are not open yet."}),
    )
    member = {"id": str(ObjectId()), "membership_type": "ordinary"}

    with pytest.raises(HTTPException) as error:
        asyncio.run(deposits_route.request_deposit(
            server_module.DepositRequest(amount=500, deposit_type="savings"),
            user=member,
        ))

    assert error.value.status_code == 403
    assert error.value.detail == "Savings are not open yet."


def test_closed_period_pauses_missed_payment_auto_loans(server_module, monkeypatch):
    server_module.get_member_financial_period_status = AsyncMock(
        return_value={"is_open": False, "message": "Savings are not open yet."}
    )

    result = asyncio.run(server_module.check_and_create_auto_loan(
        str(ObjectId()),
        datetime(2027, 1, 21, tzinfo=timezone.utc),
    ))

    assert result["auto_loan_created"] is False
    assert result["reason"] == "Savings are not open yet."


def test_treasurer_can_save_valid_member_financial_period(server_module, monkeypatch):
    admin_route = importlib.import_module("backend.routes.admin")
    server_module.db.settings = MagicMock()
    server_module.db.settings.update_one = AsyncMock()
    monkeypatch.setattr(
        admin_route,
        "get_member_financial_period_status",
        AsyncMock(return_value={"is_open": True, "message": "Dates saved."}),
    )

    result = asyncio.run(admin_route.update_member_financial_period(
        server_module.MemberFinancialPeriodUpdate(
            start_date="2027-01-01",
            end_date="2027-12-31",
        ),
        user={"id": str(ObjectId()), "role": "treasurer"},
    ))

    assert result["is_open"] is True
    update = server_module.db.settings.update_one.await_args.args[1]["$set"]
    assert update["start_date"] == "2027-01-01"
    assert update["end_date"] == "2027-12-31"


def test_treasurer_cannot_save_end_date_before_start(server_module):
    admin_route = importlib.import_module("backend.routes.admin")
    server_module.db.settings = MagicMock()
    server_module.db.settings.update_one = AsyncMock()

    with pytest.raises(HTTPException) as error:
        asyncio.run(admin_route.update_member_financial_period(
            server_module.MemberFinancialPeriodUpdate(
                start_date="2027-12-31",
                end_date="2027-01-01",
            ),
            user={"id": str(ObjectId()), "role": "treasurer"},
        ))

    assert error.value.status_code == 400
    server_module.db.settings.update_one.assert_not_awaited()

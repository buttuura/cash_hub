import importlib
import os
import sys
from types import SimpleNamespace
from unittest.mock import Mock, patch, MagicMock, AsyncMock

import pytest
from bson import ObjectId
from fastapi import HTTPException

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "cash_hub_test")
os.environ.setdefault("JWT_SECRET", "test-secret")

from datetime import datetime, timezone, timedelta


@pytest.fixture
def server_module():
    sys.modules.pop("backend.server", None)
    fake_client = MagicMock()
    with patch("motor.motor_asyncio.AsyncIOMotorClient", return_value=fake_client):
        module = importlib.import_module("backend.server")
        yield module


class TestCalculateLoanInterest:
    def test_month_1_uses_normal_rate(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=0, months_to_accrue=1)
        assert interest == 3000.0

    def test_month_4_still_normal(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=3, months_to_accrue=1)
        assert interest == 3000.0

    def test_month_5_switches_to_extended(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=4, months_to_accrue=1)
        assert interest == 5000.0

    def test_month_6_uses_extended(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=5, months_to_accrue=1)
        assert interest == 5000.0

    def test_catch_up_months_1_through_4(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=0, months_to_accrue=4)
        assert interest == 12000.0

    def test_catch_up_months_5_and_6(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=4, months_to_accrue=2)
        assert interest == 10000.0

    def test_full_six_months_mix(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=0, months_to_accrue=6)
        assert interest == 22000.0

    def test_zero_months_returns_zero(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=5, months_to_accrue=0)
        assert interest == 0.0

    def test_negative_months_returns_zero(self, server_module):
        interest = server_module.calculate_loan_interest(100000, total_months_elapsed=-1, months_to_accrue=1)
        assert interest == 0.0


def test_get_loan_outstanding_balance_falls_back_when_stored_balance_is_zero(server_module):
    loan = {
        "amount": 100000,
        "amount_repaid": 0,
        "outstanding_balance": 0,
        "repaid": False,
    }

    assert server_module.get_loan_outstanding_balance(loan) == 100000.0


def test_get_loan_outstanding_balance_keeps_existing_balance_when_repayments_exist(server_module):
    loan = {
        "amount": 100000,
        "amount_repaid": 30000,
        "outstanding_balance": 70000,
        "repaid": False,
    }

    assert server_module.get_loan_outstanding_balance(loan) == 70000.0


def test_get_loan_outstanding_balance_uses_existing_stored_balance(server_module):
    loan = {
        "amount": 600000,
        "amount_repaid": 36540,
        "interest_repaid": 0,
        "outstanding_balance": 563460,
        "repaid": False,
    }

    assert server_module.get_loan_outstanding_balance(loan) == 563460.0


def test_total_interest_counts_only_interest_already_repaid(server_module):
    import asyncio

    async def run_test():
        loans_cursor = MagicMock()
        loans_cursor.to_list = AsyncMock(return_value=[
            {"status": "approved", "amount": 100000, "amount_repaid": 0, "approved_at": "2020-01-01T00:00:00Z"},
            {"status": "approved", "amount": 100000, "amount_repaid": 105000},
            {"status": "repaid", "amount": 100000, "amount_repaid": 90000},
        ])
        collections_cursor = MagicMock()
        collections_cursor.to_list = AsyncMock(return_value=[{"total": 5000}])
        server_module.db = MagicMock()
        server_module.db.loans.find.return_value = loans_cursor
        server_module.db.loan_interest_collections.aggregate.return_value = collections_cursor

        assert await server_module.calculate_total_interest_received() == 5000

    asyncio.run(run_test())


def test_group_overview_balance_is_savings_and_development_less_petty_cash(server_module, monkeypatch):
    import asyncio

    stats_module = importlib.import_module("backend.routes.stats")
    fake_db = MagicMock()

    def cursor(values):
        result = MagicMock()
        result.to_list = AsyncMock(return_value=values)
        return result

    fake_db.users.count_documents = AsyncMock(return_value=0)
    fake_db.users.find = MagicMock(return_value=cursor([]))
    fake_db.users.aggregate.side_effect = [
        cursor([{"total": 60897}]),
        cursor([{"total": 828000}]),
    ]
    fake_db.users.find = MagicMock(return_value=cursor([]))
    fake_db.loans.aggregate.side_effect = [
        cursor([{"total": 0, "count": 0}]),
        cursor([{"total": 0, "count": 0}]),
    ]
    fake_db.deposits.count_documents = AsyncMock(return_value=0)
    fake_db.loans.count_documents = AsyncMock(return_value=0)
    fake_db.withdrawals.count_documents = AsyncMock(return_value=0)
    monkeypatch.setattr(stats_module, "db", fake_db)
    monkeypatch.setattr(stats_module._shared, "db", fake_db)
    monkeypatch.setattr(stats_module, "calculate_total_interest_received", AsyncMock(return_value=9999))
    monkeypatch.setattr(stats_module, "calculate_total_late_fees", AsyncMock(return_value=3000))
    monkeypatch.setattr(stats_module, "get_total_petty_cash_used", AsyncMock(return_value=12500))

    result = asyncio.run(stats_module.get_group_stats(user={}))

    assert result["total_savings"] == 60897
    assert result["total_development_fund"] == 828000
    assert result["total_group_balance"] == 876397


def test_financial_overview_balance_is_savings_and_development_less_petty_cash(server_module, monkeypatch):
    import asyncio

    stats_module = importlib.import_module("backend.routes.stats")
    fake_db = MagicMock()

    def cursor(values):
        result = MagicMock()
        result.to_list = AsyncMock(return_value=values)
        result.sort.return_value = result
        return result

    fake_db.users.aggregate.side_effect = [
        cursor([{"total": 60897}]),
        cursor([{"total": 828000}]),
    ]
    fake_db.loans.aggregate.side_effect = [
        cursor([{"total": 0, "count": 0}]),
        cursor([{"total": 0, "count": 0}]),
    ]
    fake_db.withdrawals.aggregate.return_value = cursor([])
    fake_db.petty_cash.find.return_value = cursor([])
    fake_db.users.find = MagicMock(return_value=cursor([]))
    monkeypatch.setattr(stats_module, "db", fake_db)
    monkeypatch.setattr(stats_module._shared, "db", fake_db)
    monkeypatch.setattr(stats_module, "calculate_total_interest_received", AsyncMock(return_value=9999))
    monkeypatch.setattr(stats_module, "calculate_total_late_fees", AsyncMock(return_value=3000))
    monkeypatch.setattr(stats_module, "get_total_petty_cash_used", AsyncMock(return_value=12500))

    result = asyncio.run(stats_module.get_financial_stats(user={}))

    assert result["total_savings"] == 60897
    assert result["total_development_fund"] == 828000
    assert result["total_group_balance"] == 876397


def test_premium_savings_due_matches_on_time_and_late_schedule(server_module):
    assert server_module.get_premium_savings_due(5, 1) == 55000
    assert server_module.get_premium_savings_due(15, 1) == 58000
    assert server_module.get_premium_savings_due(5, 2) == 110000
    assert server_module.get_premium_savings_due(15, 2) == 116000


def test_auto_loan_converts_unpaid_balance_to_interest_included_due(server_module):
    import asyncio

    async def run_test():
        member_id = ObjectId()
        loan_id = ObjectId()
        deposits_cursor = MagicMock()
        deposits_cursor.to_list = AsyncMock(return_value=[
            {"amount": 50000, "status": "approved"},
        ])
        server_module.db = MagicMock()
        server_module.db.users.find_one = AsyncMock(return_value={
            "_id": member_id,
            "name": "Member",
            "membership_type": "premium",
            "max_guarantees": 1,
        })
        server_module.get_member_financial_period_status = AsyncMock(
            return_value={"is_open": True, "message": ""}
        )
        server_module.db.loans.find_one = AsyncMock(return_value=None)
        server_module.db.loans.insert_one = AsyncMock(
            return_value=SimpleNamespace(inserted_id=loan_id)
        )
        server_module.db.deposits.find.return_value = deposits_cursor

        result = await server_module.check_and_create_auto_loan(
            str(member_id),
            datetime(2026, 12, 21, tzinfo=timezone.utc),
        )

        loan = server_module.db.loans.insert_one.await_args.args[0]
        assert result["auto_loan_created"] is True
        assert result["amount"] == 58000
        assert loan["status"] == "approved"
        assert loan["outstanding_balance"] == 59740
        assert loan["savings_amount"] == 50000
        assert loan["development_fee_amount"] == 3000
        assert loan["late_fee_amount"] == 3000

    asyncio.run(run_test())


def test_auto_loan_settlement_credits_savings_and_development_once(server_module):
    import asyncio

    async def run_test():
        loan = {
            "_id": ObjectId(),
            "user_id": str(ObjectId()),
            "auto_created": True,
            "num_slots": 2,
            "savings_amount": 104000,
            "petty_cash_amount": 4000,
            "development_fee_amount": 6000,
            "late_fee_amount": 6000,
            "initial_interest": 3480,
        }
        server_module.db = MagicMock()
        server_module.db.loans.update_one = AsyncMock(side_effect=[
            SimpleNamespace(matched_count=1),
            SimpleNamespace(matched_count=0),
        ])
        server_module.db.users.update_one = AsyncMock()
        server_module.record_loan_interest_collection = AsyncMock(return_value=True)

        first_credit = await server_module.credit_auto_loan_contribution(loan)
        second_credit = await server_module.credit_auto_loan_contribution(loan)

        assert first_credit is True
        assert second_credit is False
        server_module.db.users.update_one.assert_awaited_once_with(
            {"_id": ObjectId(loan["user_id"])},
            {"$inc": {
                "total_savings": 104000,
                "petty_cash_balance": 4000,
                "development_fund": 6000,
                "total_late_fees": 6000,
            }},
        )

    asyncio.run(run_test())


def test_late_fee_totals_include_settled_auto_loans(server_module):
    import asyncio

    async def run_test():
        deposits_cursor = MagicMock()
        deposits_cursor.to_list = AsyncMock(return_value=[{"total": 3000}])
        loans_cursor = MagicMock()
        loans_cursor.to_list = AsyncMock(return_value=[{"late_fee_amount": 6000}])
        users_cursor = MagicMock()
        users_cursor.to_list = AsyncMock(return_value=[
            {"_id": ObjectId(), "total_late_fees": 0}
        ])
        server_module.db = MagicMock()
        server_module.db.deposits.aggregate.return_value = deposits_cursor
        server_module.db.loans.find.return_value = loans_cursor
        server_module.db.users.find.return_value = users_cursor

        assert await server_module.calculate_total_late_fees() == 9000

    asyncio.run(run_test())


def test_approved_auto_loan_repayment_credits_contribution_on_full_clear(server_module):
    import asyncio

    async def run_test():
        member_id = str(ObjectId())
        loan = {
            "_id": ObjectId(),
            "user_id": member_id,
            "status": "approved",
            "repaid": False,
            "amount": 58000,
            "outstanding_balance": 59740,
            "amount_repaid": 0,
            "auto_created": True,
            "num_slots": 1,
            "savings_amount": 50000,
            "petty_cash_amount": 2000,
            "development_fee_amount": 3000,
            "late_fee_amount": 3000,
            "initial_interest": 1740,
        }
        repayment_id = ObjectId()
        repayment = {
            "_id": repayment_id,
            "user_id": member_id,
            "amount": 59740,
            "deposit_type": "loan_payment",
            "status": "pending",
        }
        loans_cursor = MagicMock()
        loans_cursor.to_list = AsyncMock(return_value=[loan])
        server_module.db = MagicMock()
        server_module.db.deposits.find_one = AsyncMock(return_value=repayment)
        server_module.db.deposits.update_one = AsyncMock()
        server_module.db.loans.find.return_value = loans_cursor
        server_module.db.loans.update_one = AsyncMock(return_value=SimpleNamespace(matched_count=1))
        server_module.db.users.find_one = AsyncMock(return_value={"total_savings": 0})
        server_module.db.users.update_one = AsyncMock()
        server_module.accrue_loan_interest_on_db = AsyncMock(return_value=loan)
        server_module.get_loan_outstanding_balance = Mock(return_value=59740)
        server_module.record_loan_interest_collection = AsyncMock(return_value=True)
        server_module.stop_deposit_notification_repeats = AsyncMock()
        server_module.send_push_to_users = AsyncMock()

        await server_module._process_deposit_approval(
            server_module.TransactionApproval(transaction_id=str(repayment_id), approved=True),
            {"id": str(ObjectId()), "role": "admin"},
        )

        server_module.db.users.update_one.assert_awaited_once_with(
            {"_id": ObjectId(member_id)},
            {"$inc": {
                "total_savings": 50000,
                "petty_cash_balance": 2000,
                "development_fund": 3000,
                "total_late_fees": 3000,
            }},
        )

    asyncio.run(run_test())


def test_get_members_includes_remaining_guarantee_slots(server_module):
    import asyncio

    async def run_test():
        cursor = MagicMock()
        cursor.to_list = AsyncMock(return_value=[
            {"_id": "user1", "name": "Alice", "role": "member", "max_guarantees": 2},
            {"_id": "user2", "name": "Bob", "role": "member", "max_guarantees": 3},
        ])
        server_module.db = MagicMock()
        server_module.db.users.find.return_value = cursor
        server_module.db.loans.count_documents = AsyncMock(side_effect=[1, 0])

        result = await server_module.get_members({"role": "member"})

        assert result[0]["remaining_guarantee_slots"] == 1
        assert result[1]["remaining_guarantee_slots"] == 3

    asyncio.run(run_test())


def test_quick_loan_guarantor_repayment_waits_for_admin_approval(server_module):
    async def run_test():
        loan_id = ObjectId()
        borrower_id = str(ObjectId())
        repayment_id = ObjectId()
        quick_loan = {
            "_id": loan_id,
            "user_id": borrower_id,
            "user_name": "Borrower",
            "loan_name": "Borrower",
            "officer_code": "GUARANTOR01",
            "status": "approved",
            "repaid": False,
            "amount": 100000,
            "total_due": 100000,
            "outstanding_balance": 100000,
            "amount_repaid": 0,
        }
        pending_cursor = MagicMock()
        pending_cursor.to_list = AsyncMock(return_value=[])
        server_module.db = MagicMock()
        server_module.db.quick_loans.find_one = AsyncMock(return_value=quick_loan)
        server_module.db.quick_loans.update_one = AsyncMock()
        server_module.db.deposits.find.return_value = pending_cursor
        server_module.db.deposits.insert_one = AsyncMock(return_value=SimpleNamespace(inserted_id=repayment_id))
        server_module.send_push_to_roles = AsyncMock()
        server_module.send_push_to_users = AsyncMock()

        result = await server_module.repay_quick_loan(
            str(loan_id),
            25000,
            {"id": str(ObjectId()), "name": "Guarantor", "member_code": "GUARANTOR01"},
        )

        assert result["message"] == "Repayment submitted for administrator approval"
        assert result["repaid"] is False
        submitted_repayment = server_module.db.deposits.insert_one.await_args.args[0]
        assert submitted_repayment["status"] == "pending"
        assert submitted_repayment["deposit_type"] == "quick_loan_payment"
        assert submitted_repayment["quick_loan_id"] == str(loan_id)
        server_module.db.quick_loans.update_one.assert_not_awaited()

    import asyncio
    asyncio.run(run_test())


def test_admin_approval_applies_quick_loan_repayment(server_module):
    async def run_test():
        loan_id = ObjectId()
        repayment_id = ObjectId()
        borrower_id = str(ObjectId())
        payer_id = str(ObjectId())
        quick_loan = {
            "_id": loan_id,
            "user_id": borrower_id,
            "status": "approved",
            "repaid": False,
            "amount": 50000,
            "total_due": 50000,
            "outstanding_balance": 50000,
            "amount_repaid": 0,
        }
        repayment = {
            "_id": repayment_id,
            "user_id": payer_id,
            "amount": 50000,
            "deposit_type": "quick_loan_payment",
            "quick_loan_id": str(loan_id),
            "quick_loan_borrower_id": borrower_id,
            "status": "pending",
        }
        server_module.db = MagicMock()
        server_module.db.deposits.find_one = AsyncMock(return_value=repayment)
        server_module.db.deposits.update_one = AsyncMock()
        server_module.db.quick_loans.find_one = AsyncMock(return_value=quick_loan)
        server_module.db.quick_loans.update_one = AsyncMock()
        server_module.db.users.find_one = AsyncMock(return_value=None)
        server_module.send_push_to_users = AsyncMock()

        result = await server_module._process_deposit_approval(
            server_module.TransactionApproval(transaction_id=str(repayment_id), approved=True),
            {"id": str(ObjectId()), "role": "admin"},
        )

        assert result == {"message": "Deposit approved"}
        update = server_module.db.quick_loans.update_one.await_args.args[1]
        assert update["$set"]["outstanding_balance"] == 0
        assert update["$set"]["repaid"] is True
        assert update["$set"]["status"] == "repaid"
        assert update["$inc"]["amount_repaid"] == 50000

    import asyncio
    asyncio.run(run_test())


def test_treasurer_can_approve_quick_loan_with_legacy_string_id(server_module):
    async def run_test():
        loan_id = "legacy-quick-loan-1"
        quick_loan = {
            "_id": loan_id,
            "id": loan_id,
            "user_id": str(ObjectId()),
            "status": "pending_treasurer",
        }
        server_module.db = MagicMock()
        server_module.db.quick_loans.find_one = AsyncMock(return_value=quick_loan)
        server_module.db.quick_loans.update_one = AsyncMock(return_value=SimpleNamespace(matched_count=1))
        server_module.stop_pending_transaction_notification_repeats = AsyncMock()
        server_module.send_push_to_users = AsyncMock()

        result = await server_module.approve_quick_loan(
            server_module.TransactionApproval(transaction_id=loan_id, approved=True),
            {"id": str(ObjectId()), "role": "treasurer"},
        )

        assert result == {"message": "Quick loan request approved"}
        server_module.db.quick_loans.find_one.assert_awaited_once_with({"_id": loan_id})
        update_filter = server_module.db.quick_loans.update_one.await_args.args[0]
        update_fields = server_module.db.quick_loans.update_one.await_args.args[1]["$set"]
        assert update_filter == {"_id": loan_id, "status": "pending_treasurer"}
        assert update_fields["status"] == "approved"
        assert update_fields["approved_by"]

    import asyncio
    asyncio.run(run_test())


def test_standard_loan_repayment_rejects_prefixed_quick_loan_id(server_module):
    async def run_test():
        with pytest.raises(HTTPException) as error:
            await server_module.repay_loan(
                "quick_6aaa63379799a96895e65463",
                1000,
                {"role": "treasurer"},
            )

        assert error.value.status_code == 400
        assert "Quick-loan repayments" in error.value.detail

    import asyncio
    asyncio.run(run_test())


class TestForgotPassword:
    @pytest.fixture
    def mock_db(self):
        return {
            "users": MagicMock(),
            "password_resets": MagicMock(),
        }

    def test_forgot_password_generates_temp_password(self, server_module, mock_db):
        import asyncio

        async def run_test():
            mock_user = {
                "_id": "user123",
                "normalized_phone": "700000000",
                "phone": "0700000000",
                "name": "Test User",
                "email": None,
            }
            mock_db["users"].find_one.return_value = asyncio.Future()
            mock_db["users"].find_one.return_value.set_result(mock_user)
            server_module.db = MagicMock()
            server_module.db.users = mock_db["users"]
            server_module.db.password_resets = mock_db["password_resets"]
            mock_db["password_resets"].update_one.return_value = asyncio.Future()
            mock_db["password_resets"].update_one.return_value.set_result(None)

            with patch.object(server_module, 'send_whatsapp_message', return_value=True):
                result = await server_module.forgot_password(server_module.ForgotPasswordRequest(phone="0700000000"))
                assert "temporary password has been sent" in result["message"]
                mock_db["password_resets"].update_one.assert_called_once()

        asyncio.run(run_test())

    def test_reset_password_validates_temp_password(self, server_module):
        import asyncio

        async def run_test():
            mock_reset = {
                "_id": "reset123",
                "phone": "700000000",
                "temp_password": server_module.hash_password("123456"),
                "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=3)).isoformat(),
                "used": False,
            }
            mock_user = {
                "_id": "user123",
                "password_hash": server_module.hash_password("oldpassword"),
            }
            server_module.db = MagicMock()
            server_module.db.password_resets = MagicMock()
            reset_future = asyncio.Future()
            reset_future.set_result(mock_reset)
            server_module.db.password_resets.find_one.return_value = reset_future
            server_module.db.users = MagicMock()
            user_future = asyncio.Future()
            user_future.set_result(mock_user)
            server_module.db.users.find_one.return_value = user_future
            update_future = asyncio.Future()
            update_future.set_result(None)
            server_module.db.users.update_one.return_value = update_future
            reset_update_future = asyncio.Future()
            reset_update_future.set_result(None)
            server_module.db.password_resets.update_one.return_value = reset_update_future

            result = await server_module.reset_password(
                server_module.ResetPasswordRequest(
                    phone="0700000000",
                    temp_password="123456",
                    new_password="newpassword123"
                )
            )
            assert result["message"] == "Password reset successfully"
            server_module.db.users.update_one.assert_called_once()

        asyncio.run(run_test())

    def test_reset_password_rejects_expired_code(self, server_module):
        import asyncio

        async def run_test():
            mock_reset = {
                "_id": "reset123",
                "phone": "700000000",
                "temp_password": server_module.hash_password("123456"),
                "expires_at": (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat(),
                "used": False,
            }
            server_module.db = MagicMock()
            server_module.db.password_resets = MagicMock()
            reset_future = asyncio.Future()
            reset_future.set_result(mock_reset)
            server_module.db.password_resets.find_one.return_value = reset_future
            delete_future = asyncio.Future()
            delete_future.set_result(None)
            server_module.db.password_resets.delete_one.return_value = delete_future

            with pytest.raises(HTTPException) as exc_info:
                await server_module.reset_password(
                    server_module.ResetPasswordRequest(
                        phone="0700000000",
                        temp_password="123456",
                        new_password="newpassword123"
                    )
                )
            assert exc_info.value.status_code == 400
            assert "expired" in exc_info.value.detail.lower()

        asyncio.run(run_test())

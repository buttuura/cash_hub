"""Domain routes loaded into the shared API router."""

try:
    from .. import app_shared as _shared
    from ..app_shared import *
except ImportError:
    import app_shared as _shared
    from app_shared import *

for _name in dir(_shared):
    if not _name.startswith("__"):
        globals()[_name] = getattr(_shared, _name)


@api_router.get("/stats/group")
async def get_group_stats(user: dict = Depends(get_current_user)):
    if (user.get("membership_type") or "").lower() == "seller" or user.get("role") == "seller":
        return {}
    eligible_filter = {
        "membership_type": {"$in": ["premium", "ordinary"]},
        "role": {"$nin": ["seller", "super_admin", "treasurer"]},
    }
    total_members = await db.users.count_documents(eligible_filter)
    premium_members = await db.users.count_documents({
        **eligible_filter,
        "membership_type": "premium",
    })
    
    # Total savings from all members
    pipeline = [
        {"$match": eligible_filter},
        {"$group": {"_id": None, "total": {"$sum": "$total_savings"}}}
    ]
    result = await db.users.aggregate(pipeline).to_list(1)
    total_savings = result[0]["total"] if result else 0
    
    # Total development fund from all members
    pipeline = [
        {"$match": eligible_filter},
        {"$group": {"_id": None, "total": {"$sum": "$development_fund"}}}
    ]
    result = await db.users.aggregate(pipeline).to_list(1)
    total_development = result[0]["total"] if result else 0
    
    # Interest received through loan repayments
    total_interest = await calculate_total_interest_received()
    
    # Total late fees
    total_late_fees = await calculate_total_late_fees()
    
    # Total petty cash used
    total_petty_cash = await get_total_petty_cash_used()
    total_petty_cash_balance = await get_total_premium_petty_cash_balance()
    eligible_members = await db.users.find(eligible_filter, {"_id": 1}).to_list(10000)
    eligible_ids = [str(member["_id"]) for member in eligible_members]

    # Active loans
    pipeline = [
        {"$match": {"status": "approved", "repaid": False, "user_id": {"$in": eligible_ids}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}, "count": {"$sum": 1}}}
    ]
    result = await db.loans.aggregate(pipeline).to_list(1)
    active_loans_amount = result[0]["total"] if result else 0
    active_loans_count = result[0]["count"] if result else 0
    
    # Total loans ever given
    pipeline = [
        {"$match": {"status": {"$in": ["approved", "repaid"]}, "user_id": {"$in": eligible_ids}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}, "count": {"$sum": 1}}}
    ]
    result = await db.loans.aggregate(pipeline).to_list(1)
    total_loans_given = result[0]["total"] if result else 0
    total_loans_count = result[0]["count"] if result else 0
    
    # Show deposited member and development balances, less petty-cash spending.
    total_group_balance = total_savings + total_development + total_petty_cash_balance - total_petty_cash
    
    # Pending counts
    pending_deposits = await db.deposits.count_documents({"status": "pending", "user_id": {"$in": eligible_ids}})
    pending_loans = await db.loans.count_documents({"status": {"$in": ["pending_guarantor", "pending_admin"]}, "user_id": {"$in": eligible_ids}})
    pending_withdrawals = await db.withdrawals.count_documents({"status": "pending", "user_id": {"$in": eligible_ids}})
    
    return {
        "total_members": total_members,
        "premium_members": premium_members,
        "ordinary_members": total_members - premium_members,
        "total_savings": total_savings,
        "total_development_fund": total_development,
        "total_interest_earned": total_interest,
        "total_late_fees": total_late_fees,
        "total_petty_cash_used": total_petty_cash,
        "total_petty_cash_balance": total_petty_cash_balance,
        "total_group_balance": total_group_balance,
        "active_loans_amount": active_loans_amount,
        "active_loans_count": active_loans_count,
        "total_loans_given": total_loans_given,
        "total_loans_count": total_loans_count,
        "pending_deposits": pending_deposits,
        "pending_loans": pending_loans,
        "pending_withdrawals": pending_withdrawals,
        "monthly_savings_required": MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE,
        "development_fee": DEVELOPMENT_FEE,
        "max_loan_amount": MAX_LOAN_AMOUNT,
        "year_end_date": YEAR_END_DATE
    }


@api_router.get("/stats/financial")
async def get_financial_stats(user: dict = Depends(get_current_user)):
    """Get detailed financial breakdown"""
    if (user.get("membership_type") or "").lower() == "seller" or user.get("role") == "seller":
        return {}
    eligible_filter = {
        "membership_type": {"$in": ["premium", "ordinary"]},
        "role": {"$nin": ["seller", "super_admin", "treasurer"]},
    }
    eligible_members = await db.users.find(eligible_filter, {"_id": 1}).to_list(10000)
    eligible_ids = [str(member["_id"]) for member in eligible_members]
    
    # Total savings
    pipeline = [
        {"$match": eligible_filter},
        {"$group": {"_id": None, "total": {"$sum": "$total_savings"}}}
    ]
    result = await db.users.aggregate(pipeline).to_list(1)
    total_savings = result[0]["total"] if result else 0
    
    # Total development fund
    pipeline = [
        {"$match": eligible_filter},
        {"$group": {"_id": None, "total": {"$sum": "$development_fund"}}}
    ]
    result = await db.users.aggregate(pipeline).to_list(1)
    total_development = result[0]["total"] if result else 0
    
    # Interest received through loan repayments
    total_interest = await calculate_total_interest_received()
    
    # Total late fees
    total_late_fees = await calculate_total_late_fees()
    
    # Total petty cash
    total_petty_cash = await get_total_petty_cash_used()
    total_petty_cash_balance = await get_total_premium_petty_cash_balance()
    
    # Get petty cash breakdown
    petty_cash_items = await db.petty_cash.find({}).sort("created_at", -1).to_list(100)
    for item in petty_cash_items:
        item["id"] = str(item["_id"])
        item.pop("_id", None)
    
    # Active loans details
    pipeline = [
        {"$match": {"status": "approved", "repaid": False, "user_id": {"$in": eligible_ids}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}, "count": {"$sum": 1}}}
    ]
    result = await db.loans.aggregate(pipeline).to_list(1)
    active_loans_amount = result[0]["total"] if result else 0
    active_loans_count = result[0]["count"] if result else 0
    
    # Repaid loans
    pipeline = [
        {"$match": {"status": "repaid", "user_id": {"$in": eligible_ids}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}, "count": {"$sum": 1}}}
    ]
    result = await db.loans.aggregate(pipeline).to_list(1)
    repaid_loans_amount = result[0]["total"] if result else 0
    repaid_loans_count = result[0]["count"] if result else 0
    
    # Total approved withdrawals
    pipeline = [
        {"$match": {"status": "approved", "user_id": {"$in": eligible_ids}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    result = await db.withdrawals.aggregate(pipeline).to_list(1)
    total_withdrawals = result[0]["total"] if result else 0
    
    # Show deposited member and development balances, less petty-cash spending.
    total_group_balance = total_savings + total_development + total_petty_cash_balance - total_petty_cash
    
    return {
        "total_savings": total_savings,
        "total_development_fund": total_development,
        "total_interest_earned": total_interest,
        "total_late_fees": total_late_fees,
        "total_petty_cash_used": total_petty_cash,
        "total_petty_cash_balance": total_petty_cash_balance,
        "total_group_balance": total_group_balance,
        "active_loans_amount": active_loans_amount,
        "active_loans_count": active_loans_count,
        "repaid_loans_amount": repaid_loans_amount,
        "repaid_loans_count": repaid_loans_count,
        "total_withdrawals": total_withdrawals,
        "petty_cash_items": petty_cash_items,
        "breakdown": {
            "savings": {"amount": total_savings, "label": "Member Savings"},
            "development": {"amount": total_development, "label": "Development Fund"},
            "interest": {"amount": total_interest, "label": "Loan Interest Received"},
            "late_fees": {"amount": total_late_fees, "label": "Late Fees"},
            "petty_cash": {"amount": -total_petty_cash, "label": "Petty Cash (Expenses)"}
        }
    }


@api_router.get("/stats/rules")
async def get_group_rules(user: dict = Depends(get_current_user)):
    """Return group rules for display"""
    if (user.get("membership_type") or "").lower() == "seller" or user.get("role") == "seller":
        return {}
    financial_period = await get_member_financial_period_status()
    return {
        "member_financial_period_start": financial_period["start_date"],
        "member_financial_period_end": financial_period["end_date"],
        "member_financial_period_open": financial_period["is_open"],
        "member_financial_period_message": financial_period["message"],
        "monthly_savings": MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE,
        "savings_contribution": MONTHLY_SAVINGS,
        "petty_cash_contribution": PREMIUM_PETTY_CASH_PER_SLOT,
        "development_fee": DEVELOPMENT_FEE,
        "late_fee_per_position": LATE_FEE_PER_POSITION,
        "late_monthly_due": MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE + LATE_FEE_PER_POSITION,
        "automatic_loan_initial_due": (MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE + LATE_FEE_PER_POSITION) + 1740,
        "max_loan_amount": MAX_LOAN_AMOUNT,
        "loan_interest_normal": f"{LOAN_INTEREST_NORMAL * 100}%",
        "loan_interest_extended": f"{LOAN_INTEREST_EXTENDED * 100}%",
        "loan_normal_period_months": LOAN_NORMAL_PERIOD_MONTHS,
        "max_guarantees_per_member": MAX_GUARANTEES_PER_MEMBER,
        "committee_appreciation": COMMITTEE_APPRECIATION,
        "year_end_date": YEAR_END_DATE,
        "rules": [
            f"Premium monthly deposit: UGX {MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE:,} per slot (UGX {MONTHLY_SAVINGS:,} savings + UGX {PREMIUM_PETTY_CASH_PER_SLOT:,} petty cash + UGX {DEVELOPMENT_FEE:,} development fee), due 1st-10th",
            f"Premium late deposit: UGX {MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE + LATE_FEE_PER_POSITION:,} per slot, due 11th-20th (includes UGX {LATE_FEE_PER_POSITION:,} late fee)",
            f"After the 20th, an unpaid premium deposit becomes an automatic loan; initial amount due is UGX {MONTHLY_SAVINGS + PREMIUM_PETTY_CASH_PER_SLOT + DEVELOPMENT_FEE + LATE_FEE_PER_POSITION + 1740:,} per slot including UGX 1,740 interest",
            "Monthly interest is shared on the 3rd among Premium members by slots and Ordinary members by actual savings; Sellers are excluded",
            f"Development fee: UGX {DEVELOPMENT_FEE:,} per slot per month (non-withdrawable)",
            f"Max loan: UGX {MAX_LOAN_AMOUNT:,} per slot (up to {MAX_GUARANTEES_PER_MEMBER} slots = UGX {MAX_LOAN_AMOUNT * MAX_GUARANTEES_PER_MEMBER:,})",
            "Loan interest: 3% per month (within 4 months), 5% beyond",
            "Each loan requires a guarantor (max 2 guarantees per member)",
            "2 months notice required to leave group",
            f"Year-end sharing: {YEAR_END_DATE}"
        ]
    }


@api_router.get("/stats/interest-distributions")
async def get_interest_distributions(
    month: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
):
    if (user.get("membership_type") or "").lower() == "seller" or user.get("role") == "seller":
        raise HTTPException(status_code=403, detail="Seller accounts are excluded from interest distributions")
    if month and not re.fullmatch(r"\d{4}-\d{2}", month):
        raise HTTPException(status_code=400, detail="Month must use YYYY-MM format")
    query = {"member_type": {"$in": ["premium", "ordinary"]}}
    if month:
        query["month"] = month
    if user.get("role") not in ["admin", "super_admin", "treasurer"]:
        query["member_id"] = user["id"]
    records = await db.interest_distributions.find(query).sort("month", -1).to_list(1000)
    for record in records:
        record["id"] = str(record.pop("_id"))
    return records


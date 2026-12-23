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


@api_router.post("/petty-cash/batch-delete")
async def batch_delete_petty_cash(data: BatchOrderDelete, user: dict = Depends(require_treasurer)):
    deleted_ids = []
    errors = []
    for entry_id in data.order_ids:
        try:
            oid = ObjectId(entry_id)
        except Exception:
            errors.append({"id": entry_id, "error": "Invalid petty cash id"})
            continue
        entry = await db.petty_cash.find_one({"_id": oid})
        if not entry:
            errors.append({"id": entry_id, "error": "Petty cash entry not found"})
            continue
        result = await db.petty_cash.delete_one({"_id": oid})
        if result.deleted_count > 0:
            for deduction in entry.get("petty_cash_deductions", []):
                await db.users.update_one(
                    {"_id": ObjectId(deduction["user_id"])},
                    {"$inc": {"petty_cash_balance": float(deduction["amount"])}},
                )
            deleted_ids.append(entry_id)
        else:
            errors.append({"id": entry_id, "error": "Delete failed"})
    return {"deleted": deleted_ids, "errors": errors}


@api_router.post("/petty-cash/add")
async def add_petty_cash(entry: PettyCashEntry, user: dict = Depends(require_admin)):
    """Add a petty cash expense (Admin only)"""
    if entry.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    
    deductions = await deduct_premium_petty_cash(entry.amount)
    petty_cash_doc = {
        "amount": entry.amount,
        "description": entry.description,
        "category": entry.category,
        "petty_cash_deductions": deductions,
        "added_by": user["id"],
        "added_by_name": user["name"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    try:
        result = await db.petty_cash.insert_one(petty_cash_doc)
    except Exception:
        for deduction in deductions:
            await db.users.update_one(
                {"_id": ObjectId(deduction["user_id"])},
                {"$inc": {"petty_cash_balance": float(deduction["amount"])}},
            )
        raise
    petty_cash_doc["id"] = str(result.inserted_id)
    petty_cash_doc.pop("_id", None)
    
    return petty_cash_doc


@api_router.get("/petty-cash")
async def get_petty_cash(user: dict = Depends(get_current_user)):
    """Get all petty cash entries"""
    if (user.get("membership_type") or "").lower() == "seller" or user.get("role") == "seller":
        return []
    items = await db.petty_cash.find({}).sort("created_at", -1).to_list(1000)
    result = []
    for item in items:
        item["id"] = str(item["_id"])
        item.pop("_id", None)
        result.append(item)
    return result


@api_router.delete("/petty-cash/{entry_id}")
async def delete_petty_cash(entry_id: str, user: dict = Depends(require_admin)):
    """Delete a petty cash entry (Admin or Treasurer)"""
    entry = await db.petty_cash.find_one({"_id": ObjectId(entry_id)})
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    result = await db.petty_cash.delete_one({"_id": ObjectId(entry_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Entry not found")
    for deduction in entry.get("petty_cash_deductions", []):
        await db.users.update_one(
            {"_id": ObjectId(deduction["user_id"])},
            {"$inc": {"petty_cash_balance": float(deduction["amount"])}},
        )
    return {"message": "Petty cash entry deleted"}


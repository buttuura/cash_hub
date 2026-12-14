import asyncio
import importlib
import os
import sys
from io import BytesIO
from unittest.mock import AsyncMock, patch

import pytest
from bson import ObjectId
from fastapi import HTTPException
from starlette.datastructures import UploadFile


os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "cash_hub_test")
os.environ.setdefault("JWT_SECRET", "test-secret")


@pytest.fixture
def server_module():
    sys.modules.pop("backend.server", None)
    with patch("motor.motor_asyncio.AsyncIOMotorClient"):
        yield importlib.import_module("backend.server")


def test_profile_picture_upload_saves_url_to_authenticated_user(server_module, monkeypatch):
    user_id = ObjectId("507f1f77bcf86cd799439011")
    updates = []

    class FakeUsersCollection:
        async def update_one(self, query, update):
            updates.append((query, update))

    server_module.db.users = FakeUsersCollection()
    upload = AsyncMock(return_value={"secure_url": "https://images.example/profile.jpg"})
    monkeypatch.setattr(server_module, "upload_to_cloudinary", upload)

    result = asyncio.run(server_module.upload_profile_picture(
        UploadFile(filename="profile.webp", file=BytesIO(b"image"), headers={"content-type": "image/webp"}),
        {"id": str(user_id)},
    ))

    assert result == {"profile_picture_url": "https://images.example/profile.jpg"}
    upload.assert_awaited_once()
    assert upload.await_args.kwargs["folder"] == "cash_hub/profile-pictures"
    assert updates == [(
        {"_id": user_id},
        {"$set": {"profile_picture_url": "https://images.example/profile.jpg"}},
    )]


def test_profile_picture_upload_rejects_non_image_file(server_module, monkeypatch):
    upload = AsyncMock()
    monkeypatch.setattr(server_module, "upload_to_cloudinary", upload)

    with pytest.raises(HTTPException) as error:
        asyncio.run(server_module.upload_profile_picture(
            UploadFile(filename="document.pdf", file=BytesIO(b"file"), headers={"content-type": "application/pdf"}),
            {"id": "507f1f77bcf86cd799439011"},
        ))

    assert error.value.status_code == 400
    upload.assert_not_awaited()


def test_large_image_is_compressed_before_cloudinary_upload(server_module, monkeypatch):
    source_image = server_module.Image.effect_noise((1600, 1200), 100).convert("RGB")
    original = BytesIO()
    source_image.save(original, format="PNG")
    original_bytes = original.getvalue()
    assert len(original_bytes) > server_module.MAX_IMAGE_UPLOAD_BYTES

    upload_file = UploadFile(
        filename="large-profile.png",
        file=BytesIO(original_bytes),
        headers={"content-type": "image/png"},
    )
    uploaded_sizes = []

    def cloudinary_upload(file_obj, **options):
        uploaded_sizes.append(len(file_obj.read()))
        return {"secure_url": "https://images.example/profile.jpg"}

    monkeypatch.setattr(server_module, "CLOUDINARY_URL", "cloudinary://key:secret@example")
    monkeypatch.setattr(server_module.cloudinary.uploader, "upload", cloudinary_upload)

    result = asyncio.run(server_module.upload_to_cloudinary(upload_file))

    assert result["secure_url"] == "https://images.example/profile.jpg"
    assert upload_file.filename == "large-profile.jpg"
    assert upload_file.content_type == "image/jpeg"
    assert uploaded_sizes and uploaded_sizes[0] <= server_module.MAX_IMAGE_UPLOAD_BYTES


def test_small_png_is_converted_to_jpeg_before_cloudinary_upload(server_module, monkeypatch):
    source_image = server_module.Image.new("RGBA", (80, 60), (20, 120, 40, 100))
    original = BytesIO()
    source_image.save(original, format="PNG")
    upload_file = UploadFile(
        filename="small-profile.png",
        file=BytesIO(original.getvalue()),
        headers={"content-type": "image/png"},
    )
    uploaded = []

    def cloudinary_upload(file_obj, **options):
        uploaded.append(file_obj.read())
        return {"secure_url": "https://images.example/profile.jpg"}

    monkeypatch.setattr(server_module, "CLOUDINARY_URL", "cloudinary://key:secret@example")
    monkeypatch.setattr(server_module.cloudinary.uploader, "upload", cloudinary_upload)

    asyncio.run(server_module.upload_to_cloudinary(upload_file))

    assert upload_file.filename == "small-profile.jpg"
    assert upload_file.content_type == "image/jpeg"
    assert len(uploaded[0]) <= server_module.MAX_IMAGE_UPLOAD_BYTES
    with server_module.Image.open(BytesIO(uploaded[0])) as prepared_image:
        assert prepared_image.format == "JPEG"

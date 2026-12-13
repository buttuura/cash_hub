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


@api_router.get("/shop/hero-poster")
async def get_shop_hero_poster():
    poster = await db.app_settings.find_one({"_id": "shop_hero_poster"})
    slides = get_shop_hero_posters(poster)
    image_urls = [slide["image_url"] for slide in slides]
    return {
        "image_url": image_urls[0] if image_urls else "/hero_bg_img.jpeg",
        "image_urls": image_urls,
        "slides": slides,
    }


@api_router.put("/shop/hero-poster")
async def update_shop_hero_poster(data: HeroPosterUpdate, user: dict = Depends(require_treasurer)):
    image_url = data.image_url.strip()
    if not image_url.startswith("https://"):
        raise HTTPException(status_code=400, detail="Poster image URL must use HTTPS")

    slide = {
        "image_url": image_url,
        "eyebrow": data.eyebrow.strip(),
        "title": data.title.strip(),
        "description": data.description.strip(),
    }
    await db.app_settings.update_one(
        {"_id": "shop_hero_poster"},
        {"$set": {
            "image_url": image_url,
            "image_urls": [image_url],
            "slides": [slide],
            "updated_by": user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    return {"image_url": image_url, "image_urls": [image_url], "slides": [slide]}


@api_router.post("/shop/hero-poster")
async def add_shop_hero_poster(data: HeroPosterUpdate, user: dict = Depends(require_treasurer)):
    image_url = data.image_url.strip()
    if not image_url.startswith("https://"):
        raise HTTPException(status_code=400, detail="Poster image URL must use HTTPS")

    poster = await db.app_settings.find_one({"_id": "shop_hero_poster"})
    slides = get_shop_hero_posters(poster)
    slide = {
        "image_url": image_url,
        "eyebrow": data.eyebrow.strip(),
        "title": data.title.strip(),
        "description": data.description.strip(),
    }
    existing_index = next(
        (index for index, saved_slide in enumerate(slides) if saved_slide["image_url"] == image_url),
        None,
    )
    if existing_index is None:
        slides.append(slide)
    else:
        slides[existing_index] = slide
    image_urls = [saved_slide["image_url"] for saved_slide in slides]

    await db.app_settings.update_one(
        {"_id": "shop_hero_poster"},
        {"$set": {
            "image_url": image_urls[0] if image_urls else image_url,
            "image_urls": image_urls,
            "slides": slides,
            "updated_by": user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    return {"image_url": image_urls[0], "image_urls": image_urls, "slides": slides}


@api_router.delete("/shop/hero-poster")
async def delete_shop_hero_poster(data: HeroPosterUpdate, user: dict = Depends(require_treasurer)):
    image_url = data.image_url.strip()
    poster = await db.app_settings.find_one({"_id": "shop_hero_poster"})
    slides = get_shop_hero_posters(poster)
    if image_url not in [slide["image_url"] for slide in slides]:
        raise HTTPException(status_code=404, detail="Poster not found")

    slides = [slide for slide in slides if slide["image_url"] != image_url]
    image_urls = [slide["image_url"] for slide in slides]
    await db.app_settings.update_one(
        {"_id": "shop_hero_poster"},
        {"$set": {
            "image_url": image_urls[0] if image_urls else "/hero_bg_img.jpeg",
            "image_urls": image_urls,
            "slides": slides,
            "updated_by": user["id"],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    return {
        "image_url": image_urls[0] if image_urls else "/hero_bg_img.jpeg",
        "image_urls": image_urls,
        "slides": slides,
    }


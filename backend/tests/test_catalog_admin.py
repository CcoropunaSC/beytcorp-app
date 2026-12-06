"""Gestión completa del catálogo desde el backoffice: datos, contenido e imágenes."""

import io

import asyncpg
from httpx import AsyncClient
from PIL import Image

from tests.conftest import IMAGES_URL, MemoryImageStorage, ProductFixture, create_customer

PRODUCTS = "/api/v1/admin/products"


def _image(fmt: str = "PNG", size: tuple[int, int] = (64, 40), alpha: bool = False) -> bytes:
    image = Image.new("RGBA" if alpha else "RGB", size, (31, 102, 255, 120 if alpha else 255))
    buffer = io.BytesIO()
    image.save(buffer, fmt)
    return buffer.getvalue()


async def test_upload_image_normalizes_and_stores(
    client: AsyncClient,
    owner: dict[str, str],
    product: ProductFixture,
    image_storage: MemoryImageStorage,
) -> None:
    files = {"file": ("captura.png", _image(), "image/png")}
    uploaded = await client.post(f"{PRODUCTS}/{product.id}/images", headers=owner, files=files)
    assert uploaded.status_code == 201, uploaded.text
    body = uploaded.json()
    assert body["url"].startswith(f"{IMAGES_URL}/catalog/{product.id}/")
    assert body["url"].endswith(".jpg")  # sin transparencia: JPEG
    assert (body["width"], body["height"]) == (64, 40)
    data, content_type = image_storage.objects[body["url"].removeprefix(f"{IMAGES_URL}/")]
    assert content_type == "image/jpeg" and data[:3] == b"\xff\xd8\xff"
    # Misma imagen, misma URL: no se duplica.
    again = await client.post(f"{PRODUCTS}/{product.id}/images", headers=owner, files=files)
    assert again.json()["url"] == body["url"]
    transparent = await client.post(
        f"{PRODUCTS}/{product.id}/images",
        headers=owner,
        files={"file": ("logo.png", _image(alpha=True), "image/png")},
    )
    assert transparent.json()["url"].endswith(".png")


async def test_upload_rejects_non_images(
    client: AsyncClient,
    owner: dict[str, str],
    owner_conn: asyncpg.Connection,
    product: ProductFixture,
) -> None:
    fake = {"file": ("x.png", b"<svg onload=alert(1)></svg>", "image/png")}
    response = await client.post(f"{PRODUCTS}/{product.id}/images", headers=owner, files=fake)
    assert response.status_code == 422 and response.json()["code"] == "image_format_invalid"
    gif = {"file": ("x.gif", _image("GIF"), "image/gif")}
    response = await client.post(f"{PRODUCTS}/{product.id}/images", headers=owner, files=gif)
    assert response.json()["code"] == "image_format_invalid"
    customer = await create_customer(owner_conn)
    files = {"file": ("a.png", _image(), "image/png")}
    denied = await client.post(
        f"{PRODUCTS}/{product.id}/images", headers=customer.admin, files=files
    )
    assert denied.status_code == 403


async def test_content_accepts_uploaded_and_https_images_only(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    files = {"file": ("captura.png", _image(), "image/png")}
    url = (await client.post(f"{PRODUCTS}/{product.id}/images", headers=owner, files=files)).json()[
        "url"
    ]
    content = {
        "highlights": [
            {"title": "Ventas", "description": "Caja y cobros.", "icon": "shopping-cart"}
        ],
        "screenshots": [
            {"image_url": url, "alt": "Panel", "caption": "Panel principal"},
            {"image_url": "https://cdn.ejemplo.com/a.png", "alt": "Otra"},
        ],
    }
    saved = await client.put(f"{PRODUCTS}/{product.id}/content", headers=owner, json=content)
    assert saved.status_code == 200, saved.text
    assert [s["image_url"] for s in saved.json()["screenshots"]] == [
        url,
        "https://cdn.ejemplo.com/a.png",
    ]
    public = (await client.get(f"/api/v1/public/products/{product.code}")).json()
    assert public["screenshots"][0]["image_url"] == url
    for bad in ("http://otro.com/a.png", "/images/saas/ejemplo/screenshot-01.webp"):
        content["screenshots"] = [{"image_url": bad, "alt": "x"}]
        rejected = await client.put(f"{PRODUCTS}/{product.id}/content", headers=owner, json=content)
        assert rejected.status_code == 422, bad


async def test_staff_has_only_owner_role(owner_conn: asyncpg.Connection) -> None:
    roles = await owner_conn.fetchval(
        "SELECT array_agg(r ORDER BY r) FROM unnest(enum_range(NULL::iam.user_role)) AS r"
    )
    assert sorted(roles) == ["customer_admin", "owner"]


async def test_product_tags_are_a_normalized_list(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    """Los tags se guardan separados por coma y la API los devuelve como lista, sin repetidos."""
    url = f"{PRODUCTS}/{product.id}"
    saved = await client.patch(
        url, headers=owner, json={"tags": [" Ferreterías ", "Retail", "retail", "Abarrotes"]}
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["tags"] == ["Ferreterías", "Retail", "Abarrotes"]
    public = (await client.get(f"/api/v1/public/products/{product.code}")).json()
    assert public["tags"] == ["Ferreterías", "Retail", "Abarrotes"]
    for bad in (["a,b"], [f"t{i}" for i in range(9)], ["x" * 31], [""]):
        rejected = await client.patch(url, headers=owner, json={"tags": bad})
        assert rejected.status_code == 422, bad
    cleared = await client.patch(url, headers=owner, json={"tags": []})
    assert cleared.json()["tags"] == []
    created = await client.post(
        PRODUCTS,
        headers=owner,
        json={"code": "tags-saas", "name": "Con tags", "tags": ["Salud", "Clínicas"]},
    )
    assert created.status_code == 201, created.text
    assert created.json()["tags"] == ["Salud", "Clínicas"]


async def test_saas_can_hide_its_plans_on_the_web(
    client: AsyncClient, owner: dict[str, str], product: ProductFixture
) -> None:
    """Un SaaS puede no mostrar planes ni precios en la landing (invita a cotizar)."""
    public = (await client.get(f"/api/v1/public/products/{product.code}")).json()
    assert public["show_plans"] is True and len(public["plans"]) == 3
    hidden = await client.patch(
        f"{PRODUCTS}/{product.id}", headers=owner, json={"show_plans": False}
    )
    assert hidden.status_code == 200 and hidden.json()["show_plans"] is False
    public = (await client.get(f"/api/v1/public/products/{product.code}")).json()
    assert public["show_plans"] is False and public["plans"] == []

from typing import Any, Literal, Mapping

import httpx
from langchain.tools import tool
from langchain_ollama import OllamaEmbeddings

from ... import db
from ...config import settings


def create_vendor_tools(
    vendor_id: str,
    embeddings: OllamaEmbeddings,
    api_key: str | None = None,
) -> list:
    base_url = settings.backend_url.rstrip("/")
    secret = settings.ai_service_secret or api_key or settings.google_api_key or ""
    headers = {"x-ai-service-secret": f"{secret}"} if secret else {}

    async def _request_internal(
        method: Literal["GET", "POST", "PATCH", "DELETE"],
        path: str,
        params: Mapping[str, str | None] | None = None,
        json_body: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        clean_params = {k: v for k, v in (params or {}).items() if v is not None}
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.request(
                method,
                f"{base_url}/ai/internal/vendor{path}",
                params=clean_params,
                json=json_body,
                headers=headers,
            )
            if resp.status_code >= 400:
                try:
                    err_body = resp.json()
                    msg = err_body.get("message") or resp.text
                except Exception:
                    msg = resp.text
                return {"error": True, "status": resp.status_code, "message": msg}
            body = resp.json()
            return body.get("data", body)

    async def _get_internal(
        path: str, params: Mapping[str, str | None] | None = None
    ) -> dict[str, Any]:
        return await _request_internal("GET", path, params=params)

    @tool
    async def get_storefront_overview() -> dict[str, Any]:
        """Get the vendor's storefront, brand name, domain, and release summaries."""
        return await _get_internal(f"/storefront/{vendor_id}")

    @tool
    async def get_wallet_summary() -> dict[str, Any]:
        """Get the vendor's current wallet balance (available balance, pendingBalance, totalWithdrawn, currency) and recent wallet entries."""
        return await _get_internal(f"/wallet/{vendor_id}")

    @tool
    async def get_sales_and_profit_summary(
        from_date: str | None = None,
        to_date: str | None = None,
    ) -> dict[str, Any]:
        """Get overall vendor sales, revenue, net earnings/profit, completed order counts, and per-product sales breakdown.
        Dates use YYYY-MM-DD format (defaults to last 30 days if omitted).
        """
        return await _get_internal(
            f"/sales/{vendor_id}", {"from": from_date, "to": to_date}
        )

    @tool
    async def get_product_sales(
        product_query: str | None = None,
        from_date: str | None = None,
        to_date: str | None = None,
        page: int = 1,
        limit: int = 20,
        sort_by: Literal["units_sold", "revenue", "profit"] = "units_sold",
        sort_order: Literal["desc", "asc"] = "desc",
    ) -> dict[str, Any]:
        """Get sales, units sold, and revenue/profit for products, optionally filtered by `product_query` (case-insensitive substring match on product name).
        Supports sorting and pagination:
        - `sort_by`: `'units_sold'` (default), `'revenue'`, or `'profit'`
        - `sort_order`: `'desc'` (default, highest/best-selling first) or `'asc'` (lowest/least-selling first)
        - `page` & `limit` (1..100, default 20): e.g. pass `limit=3, sort_by='units_sold'` for the top 3 best-selling products.
        Dates use YYYY-MM-DD format (defaults to last 30 days if omitted).
        """
        data = await _get_internal(
            f"/sales/{vendor_id}", {"from": from_date, "to": to_date}
        )
        products = list(data.get("products") or [])
        if product_query:
            q = product_query.strip().lower()
            products = [
                p
                for p in products
                if q
                in str(
                    p.get("productTitle") or p.get("name") or p.get("title") or ""
                ).lower()
            ]
        sort_keys = {
            "units_sold": ("quantity", "unitsSold", "quantitySold", "units_sold"),
            "revenue": ("grossAmount", "revenue"),
            "profit": ("netAmount", "profit", "netProfit"),
        }[sort_by]
        products.sort(
            key=lambda p: next(
                (float(p[k]) for k in sort_keys if p.get(k) is not None), 0.0
            ),
            reverse=(sort_order != "asc"),
        )
        clamped_limit = max(1, min(limit, 100))
        clamped_page = max(1, page)
        total_count = len(products)
        offset = (clamped_page - 1) * clamped_limit
        return {
            "range": (data.get("sales") or {}).get("range"),
            "currency": "VND",
            "totalCount": total_count,
            "page": clamped_page,
            "limit": clamped_limit,
            "products": products[offset : offset + clamped_limit],
        }

    @tool
    async def get_orders_summary(
        from_date: str | None = None,
        to_date: str | None = None,
        page: int = 1,
        limit: int = 10,
        sort_by: Literal[
            "recent",
            "oldest",
            "total_desc",
            "total_asc",
            "items_desc",
            "items_asc",
        ] = "recent",
    ) -> dict[str, Any]:
        """Get vendor order counts by status (including pending/awaiting approval, completed, cancelled) and orders list.
        Supports sorting and pagination:
        - `sort_by`: `'recent'` (default, newest first), `'oldest'`, `'total_desc'` (highest VND first), `'total_asc'` (lowest VND first), `'items_desc'`, or `'items_asc'`
        - `page` & `limit` (1..100, default 10): e.g. pass `limit=3, sort_by='total_desc'` for the 3 orders with the highest VND.
        """
        clamped_limit = max(1, min(limit, 100))
        clamped_page = max(1, page)
        return await _get_internal(
            f"/orders/{vendor_id}",
            {
                "from": from_date,
                "to": to_date,
                "page": str(clamped_page),
                "limit": str(clamped_limit),
                "sortBy": sort_by,
            },
        )

    @tool
    async def get_pre_orders(
        status: Literal[
            "PENDING",
            "APPROVED",
            "DECLINED",
            "EXPIRED",
            "ACTIVE",
            "CANCELLED",
            "COMPLETED",
        ]
        | None = None,
        awaiting: bool | None = None,
        page: int = 1,
        limit: int = 10,
        sort_by: Literal[
            "recent",
            "oldest",
            "total_desc",
            "total_asc",
            "items_desc",
            "items_asc",
            "cycles_desc",
            "cycles_asc",
        ] = "recent",
    ) -> dict[str, Any]:
        """Get recurring / pre-order requests for this vendor (request number, customer, recurrence frequency, duration/cycles, subtotal, status).
        - `status`: optional filter (`PENDING`, `APPROVED`, `DECLINED`, `EXPIRED`, `ACTIVE`, `CANCELLED`, `COMPLETED`).
        - `awaiting`: set `True` to list recurring requests still awaiting this vendor's approval.
        - `sort_by`: `'recent'` (default), `'oldest'`, `'total_desc'`, `'total_asc'`, `'items_desc'`, `'items_asc'`, `'cycles_desc'`, or `'cycles_asc'`.
        - `page` & `limit` (1..100, default 10).
        """
        clamped_limit = max(1, min(limit, 100))
        clamped_page = max(1, page)
        return await _get_internal(
            f"/pre-orders/{vendor_id}",
            {
                "status": status,
                "awaiting": "true" if awaiting is True else ("false" if awaiting is False else None),
                "page": str(clamped_page),
                "limit": str(clamped_limit),
                "sortBy": sort_by,
            },
        )

    @tool
    async def get_ratings_summary(
        from_date: str | None = None,
        to_date: str | None = None,
    ) -> dict[str, Any]:
        """Get vendor average rating, rating counts by star, and top rated products."""
        return await _get_internal(
            f"/ratings/{vendor_id}", {"from": from_date, "to": to_date}
        )

    @tool
    async def get_products_and_stock(
        query: str | None = None,
        stock_filter: Literal["all", "out_of_stock", "low"] = "all",
        page: int = 1,
        limit: int = 50,
        sort_by: Literal["created_at", "price", "cost", "stock", "title"] = "created_at",
        sort_order: Literal["asc", "desc"] = "desc",
    ) -> dict[str, Any]:
        """List the vendor's products with unit price, cost, stockQuantity, and unit.
        - `query`: optional substring filter on product title.
        - `stock_filter`: `"all"` (default), `"out_of_stock"` (stock == 0), or `"low"` (running low).
        - `sort_by`: `"created_at"` (default), `"price"`, `"cost"`, `"stock"`, or `"title"`.
        - `sort_order`: `"desc"` (default) or `"asc"`.
        - `page` & `limit` (1..100, default 50): paginate when `totalCount > limit`.
        """
        clamped_limit = max(1, min(limit, 100))
        clamped_page = max(1, page)
        return await _get_internal(
            f"/products/{vendor_id}",
            {
                "q": query,
                "stockFilter": stock_filter,
                "page": str(clamped_page),
                "limit": str(clamped_limit),
                "sortBy": sort_by,
                "sortOrder": sort_order,
            },
        )

    @tool
    def search_vendor_guide(query: str, top_k: int = 3) -> list[dict]:
        """Search the vendor FAQ and platform guide for instructions (orders, pre-orders, wallet, products, stock, collections, storefront)."""
        clamped_k = max(1, min(top_k, 5))
        vector = embeddings.embed_query(query)
        return db.search_knowledge_chunks(
            vector, topic="VENDOR_OPERATIONS", top_k=clamped_k
        )

    @tool
    def render_chart(
        kind: Literal["bar", "breakdown"],
        title: str,
        bucket: Literal["day", "month"] | None = None,
        value_unit: Literal["vnd", "count"] = "vnd",
        points: list[dict[str, Any]] | None = None,
        items: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        """Render a visual chart inside the chat reply using real data already fetched from store tools.
        - Use `kind="bar"` for vertical bar/column charts:
          - Time-series trends: pass `bucket="day"` or `"month"` and `points=[{"period": "YYYY-MM-DD", "amount": 150000, "order_count": 3}, ...]`.
          - Category/product/status comparisons: pass `items=[{"label": "...", "value": 150000, "display": "150.000 ₫"}, ...]`.
        - Use `kind="breakdown"` for horizontal proportion bars (`items=[{"label": "...", "value": 10, "display": "10 · 50%"}, ...]`).
        Only call this when a visual chart helps (e.g. sales trends, product comparisons, order status breakdown, or when the user asks for a chart/graph). Never invent numbers.
        """
        if kind == "bar" and points is not None and items is None:
            normalized_points = []
            for p in points:
                if not isinstance(p, dict) or not p.get("period"):
                    continue
                normalized_points.append(
                    {
                        "period": str(p["period"]),
                        "amount": float(p.get("amount") or 0),
                        "order_count": int(
                            p.get("order_count") or p.get("orderCount") or 0
                        ),
                    }
                )
            return {
                "kind": "bar",
                "title": title,
                "bucket": bucket or "day",
                "value_unit": value_unit,
                "points": normalized_points,
            }

        normalized_items = []
        for idx, item in enumerate(items or []):
            if not isinstance(item, dict) or not item.get("label"):
                continue
            normalized_items.append(
                {
                    "key": str(item.get("key") or f"item-{idx}"),
                    "label": str(item["label"]),
                    "value": float(item.get("value") or 0),
                    "display": (
                        str(item["display"])
                        if item.get("display") is not None
                        else None
                    ),
                }
            )
        return {
            "kind": kind,
            "title": title,
            "value_unit": value_unit,
            "items": normalized_items,
        }

    @tool
    async def create_product(
        title: str,
        unit_price: float,
        unit_cost: float,
        unit: str,
        initial_stock: int = 0,
        description: str | None = None,
        slug: str | None = None,
        expiration_date: str | None = None,
    ) -> dict[str, Any]:
        """Create a new product for this vendor (without images; the vendor can add images afterward on the product page).
        Requires `title`, `unit_price` (>= `unit_cost`), `unit_cost`, and `unit` (e.g. "cái", "hộp", "túi 500g").
        `initial_stock` defaults to 0 if not specified. `slug` is auto-generated from `title` if omitted.
        """
        payload: dict[str, Any] = {
            "title": title,
            "unitPrice": unit_price,
            "unitCost": unit_cost,
            "unit": unit,
            "initialStock": initial_stock,
        }
        if description is not None:
            payload["description"] = description
        if slug is not None:
            payload["slug"] = slug
        if expiration_date is not None:
            payload["expirationDate"] = expiration_date
        return await _request_internal(
            "POST", f"/products/{vendor_id}", json_body=payload
        )

    @tool
    async def bulk_create_products(
        items: list[dict[str, Any]],
    ) -> dict[str, Any]:
        """Create multiple new products for this vendor in a single atomic transaction (without images).
        ALWAYS prefer this instead of calling `create_product` repeatedly when creating more than 1 product.
        Each item in `items` must include `title`, `unit_price` (>= `unit_cost`), `unit_cost`, and `unit`, with optional `initial_stock` (default 0), `description`, `slug`, and `expiration_date`.
        Rolls back the entire batch if any product fails validation.
        """
        normalized_items: list[dict[str, Any]] = []
        for raw in items:
            if not isinstance(raw, dict):
                continue
            entry: dict[str, Any] = {}
            field_map = {
                "title": "title",
                "description": "description",
                "slug": "slug",
                "unit": "unit",
                "unit_price": "unitPrice",
                "unitPrice": "unitPrice",
                "unit_cost": "unitCost",
                "unitCost": "unitCost",
                "initial_stock": "initialStock",
                "initialStock": "initialStock",
                "expiration_date": "expirationDate",
                "expirationDate": "expirationDate",
            }
            for src_k, dst_k in field_map.items():
                if src_k in raw and raw[src_k] is not None:
                    entry[dst_k] = raw[src_k]
            if entry:
                normalized_items.append(entry)
        return await _request_internal(
            "POST",
            f"/products/{vendor_id}/bulk",
            json_body={"items": normalized_items},
        )

    @tool
    async def update_product(
        product_id: str,
        title: str | None = None,
        description: str | None = None,
        slug: str | None = None,
        unit_price: float | None = None,
        unit_cost: float | None = None,
        unit: str | None = None,
        expiration_date: str | None = None,
    ) -> dict[str, Any]:
        """Update an existing product belonging to this vendor.
        Always call `get_products_and_stock` first to find the exact `product_id`.
        Only pass the fields that need to be changed (`unit_price` must be >= `unit_cost`).
        `expiration_date` should be an ISO-8601 date string if provided.
        """
        payload: dict[str, Any] = {}
        if title is not None:
            payload["title"] = title
        if description is not None:
            payload["description"] = description
        if slug is not None:
            payload["slug"] = slug
        if unit_price is not None:
            payload["unitPrice"] = unit_price
        if unit_cost is not None:
            payload["unitCost"] = unit_cost
        if unit is not None:
            payload["unit"] = unit
        if expiration_date is not None:
            payload["expirationDate"] = expiration_date
        if not payload:
            return {"error": True, "message": "No fields provided to update."}
        return await _request_internal(
            "PATCH", f"/products/{vendor_id}/{product_id}", json_body=payload
        )

    @tool
    async def update_product_stock(
        product_id: str,
        stock: int | None = None,
        delta: int | None = None,
    ) -> dict[str, Any]:
        """Set or adjust the stock quantity of an existing product belonging to this vendor.
        Always call `get_products_and_stock` first to find the exact `product_id`.
        Pass EITHER `stock` (absolute non-negative integer) OR `delta` (signed integer adjustment like +10 or -5).
        """
        payload: dict[str, Any] = {}
        if stock is not None:
            payload["stock"] = stock
        if delta is not None:
            payload["delta"] = delta
        return await _request_internal(
            "PATCH", f"/products/{vendor_id}/{product_id}/stock", json_body=payload
        )

    @tool
    async def delete_product(product_id: str) -> dict[str, Any]:
        """Delete an existing product belonging to this vendor. Only call when the vendor explicitly asks to delete a product.
        Always call `get_products_and_stock` first to confirm the exact `product_id`.
        """
        return await _request_internal("DELETE", f"/products/{vendor_id}/{product_id}")

    @tool
    async def bulk_update_products(
        items: list[dict[str, Any]] | None = None,
        query: str | None = None,
        product_ids: list[str] | None = None,
        price_adjustment_mode: Literal["percent", "fixed"] | None = None,
        price_adjustment_value: float | None = None,
        cost_adjustment_mode: Literal["percent", "fixed"] | None = None,
        cost_adjustment_value: float | None = None,
        set_unit_price: float | None = None,
        set_unit_cost: float | None = None,
        set_stock: int | None = None,
        stock_delta: int | None = None,
    ) -> dict[str, Any]:
        """Mass-update prices, costs, titles, units, or stock across multiple vendor products in a single atomic transaction.
        Use this instead of calling `update_product` / `update_product_stock` repeatedly when updating more than 1 product.
        - Per-product different edits: pass `items=[{"product_id": "...", "title": "...", "unit_price": 50000, "unit_cost": 30000, "unit": "...", "set_stock": 10, "stock_delta": 5}, ...]` (only include fields to change per item).
        - Shared rule across products: omit `items` and target via `query` (or omit both `query` and `product_ids` for ALL products) or `product_ids`, with `price_adjustment_mode`/`price_adjustment_value`, `set_unit_price`, `set_stock`, or `stock_delta`.
        Rolls back all changes if any product fails validation (e.g. price < cost or negative stock).
        """
        payload: dict[str, Any] = {}
        if items is not None:
            normalized_items: list[dict[str, Any]] = []
            for raw in items:
                if not isinstance(raw, dict):
                    continue
                pid = raw.get("product_id") or raw.get("productId")
                if not pid:
                    continue
                entry: dict[str, Any] = {"productId": str(pid)}
                field_map = {
                    "title": "title",
                    "description": "description",
                    "slug": "slug",
                    "unit": "unit",
                    "unit_price": "unitPrice",
                    "unitPrice": "unitPrice",
                    "unit_cost": "unitCost",
                    "unitCost": "unitCost",
                    "expiration_date": "expirationDate",
                    "expirationDate": "expirationDate",
                    "set_stock": "setStock",
                    "setStock": "setStock",
                    "stock_delta": "stockDelta",
                    "stockDelta": "stockDelta",
                }
                for src_k, dst_k in field_map.items():
                    if src_k in raw and raw[src_k] is not None:
                        entry[dst_k] = raw[src_k]
                normalized_items.append(entry)
            payload["items"] = normalized_items
        if query is not None:
            payload["query"] = query
        if product_ids is not None:
            payload["productIds"] = product_ids
        if price_adjustment_mode is not None and price_adjustment_value is not None:
            payload["priceAdjustment"] = {
                "mode": price_adjustment_mode,
                "value": price_adjustment_value,
            }
        if cost_adjustment_mode is not None and cost_adjustment_value is not None:
            payload["costAdjustment"] = {
                "mode": cost_adjustment_mode,
                "value": cost_adjustment_value,
            }
        if set_unit_price is not None:
            payload["setUnitPrice"] = set_unit_price
        if set_unit_cost is not None:
            payload["setUnitCost"] = set_unit_cost
        if set_stock is not None:
            payload["setStock"] = set_stock
        if stock_delta is not None:
            payload["stockDelta"] = stock_delta
        return await _request_internal(
            "PATCH", f"/products/{vendor_id}/bulk", json_body=payload
        )

    @tool
    async def bulk_delete_products(
        product_ids: list[str] | None = None,
        query: str | None = None,
    ) -> dict[str, Any]:
        """Delete multiple products belonging to this vendor in a single atomic transaction.
        ALWAYS prefer this instead of calling `delete_product` repeatedly when deleting more than 1 product, and ONLY call when the vendor explicitly asks to delete those products.
        Pass `product_ids` (looked up via `get_products_and_stock`) and/or `query` (case-insensitive substring match on product title).
        Rolls back / aborts if any matching product is in active orders.
        """
        payload: dict[str, Any] = {}
        if product_ids is not None:
            payload["productIds"] = product_ids
        if query is not None:
            payload["query"] = query
        if not payload:
            return {
                "error": True,
                "message": "Provide product_ids or query to select products to delete.",
            }
        return await _request_internal(
            "POST", f"/products/{vendor_id}/bulk-delete", json_body=payload
        )

    return [
        get_storefront_overview,
        get_wallet_summary,
        get_sales_and_profit_summary,
        get_product_sales,
        get_orders_summary,
        get_pre_orders,
        get_ratings_summary,
        get_products_and_stock,
        search_vendor_guide,
        render_chart,
        create_product,
        bulk_create_products,
        update_product,
        update_product_stock,
        delete_product,
        bulk_update_products,
        bulk_delete_products,
    ]

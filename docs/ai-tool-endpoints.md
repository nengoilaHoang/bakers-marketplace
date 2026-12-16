# AI Tool Endpoints Reference

All backend endpoints invoked as tools by the AI service (`ai/`).

- **Base URL:** `${BACKEND_URL}/ai/internal/vendor` (e.g. `http://backend:4000/api/ai/internal/vendor`)
- **Authentication:** `x-ai-service-secret` header (`AI_SERVICE_SECRET` or fallback `GOOGLE_API_KEY`)
- **Router:** [ai-internal-vendor.route.ts](../be/src/routes/ai-internal-vendor.route.ts)
- **Controller:** [ai-internal-vendor.controller.ts](../be/src/controllers/ai-internal-vendor.controller.ts)

---

## 1. Dashboard AI Tools ([dashboard/tools.py](../ai/src/ai/agents/dashboard/tools.py))

### Read / Analytics Endpoints

| AI Tool | Method | Path | Query Parameters | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `get_storefront_overview` | `GET` | `/storefront/:vendorId` | — | Storefront, brand name/domain, and release summaries |
| `get_wallet_summary` | `GET` | `/wallet/:vendorId` | — | Wallet balance, pending balance, and recent 10 entries |
| `get_sales_and_profit_summary` | `GET` | `/sales/:vendorId` | `from`, `to` (`YYYY-MM-DD`, defaults to last 30 days) | Revenue, net earnings/profit, and product sales totals |
| `get_product_sales` | `GET` | `/sales/:vendorId` | `from`, `to` (`YYYY-MM-DD`) *(tool also filters/sorts/paginates in Python by `product_query`, `sort_by`, `sort_order`, `page`, `limit`)* | Product-level units sold (`quantity`), `grossAmount`, and `netAmount` |
| `get_orders_summary` | `GET` | `/orders/:vendorId` | `from`, `to`, `page` (1+), `limit` (1–100, default 10), `sortBy` (`recent`, `oldest`, `total_desc`, `total_asc`, `items_desc`, `items_asc`) | Order counts by status + paginated/sorted vendor orders |
| `get_pre_orders` | `GET` | `/pre-orders/:vendorId` | `status` (`PENDING`, `APPROVED`, `DECLINED`, `EXPIRED`, `ACTIVE`, `CANCELLED`, `COMPLETED`), `awaiting` (`true`\|`false`), `page` (1+), `limit` (1–100, default 10), `sortBy` (`recent`, `oldest`, `total_desc`, `total_asc`, `items_desc`, `items_asc`, `cycles_desc`, `cycles_asc`) | Recurring / pre-order requests (code, customer, cycles, subtotal, status) |
| `get_ratings_summary` | `GET` | `/ratings/:vendorId` | `from`, `to` (`YYYY-MM-DD`) | Average rating, star breakdown, and top-rated products |
| `get_products_and_stock` | `GET` | `/products/:vendorId` | `q`, `stockFilter` (`all`, `out_of_stock`, `low`), `page` (1+), `limit` (1–100, default 50), `sortBy` (`created_at`, `price`, `cost`, `stock`, `title`), `sortOrder` (`asc`, `desc`) | Vendor product catalog with unit price, cost, stock quantity, and unit |

### Product & Stock Mutation Endpoints

| AI Tool | Method | Path | Request Body | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `create_product` | `POST` | `/products/:vendorId` | `title`, `unitPrice`, `unitCost`, `unit`, optional `description`, `slug`, `expirationDate`, `initialStock` | Create a single product |
| `bulk_create_products` | `POST` | `/products/:vendorId/bulk` | `{ items: [...] }` (1–200 items) | Atomically create multiple products |
| `update_product` | `PATCH` | `/products/:vendorId/:productId` | Optional `title`, `description`, `unitPrice`, `unitCost`, `unit`, `slug`, `expirationDate` | Update a single product's metadata/pricing |
| `update_product_stock` | `PATCH` | `/products/:vendorId/:productId/stock` | `mode` (`set`\|`delta`), `quantity` | Set or adjust stock for a single product |
| `bulk_update_products` | `PATCH` | `/products/:vendorId/bulk` | `items` or `query`/`productIds`, `priceAdjustment`, `costAdjustment`, `setUnitPrice`, `setUnitCost`, `setStock`, `stockDelta` | Atomically update pricing/cost/stock across multiple products |
| `delete_product` | `DELETE` | `/products/:vendorId/:productId` | — | Delete a single product |
| `bulk_delete_products` | `POST` | `/products/:vendorId/bulk-delete` | `{ productIds?, query? }` | Atomically delete multiple products |

---

## 2. Builder AI Tools ([builder/tools.py](../ai/src/ai/agents/builder/tools.py))

| AI Tool | Method | Path | Request Body | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `test_collection_data_source` | `POST` | `/data-source/:vendorId/test` | `CollectionDataSource` (`type`: `all_products`\|`collection`\|`query`\|`manual`, `collectionSlug`, `query`, `tags`, `minPrice`, `maxPrice`, `inStockOnly`, `sort`, `limit`, etc.) | Validate a `COLLECTION_GRID` / `COLLECTION_CAROUSEL` data source and return `matchCount` / availability before proposing a patch |

> **Note:** Other tools in `dashboard/tools.py` (`search_vendor_guide`, `render_chart`) and `builder/tools.py` (`search_knowledge_chunks`, `search_component_schemas`, `propose_*_patch`) run locally against Postgres/pgvector, Ollama embeddings, or virtual layout state without calling backend HTTP endpoints.

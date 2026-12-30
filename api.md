# WooCommerce API reference

All WooCommerce calls go through Deskline unified dispatch:

```
POST /v1/platform/dispatch
{ "serviceId": "woocommerce", "category": "ecommerce",
  "resource": "<resource>", "operation": "<operation>",
  "consumerId": "<end user id>", "record": { }, "id": "<record id>",
  "limit": 25, "cursor": "<cursor>", "scopes": ["<resource>:read"] }
```

List responses carry `data` plus a `pagination` block with
`nextCursor` and `hasMore`. Errors use the shared Deskline
envelope: `code`, `message`, `fix`, `guideUrl`, and `details`
with a `requestId`.

## Resources

### customers

Operations: list, get, create, update, void, delete and batch.
Custom fields: lossless.

| Operation | Client method |
| --- | --- |
| list | `customers.list(params) and .listAll(params)` |
| get | `customers.retrieve(id)` |
| create | `customers.create(record)` |
| update | `customers.update(id, record)` |
| void | `customers.void(id)` |
| delete | `customers.delete(id)` |
| batch | `customers.batch(records, itemOperation)` |

### listing

Operations: list, get, create, update, void, delete and batch.
Custom fields: lossless.

| Operation | Client method |
| --- | --- |
| list | `listing.list(params) and .listAll(params)` |
| get | `listing.retrieve(id)` |
| create | `listing.create(record)` |
| update | `listing.update(id, record)` |
| void | `listing.void(id)` |
| delete | `listing.delete(id)` |
| batch | `listing.batch(records, itemOperation)` |

### orders

Operations: list, get, create, update, void, delete and batch.
Custom fields: lossless.

| Operation | Client method |
| --- | --- |
| list | `orders.list(params) and .listAll(params)` |
| get | `orders.retrieve(id)` |
| create | `orders.create(record)` |
| update | `orders.update(id, record)` |
| void | `orders.void(id)` |
| delete | `orders.delete(id)` |
| batch | `orders.batch(records, itemOperation)` |

### products

Operations: list, get, create, update, void, delete and batch.
Custom fields: lossless.

| Operation | Client method |
| --- | --- |
| list | `products.list(params) and .listAll(params)` |
| get | `products.retrieve(id)` |
| create | `products.create(record)` |
| update | `products.update(id, record)` |
| void | `products.void(id)` |
| delete | `products.delete(id)` |
| batch | `products.batch(records, itemOperation)` |

### settings

Operations: list, get, create, update, void, delete and batch.
Custom fields: lossless.

| Operation | Client method |
| --- | --- |
| list | `settings.list(params) and .listAll(params)` |
| get | `settings.retrieve(id)` |
| create | `settings.create(record)` |
| update | `settings.update(id, record)` |
| void | `settings.void(id)` |
| delete | `settings.delete(id)` |
| batch | `settings.batch(records, itemOperation)` |

### stores

Operations: list, get, create, update, void, delete and batch.
Custom fields: lossless.

| Operation | Client method |
| --- | --- |
| list | `stores.list(params) and .listAll(params)` |
| get | `stores.retrieve(id)` |
| create | `stores.create(record)` |
| update | `stores.update(id, record)` |
| void | `stores.void(id)` |
| delete | `stores.delete(id)` |
| batch | `stores.batch(records, itemOperation)` |

## Platform endpoints this client also uses

| Endpoint | Purpose |
| --- | --- |
| POST /v1/platform/dispatch | Every resource operation above |
| GET /v1/platform/coverage | Live coverage list for all connectors |
| GET /v1/end-users, POST /v1/end-users | End users for hosted connect |
| POST /v1/auth-sessions | Hosted connect sessions |
| GET /v1/webhook-endpoints, POST /v1/webhook-endpoints | Webhook endpoints |
| GET /health | Service health |

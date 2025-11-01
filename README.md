# Monk Commerce (Node.js + MongoDB)

This project implements a REST API for managing coupons (cart-wise, product-wise, and BxGy) and for checking / applying them to a cart.

## What is included
- Express + Mongoose app
- Coupon model with flexible `details` field so new coupon types can be added easily
- Endpoints:
- `POST /coupons` - create coupon
- `GET /coupons` - list coupons
- `GET /coupons/:id` - get coupon
- `PUT /coupons/:id` - update coupon
- `DELETE /coupons/:id` - delete
- `POST /applicable-coupons` - returns coupons applicable to given cart with computed discount amounts
- `POST /apply-coupon/:id` - applies a specific coupon to cart and returns updated cart with per-item discounts

## How to run
1. `git clone <this-repo>`
2. `cd monk-commerce`
3. `cp .env.example .env` and update `MONGO_URI` if needed
4. `npm install`
5. `npm run dev` (or `npm start`)

## Schema (simplified)
Coupon document:
```json
{
"code": "SUMMER10",
"type": "cart-wise",
"details": { /* depends on type */ },
"start_date": "2025-01-01T00:00:00Z",
"end_date": null,
"active": true
}
```

### Implemented `details` formats
- cart-wise: `{ "threshold": 100, "discount": 10, "discount_type": "percent" }`
- product-wise: `{ "product_id": 123, "discount": 20, "discount_type": "percent" }`
- bxgy: `{ "buy_products": [{"product_id":1,"quantity":2}], "get_products": [{"product_id":3,"quantity":1}], "repetition_limit": 2 }`

## Examples (curl)
Create a cart-wise coupon:
```bash
curl -X POST http://localhost:3000/coupons -H 'Content-Type: application/json' -d '{"code":"CART10","type":"cart-wise","details":{"threshold":100,"discount":10,"discount_type":"percent"}}'
```

Check applicable coupons for a cart:
```bash
curl -X POST http://localhost:3000/applicable-coupons -H 'Content-Type: application/json' -d '{"cart":{"items":[{"product_id":1,"quantity":6,"price":50},{"product_id":2,"quantity":3,"price":30},{"product_id":3,"quantity":2,"price":25}]}}'
```

Apply a coupon:
```bash
curl -X POST http://localhost:3000/apply-coupon/<couponId> -H 'Content-Type: application/json' -d '{"cart":{"items":[{"product_id":1,"quantity":6,"price":50},{"product_id":2,"quantity":3,"price":30},{"product_id":3,"quantity":2,"price":25}]}}'
```

## Cases considered
We enumerated many scenarios and implemented core ones.

### Cart-wise
- Percentage discount on entire cart when `total > threshold` (implemented)
- Flat amount discount on entire cart (implemented)
- Start/end date validity and `active` flag (implemented)
- Combinability (NOT implemented) — whether multiple coupons can be stacked
- Minimum item count instead of threshold (NOT implemented) — could be added to `details`

### Product-wise
- Percentage/flat discounts targeted at a specific product (implemented)
- Target multiple products (NOT implemented directly, but can be represented by multiple coupons or extend `details.product_ids`)
- Conditional product-wise (e.g., only if cart total > X) (NOT implemented)

### BxGy
- `buy_products` and `get_products` arrays with repetition_limit (implemented basic behavior)
- Different interpretation modes: buy must be of same product vs aggregated across listed products — we documented a chosen interpretation and implemented an aggregated/generic approach
- Free items must exist in cart to be given free (implemented)
- Free items are chosen by match in `get_products` only (NOT implemented: auto-add free item to cart if not present)
- Prioritization when multiple get-products present (NOT implemented: current implementation frees per configured quantities)

### Other coupon-related cases (documented but not implemented)
- Coupon combinability / stacking rules
- Blackout categories (apply only to categories / brands)
- User or segment restrictions (only for certain users)
- Usage limits per user or global usage counters
- One-time-use coupons / redemption tracking
- Coupons modifying shipping cost or taxes
- Coupons that give percent off after applying floor/ceiling values (e.g., max discount cap)
- Coupons targeting variants/options (e.g. sizes/colors)

## Assumptions
- Prices in cart items are the unit price; `quantity` is integer
- Cart items with the same `product_id` may appear once. If they appear multiple times, they are aggregated in calculation functions.
- For BxGy we assume the free items must already exist in the cart; we do not auto-insert freebies.
- Product IDs are compared by stringified equality (supports numeric/string IDs)
- No authorization/authentication; this is a demonstration prototype

## Limitations
- No concurrency-safe usage counters for coupons (e.g., global redemption limits) — would require DB atomic operations
- No coupon combinability logic; `applicable-coupons` shows candidates but doesn't compute best combination
- BxGy interpretation is simplified; real e-commerce implementations may require complex matching algorithms and prioritization
- No product/catalog DB; coupon engine relies on product_id present in cart to compute discounts
- No tests included (add unit tests for `utils/couponEngine.js` in future)

## Suggestions / Next steps
- Add unit tests for each coupon scenario
- Add combinability/stacking rules and computation of optimal coupon or bundle
- Add user-level usage tracking and atomic DB counters
- Support coupons that add free items if not present in cart (auto-add)
- Add admin UI for managing coupons


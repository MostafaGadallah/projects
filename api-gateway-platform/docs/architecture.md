# Architecture Documentation — Developer API Gateway

## System Architecture Diagram

```text
[ Client / Third-Party Consumer ]
               │
               ▼  (HTTP Requests with X-API-Key)
    ┌──────────────────────┐
    │     API Gateway      │
    │ (/gateway/:projId/*) │
    └──────────┬───────────┘
               │
               ▼
    ┌──────────────────────┐
    │ API Key Auth Check   │  ---> Hashed lookup against DB (SHA-256)
    └──────────┬───────────┘       Verifies Project & Owner Active Status
               │
               ▼
    ┌──────────────────────┐
    │ Rate Limiter Engine  │  ---> RateLimitStore Interface (Memory default, Redis-ready)
    └──────────┬───────────┘       Injects X-RateLimit-* headers & enforces 429 status
               │
               ▼
    ┌──────────────────────┐
    │ Upstream Demo Router │  ---> Internal Demo Resources (/demo-api/*)
    └──────────┬───────────┘
               │
               ▼
    ┌──────────────────────┐
    │ Usage Logging &      │  ---> Asynchronous recording in ApiRequestLog
    │ Analytics Engine     │       Aggregates Total, Success, Errors & Latency
    └──────────────────────┘
```

---

## Architectural Principles & Technical Choices

### 1. API Key Security & One-Time Secret Principle
- API Keys are generated using `crypto.randomBytes(24)` in the format `sk_live_<48-hex-chars>`.
- The secret key is returned **ONLY ONCE** to the developer upon creation.
- The database stores **only**:
  - `keyPrefix`: First 12 characters (e.g. `sk_live_a1b2`) for listing and identification.
  - `keyHash`: SHA-256 cryptographic hash for authentication.
- Plaintext secrets are never stored in the database or returned from list endpoints.

### 2. Multi-Tenant Project Isolation
- Every resource (`ApiProject`, `ApiKey`, `ApiRequestLog`, `RateLimitPolicy`) is strictly scoped by `ownerId`.
- Server-side authorization ensures Developer A cannot inspect, modify, or query logs/keys belonging to Developer B.

### 3. Extensible Rate Limiter Design
- The rate limiter is designed behind a clean `RateLimitStore` interface:
  ```typescript
  export interface RateLimitStore {
    increment(key: string, windowMs: number): Promise<{ total: number; resetTimeMs: number }>;
    reset(key: string): Promise<void>;
  }
  ```
- Defaults to `MemoryRateLimitStore` for standalone local development without external dependencies.
- Can be seamlessly swapped for a `RedisRateLimitStore` in distributed production setups without altering gateway logic.

### 4. Gateway Pipeline & Observability
- Incoming requests to `/gateway/:projectId/*` undergo a strict 10-step execution pipeline:
  1. Extract `projectId` and sub-path.
  2. Extract `X-API-Key` header.
  3. Validate key against SHA-256 hash.
  4. Confirm key active status, expiration date, and project association.
  5. Confirm project and owner account status are `ACTIVE`.
  6. Fetch project `RateLimitPolicy`.
  7. Check rate limiter; inject `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.
  8. Return `429 Too Many Requests` if limit exceeded.
  9. Proxy to upstream service or return demo response.
  10. Record metadata (`requestId`, `method`, `path`, `statusCode`, `responseTimeMs`, `userAgent`, `ipAddress`, `errorCode`) in `ApiRequestLog`.
- Every response includes a unique `X-Request-ID` header.

### 5. Database Schema & Aggregation
- Uses SQLite via Prisma ORM for seamless local developer setup.
- Foreign keys with `onDelete: Cascade` ensure clean relational integrity.
- Indexed fields (`projectId`, `requestTimestamp`, `statusCode`, `keyPrefix`) ensure high performance under query and analytics aggregation.

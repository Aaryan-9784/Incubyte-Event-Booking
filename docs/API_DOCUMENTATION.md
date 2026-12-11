# API Documentation

Machine-readable OpenAPI 3.0.3 specification: [docs/openapi.yaml](openapi.yaml)

Local Base URL: `http://localhost:5000/api`
Production Base URL: `https://incubyte-event-booking.onrender.com/api`
All JSON responses follow consistent envelopes:

- **Success**: `{ "success": true, "message": "...", "data": ... }`
- **Error**: `{ "success": false, "message": "...", "error": { "code": "...", "message": "...", "details": [...] } }`

## Authentication Model

- Browser clients authenticate via `HttpOnly`, `SameSite` cookies (`access_token` + `csrf_token`) set on `POST /api/auth/login` and `POST /api/auth/register`. State-changing cookie requests (`POST`, `PUT`, `DELETE`) require a matching `X-CSRF-Token` header returned in auth JSON payloads and stored in memory.
- API clients may authenticate with `Authorization: Bearer <jwt>`.

## Endpoint Summary

| Method   | Path                                   | Auth     | Role    | Description                                                  |
| -------- | -------------------------------------- | -------- | ------- | ------------------------------------------------------------ |
| `GET`    | `/api/health`                          | Public   | -       | Operational health check                                     |
| `POST`   | `/api/auth/register`                   | Public   | -       | Register `USER` account                                      |
| `POST`   | `/api/auth/login`                      | Public   | -       | Login and issue JWT + cookies                                |
| `POST`   | `/api/auth/forgot-password`            | Public   | -       | Request single-use password reset link                       |
| `POST`   | `/api/auth/reset-password`             | Public   | -       | Reset password using valid reset token                       |
| `POST`   | `/api/auth/logout`                     | Public   | -       | Clear authentication cookies                                 |
| `GET`    | `/api/auth/me`                         | Required | Any     | Current user profile & CSRF token                            |
| `GET`    | `/api/events`                          | Public   | -       | Paginated upcoming events                                    |
| `GET`    | `/api/events/search`                   | Public   | -       | Filtered event search                                        |
| `GET`    | `/api/events/:id`                      | Public   | -       | Event detail lookup                                          |
| `GET`    | `/api/events/admin/stats`              | Required | `ADMIN` | Dashboard aggregate metrics                                  |
| `POST`   | `/api/events`                          | Required | `ADMIN` | Create event                                                 |
| `PUT`    | `/api/events/:id`                      | Required | `ADMIN` | Update event preserving bookings                             |
| `DELETE` | `/api/events/:id`                      | Required | `ADMIN` | Delete event (blocked if bookings exist)                     |
| `POST`   | `/api/events/:id/add-seats`            | Required | `ADMIN` | Atomically add seats (`{ "seats": N }`)                      |
| `GET`    | `/api/payments/razorpay/config`        | Public   | -       | Public Razorpay availability & non-secret key ID             |
| `POST`   | `/api/events/:id/book`                 | Required | Any     | Transaction-safe direct ticket booking (`{ "tickets": N }`)  |
| `POST`   | `/api/events/:id/book/razorpay-order`  | Required | Any     | Pre-flight seat check & server-calculated Razorpay INR order |
| `POST`   | `/api/events/:id/book/razorpay-verify` | Required | Any     | Verify HMAC-SHA256 payment signature & book seats atomically |
| `GET`    | `/api/bookings/me`                     | Required | Any     | Logged-in user's booking history                             |
| `POST`   | `/api/bookings/:id/cancel`             | Required | Owner   | Cancel booking & restore seats                               |

Full schemas, query parameters, and error codes are defined in [docs/openapi.yaml](openapi.yaml) and [docs/API_CONTRACT.md](API_CONTRACT.md).

# API Contract — Incubyte Event Ticket Booking System

Base URL: `/api`
Content-Type: `application/json`

## Standard Response Envelopes

### Success Response
```json
{
  "success": true,
  "message": "Optional human-readable summary",
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address"
      }
    ]
  }
}
```

---

## 1. Health Endpoint (Operational)

### `GET /api/health`
- **Authentication**: None
- **Required Role**: Public
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "status": "ok",
      "timestamp": "2026-12-10T15:30:00.000Z"
    }
  }
  ```

---

## 2. Authentication Endpoints (Implemented in Master Prompt 1)

### `POST /api/auth/register`
- **Authentication**: None
- **Required Role**: Public (always creates `USER`; `role` cannot be escalated)
- **Request Body**:
  ```json
  {
    "name": "string (2..120 chars, trimmed)",
    "email": "string (valid email, normalized to lowercase)",
    "password": "string (8..72 chars)"
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": "uuid",
        "name": "string",
        "email": "string",
        "role": "USER",
        "createdAt": "ISO-8601 UTC timestamp"
      },
      "accessToken": "jwt-token"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): Invalid email, missing required fields, weak/short password, or disallowed fields (e.g., attempting to pass `role: "ADMIN"` when strict validation rejects unknown/privilege fields).
  - `409 Conflict` (`EMAIL_ALREADY_EXISTS`): Normalized email is already registered.

### `POST /api/auth/login`
- **Authentication**: None
- **Required Role**: Public
- **Request Body**:
  ```json
  {
    "email": "string (valid email, normalized to lowercase)",
    "password": "string (non-empty)"
  }
  ```
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": {
        "id": "uuid",
        "name": "string",
        "email": "string",
        "role": "USER | ADMIN",
        "createdAt": "ISO-8601 UTC timestamp"
      },
      "accessToken": "jwt-token"
    }
  }
  ```
- **Error Responses**:
  - `400 Bad Request` (`VALIDATION_ERROR`): Missing or invalid email/password format.
  - `401 Unauthorized` (`INVALID_CREDENTIALS`): Unknown email or incorrect password (uniform error to avoid account enumeration).

### `GET /api/auth/me`
- **Authentication**: Required (`Authorization: Bearer <token>`)
- **Required Role**: `USER` or `ADMIN`
- **Request Body**: None
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "uuid",
        "name": "string",
        "email": "string",
        "role": "USER | ADMIN",
        "createdAt": "ISO-8601 UTC timestamp"
      }
    }
  }
  ```
- **Error Responses**:
  - `401 Unauthorized` (`UNAUTHORIZED` / `TOKEN_EXPIRED` / `INVALID_TOKEN`): Missing Bearer header, malformed token, invalid signature, expired token, or user no longer exists.

---

## 3. Event Endpoints (Planned for Master Prompt 2)

### `POST /api/events`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `ADMIN`
- **Request Body**:
  ```json
  {
    "eventCode": "string (unique, 3..50 chars, alphanumeric/hyphens)",
    "name": "string (3..200 chars)",
    "description": "string (10..5000 chars)",
    "venue": "string (2..200 chars)",
    "category": "CONFERENCE | CONCERT | WORKSHOP | SEMINAR | SPORTS | THEATER | NETWORKING | OTHER",
    "eventDateTime": "ISO-8601 UTC datetime (must be in the future)",
    "ticketPrice": "number or decimal string (>= 0, max 2 decimal places)",
    "totalSeats": "integer (> 0)"
  }
  ```
- **Response (`201 Created`)**: Created event object with `availableSeats === totalSeats`.
- **Error Responses**: `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `409` (`EVENT_CODE_EXISTS`).

### `GET /api/events`
- **Authentication**: Optional / Public
- **Required Role**: Public
- **Query Params**: `page` (default `1`), `limit` (default `10`), `upcomingOnly` (boolean, default `true`)
- **Response (`200 OK`)**: Paginated list of events with pagination metadata.
- **Error Responses**: `400` (`VALIDATION_ERROR`).

### `GET /api/events/search`
- **Authentication**: Optional / Public
- **Required Role**: Public
- **Query Params**: `q` (keyword matching name/venue/description), `category`, `fromDate`, `toDate`, `minPrice`, `maxPrice`, `availableOnly`, `page`, `limit`
- **Response (`200 OK`)**: Filtered paginated list of matching events.
- **Error Responses**: `400` (`VALIDATION_ERROR`).

### `PUT /api/events/:id`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `ADMIN`
- **Route Params**: `id` (UUID)
- **Request Body**: Updatable event fields (cannot reduce `totalSeats` below already booked seats).
- **Response (`200 OK`)**: Updated event object.
- **Error Responses**: `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`), `409` (`CONFLICT`).

### `DELETE /api/events/:id`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `ADMIN`
- **Route Params**: `id` (UUID)
- **Response (`200 OK`)**: Deletion confirmation (blocked if confirmed bookings exist, preserving booking integrity).
- **Error Responses**: `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`), `409` (`EVENT_HAS_BOOKINGS`).

---

## 4. Booking & Seat Management Endpoints (Planned for Master Prompt 2)

### `POST /api/events/:id/book`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `USER` or `ADMIN`
- **Route Params**: `id` (Event UUID)
- **Request Body**:
  ```json
  {
    "tickets": "integer (>= 1)"
  }
  ```
- **Response (`201 Created`)**: Created `CONFIRMED` booking including `ticketPriceAtBooking`, backend-computed `totalPrice`, and updated event seat snapshot.
- **Error Responses**: `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `404` (`EVENT_NOT_FOUND`), `409` (`INSUFFICIENT_SEATS` / `EVENT_ALREADY_STARTED`).

### `POST /api/events/:id/add-seats`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `ADMIN`
- **Route Params**: `id` (Event UUID)
- **Request Body**:
  ```json
  {
    "additionalSeats": "integer (>= 1)"
  }
  ```
- **Response (`200 OK`)**: Updated event with incremented `totalSeats` and `availableSeats`.
- **Error Responses**: `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`EVENT_NOT_FOUND`).

### `GET /api/bookings/me`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `USER` or `ADMIN`
- **Response (`200 OK`)**: List of bookings belonging to the authenticated user (ordered newest first), including nested event summary.
- **Error Responses**: `401` (`UNAUTHORIZED`).

### `POST /api/bookings/:id/cancel`
- **Authentication**: Required (`Bearer`)
- **Required Role**: `USER` or `ADMIN` (must own the booking)
- **Route Params**: `id` (Booking UUID)
- **Response (`200 OK`)**: Updated booking with `status: "CANCELLED"` and restored event seats.
- **Error Responses**: `400` (`VALIDATION_ERROR`), `401` (`UNAUTHORIZED`), `403` (`FORBIDDEN`), `404` (`BOOKING_NOT_FOUND`), `409` (`BOOKING_ALREADY_CANCELLED` / `EVENT_ALREADY_STARTED`).

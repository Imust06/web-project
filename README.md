# 🚆 Public Transportation Database

MySQL 8.0+ schema for a multi-modal public transportation company
(bus, tram, metro, train, ferry, cable car) with customer accounts,
ticketing, payments, smart cards and customer support.

- **Schema file:** [`database/transit_db.sql`](database/transit_db.sql)
- **Engine / charset:** InnoDB, `utf8mb4`
- **Tables:** 40 · **Views:** 3 · **Triggers:** 2

## Quick start

```bash
mysql -u root -p < database/transit_db.sql
```

This drops and recreates the `transit_db` database, so do not run it on a database you want to keep.

> The diagrams below are rendered automatically by GitHub (Mermaid).
> They are split by module to stay readable. `PK` = primary key, `FK` = foreign key.

---

## 1. Network and schedules

```mermaid
erDiagram
    transport_modes ||--o{ routes : "has"
    zones ||--o{ stops : "contains"
    stops ||--o{ stops : "parent of"
    routes ||--o{ route_stops : "defines"
    stops ||--o{ route_stops : "served at"
    routes ||--o{ trips : "runs"
    service_calendars ||--o{ trips : "operates on"
    service_calendars ||--o{ service_exceptions : "has"
    trips ||--o{ stop_times : "timetable"
    stops ||--o{ stop_times : "visited at"

    transport_modes {
        tinyint mode_id PK
        varchar code
        varchar name
    }
    zones {
        smallint zone_id PK
        varchar name
    }
    stops {
        int stop_id PK
        varchar code
        varchar name
        enum stop_type
        int parent_stop_id FK
        smallint zone_id FK
        decimal latitude
        decimal longitude
    }
    routes {
        int route_id PK
        tinyint mode_id FK
        varchar short_name
        varchar long_name
        char color
    }
    route_stops {
        int route_id PK
        tinyint direction_id PK
        smallint stop_sequence PK
        int stop_id FK
    }
    service_calendars {
        int service_id PK
        varchar name
        date start_date
        date end_date
    }
    service_exceptions {
        int service_id PK
        date exception_date PK
        enum exception_type
    }
    trips {
        int trip_id PK
        int route_id FK
        int service_id FK
        int vehicle_id FK
        int driver_id FK
        varchar headsign
    }
    stop_times {
        int trip_id PK
        smallint stop_sequence PK
        int stop_id FK
        time arrival_time
        time departure_time
    }
```

## 2. Fleet, staff and real time

```mermaid
erDiagram
    roles ||--o{ employees : "assigned"
    transport_modes ||--o{ vehicle_types : "category"
    vehicle_types ||--o{ vehicles : "type of"
    vehicles ||--o{ maintenance_records : "serviced"
    employees ||--o{ maintenance_records : "performed by"
    vehicles ||--o{ trips : "assigned to"
    employees ||--o{ trips : "drives"
    vehicles ||--o{ vehicle_positions : "tracked"
    trips ||--o{ vehicle_positions : "during"

    roles {
        tinyint role_id PK
        varchar name
    }
    employees {
        int employee_id PK
        tinyint role_id FK
        varchar employee_number
        varchar email
        enum status
    }
    vehicle_types {
        smallint type_id PK
        tinyint mode_id FK
        varchar name
        smallint seats
        enum energy
    }
    vehicles {
        int vehicle_id PK
        smallint type_id FK
        varchar fleet_number
        varchar plate_number
        enum status
    }
    maintenance_records {
        int maintenance_id PK
        int vehicle_id FK
        int performed_by FK
        enum maintenance_type
        decimal cost
    }
    vehicle_positions {
        bigint position_id PK
        int vehicle_id FK
        int trip_id FK
        decimal latitude
        decimal longitude
        datetime recorded_at
    }
```

## 3. Customers, ticketing and payments

```mermaid
erDiagram
    customer_categories ||--o{ customers : "classifies"
    customers ||--o{ customer_addresses : "has"
    customers ||--o{ payment_methods : "saves"
    customers ||--o{ favorites : "bookmarks"
    customers ||--o{ notifications : "receives"
    customers ||--o{ smart_cards : "owns"
    smart_cards ||--o{ card_transactions : "records"
    customers ||--o{ orders : "places"
    promotions ||--o{ orders : "applied to"
    orders ||--o{ tickets : "contains"
    fare_products ||--o{ tickets : "sold as"
    trips ||--o{ tickets : "reserved on"
    tickets ||--o{ validations : "scanned"
    orders ||--o{ payments : "paid by"
    payment_methods ||--o{ payments : "used for"
    payments ||--o{ refunds : "refunded via"
    customers ||--o{ subscriptions : "subscribes"
    fare_products ||--o{ subscriptions : "renews"
    fare_products ||--o{ zone_fares : "priced by"
    zones ||--o{ zone_fares : "origin / destination"

    customer_categories {
        tinyint category_id PK
        varchar name
        decimal discount_percent
    }
    customers {
        int customer_id PK
        tinyint category_id FK
        varchar email
        varchar password_hash
        enum status
    }
    payment_methods {
        int method_id PK
        int customer_id FK
        enum method_type
        varchar provider_token
        char last4
    }
    smart_cards {
        int card_id PK
        int customer_id FK
        varchar card_number
        decimal balance
        enum status
    }
    card_transactions {
        bigint transaction_id PK
        int card_id FK
        enum tx_type
        decimal amount
    }
    fare_products {
        int product_id PK
        varchar code
        enum product_type
        decimal base_price
    }
    zone_fares {
        int product_id PK
        smallint origin_zone_id PK
        smallint destination_zone_id PK
        decimal price
    }
    promotions {
        int promo_id PK
        varchar code
        enum discount_type
        decimal discount_value
    }
    orders {
        bigint order_id PK
        varchar order_number
        int customer_id FK
        int promo_id FK
        decimal total
        enum status
    }
    tickets {
        bigint ticket_id PK
        bigint order_id FK
        int product_id FK
        int customer_id FK
        int trip_id FK
        char qr_code
        enum status
    }
    validations {
        bigint validation_id PK
        bigint ticket_id FK
        int stop_id FK
        int vehicle_id FK
        enum result
    }
    payments {
        bigint payment_id PK
        bigint order_id FK
        int method_id FK
        decimal amount
        enum status
    }
    refunds {
        bigint refund_id PK
        bigint payment_id FK
        bigint ticket_id FK
        decimal amount
        enum status
    }
    subscriptions {
        int subscription_id PK
        int customer_id FK
        int product_id FK
        date next_renewal_date
        enum status
    }
```

## 4. Alerts, support and operations

```mermaid
erDiagram
    transport_modes ||--o{ service_alerts : "concerns"
    routes ||--o{ service_alerts : "affects"
    stops ||--o{ service_alerts : "affects"
    customers ||--o{ support_tickets : "opens"
    employees ||--o{ support_tickets : "handles"
    tickets ||--o{ support_tickets : "related to"
    support_tickets ||--o{ support_messages : "thread"
    vehicles ||--o{ lost_items : "found in"
    stops ||--o{ lost_items : "found at"
    customers ||--o{ lost_items : "claims"

    service_alerts {
        int alert_id PK
        int route_id FK
        int stop_id FK
        enum severity
        varchar title
        datetime starts_at
    }
    support_tickets {
        int support_id PK
        int customer_id FK
        int assigned_to FK
        enum category
        enum status
    }
    support_messages {
        bigint message_id PK
        int support_id FK
        enum sender_type
        text body
    }
    lost_items {
        int item_id PK
        int found_vehicle_id FK
        int found_stop_id FK
        enum status
    }
    audit_log {
        bigint log_id PK
        enum actor_type
        varchar action
        json details
    }
```

---

## Views

| View | Purpose |
|------|---------|
| `v_active_tickets` | Tickets currently valid, per customer |
| `v_daily_revenue` | Successful payments grouped by day and currency |
| `v_stop_departures` | Departures at each stop with route and mode |

## Triggers

| Trigger | Behavior |
|---------|----------|
| `trg_validation_consume_ride` | Decrements `rides_remaining` on an accepted entry; marks the ticket `used` at 0 |
| `trg_order_promo_used` | Increments `promotions.used_count` when an order becomes `paid` |

## Security notes

- Never store full card numbers: only the gateway token and the last 4 digits.
- Hash passwords in the application (bcrypt or argon2) before inserting.

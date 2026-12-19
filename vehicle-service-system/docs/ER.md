# ER Diagram — Vehicle Service Centre Job Card Management System

```mermaid
erDiagram
    CUSTOMER ||--o{ VEHICLE : owns
    VEHICLE ||--o{ SERVICE_BOOKING : booked_for
    SERVICE_BOOKING ||-o| JOB_CARD : converted_to
    TECHNICIAN ||--o{ JOB_CARD : allocated_to

    CUSTOMER {
        bigint customer_id PK "auto-generated"
        varchar customer_code UK "not null"
        varchar full_name "not null"
        varchar phone "not null"
        varchar email "not null"
        varchar address
    }
    VEHICLE {
        bigint vehicle_id PK "auto-generated"
        varchar registration_number UK "not null, unique"
        varchar make "not null"
        varchar model "not null"
        int year "1980-2100"
        varchar fuel_type "PETROL/DIESEL/CNG/ELECTRIC/HYBRID"
        bigint customer_id FK "-> customers.customer_id, not null"
        int odometer_reading ">=0"
    }
    SERVICE_BOOKING {
        bigint booking_id PK "auto-generated"
        varchar booking_number UK "not null"
        bigint vehicle_id FK "-> vehicles.vehicle_id, not null"
        date booking_date "not null"
        date preferred_date ">= booking_date"
        varchar complaint "not null"
        varchar booking_status "SCHEDULED/CHECKED_IN/CONVERTED/CANCELLED"
    }
    TECHNICIAN {
        bigint technician_id PK "auto-generated"
        varchar technician_code UK "not null"
        varchar full_name "not null"
        varchar skill_area "not null"
        varchar phone "not null"
        varchar availability_status "AVAILABLE/BUSY/ON_LEAVE"
    }
    JOB_CARD {
        bigint job_card_id PK "auto-generated"
        varchar job_card_number UK "not null"
        bigint booking_id FK,UK "-> service_bookings.booking_id, one per booking"
        bigint technician_id FK "-> technicians.technician_id, optional"
        date opened_date "not null"
        date promised_date ">= opened_date"
        decimal labour_estimate ">=0"
        varchar job_status "OPEN/IN_PROGRESS/ON_HOLD/COMPLETED/DELIVERED"
        varchar completion_notes "tasks / notes"
    }
```

`||--o{` = one-to-many. `||-o|` = one-to-one (optional on the JOB_CARD side: a booking may exist without a job card yet; a job card's technician is optional).
All tables InnoDB, foreign keys enforced, business identifiers unique, mandatory columns NOT NULL.

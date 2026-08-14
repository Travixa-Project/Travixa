# Tour Management System

A comprehensive online platform for customers to search, browse, and book domestic & international travel packages. Built as a microservices architecture with Spring Boot 4, .NET 10, and React.

---

## Project Architecture

| Service | Technology | Port | Database |
|---------|-----------|------|----------|
| Authentication Service | Spring Boot 4.0.7 | 8081 | auth_db |
| User Service | Spring Boot 4.0.7 | 8082 | user_db |
| Package Service | Spring Boot 4.0.7 | 8083 | package_db |
| Booking Service | Spring Boot 4.0.7 | 8084 | booking_db |
| Payment Service | Spring Boot 4.0.7 | 8085 | payment_db |
| Enquiry Service | Spring Boot 4.0.7 | 8086 | enquiry_db |
| Review Service | .NET 10 Web API | 5000 | review_db |
| Frontend | React (Vite) | 5173 | — |

---

## Prerequisites

- Java 21 (JDK)
- Maven 3.9+
- .NET 10 SDK
- Node.js 18+
- MySQL 8.0

---

## Database Setup

Run the SQL scripts in `database/` folder to create all databases:

```bash
mysql -u root -p < database/auth_db.sql
mysql -u root -p < database/user_db.sql
mysql -u root -p < database/package_db.sql
mysql -u root -p < database/booking_db.sql
mysql -u root -p < database/payment_db.sql
mysql -u root -p < database/enquiry_db.sql
mysql -u root -p < database/review_db.sql
```

> **Note:** Spring Boot's `ddl-auto=update` will auto-create tables, so running the SQL scripts is optional. However, `review_db` must exist before starting the Review Service.

---

## Running the Backend Services

### Spring Boot Services (Java)

Start each service from its directory:

```bash
cd backend/authentication-service && mvn spring-boot:run
cd backend/user-service && mvn spring-boot:run
cd backend/package-service && mvn spring-boot:run
cd backend/booking-service && mvn spring-boot:run
cd backend/payment-service && mvn spring-boot:run
cd backend/enquiry-service && mvn spring-boot:run
```

### Review Service (.NET 10)

```bash
cd backend/review-service
dotnet restore
dotnet run
```

---

## Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Admin Credentials

The admin account is auto-created on first startup of the Authentication Service:

| Field | Value |
|-------|-------|
| Name | Vishvesh Patil |
| Email | pa***************@gmail.com |
| Phone | 7387****** |
| Password | V******** |

---

## Folder Structure

```
TourManagementSystem/
├── database/
│   ├── auth_db.sql
│   ├── user_db.sql
│   ├── package_db.sql
│   ├── booking_db.sql
│   ├── payment_db.sql
│   ├── enquiry_db.sql
│   └── review_db.sql
├── backend/
│   ├── authentication-service/   (Spring Boot 4.0.7, port 8081)
│   ├── user-service/             (Spring Boot 4.0.7, port 8082)
│   ├── package-service/          (Spring Boot 4.0.7, port 8083)
│   ├── booking-service/          (Spring Boot 4.0.7, port 8084)
│   ├── payment-service/          (Spring Boot 4.0.7, port 8085)
│   ├── enquiry-service/          (Spring Boot 4.0.7, port 8086)
│   └── review-service/           (.NET 10, port 5000)
└── frontend/                     (React + Vite, port 5173)
```

---

## Key Features

### Customer
- Register / Login
- Browse & search tour packages (by keyword, category, destination, price)
- View package details with ratings & reviews
- Book packages
- Make payments (simulated)
- Cancel bookings
- Submit & track enquiries
- Write, edit, delete reviews (only after confirmed booking)

### Admin
- Manage packages (CRUD, activate/deactivate, featured)
- Manage categories & destinations
- Confirm / cancel bookings
- View all payments
- Reply to & close enquiries
- View & delete inappropriate reviews

---

## Tech Stack

- **Backend:** Spring Boot 4.0.7 (Java 21), .NET 10 Web API
- **Frontend:** React 18, Vite 5, React Router 6, Axios
- **Database:** MySQL 8
- **Auth:** JWT (shared secret across all services)
- **Security:** BCrypt password hashing, Spring Security, JWT Bearer Auth

---

## Developed By

**Vaishnavi Shinde**
**Janhavi Patil**
**Vishvesh Patil**
**Shreyas Ghule**


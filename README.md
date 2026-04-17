# Airline Reservation System

Node.js + Express + MongoDB backend. Frontend with HTML/CSS/JS.

## Setup

1. Install dependencies (use CMD if PowerShell policy blocks):

   ```bash
   npm install
   ```

   If PowerShell blocks npm with execution policy, run:

   ```powershell
   Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

   Or from CMD:

   ```cmd
   cd C:\Users\HP\Desktop\airlines
   npm install
   ```

2. Ensure MongoDB is running locally (or set `MONGO_URL` environment variable):

   - Start MongoDB service:

     ```bash
     mongod --dbpath <your-db-path>
     ```

   - The app auto-creates database and sample data on first run.

   - If you have MongoDB Atlas, set environment variable:

     ```bash
     set MONGO_URL="mongodb+srv://<user>:<pass>@cluster0.mongodb.net/airline_reservation"
     ```

3. Start server:

   ```bash
   npm start
   ```

4. Open in browser:

   - `http://localhost:3000`

## Default accounts

- Admin: `admin@example.com` / `adminpass`
- User: `john@example.com` / `userpass`

Admin key in UI (for admin module): `supersecretadminkey`

## Features implemented

- User sign-up and login (bcrypt password hash).
- Flight search by source, destination, date.
- Flight details and booking with seat selection + simulated payment mode.
- View and cancel bookings.
- Admin: add flight, view all bookings, delete flight.

## Data Model (DBMS concepts)

- `users` (1) ➜ (many) `bookings`
- `flights` (1) ➜ (many) `bookings`
- Normalized tables, foreign key constraints, unique email, referential integrity.

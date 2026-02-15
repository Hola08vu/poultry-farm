# Project Implementation Plan: Poultry Operations Tracker

## 1. Project Overview
**Goal:** Build a mobile-first web application to track expenses, sales, and profits for a poultry farming operation.
**Architecture:** Single Page Application (SPA) using React talking directly to Supabase (BaaS).
**Core Philosophy:** "No backend server." Logic lives in the React frontend; data and security live in Supabase.

## 2. Tech Stack Requirements
* **Framework:** React (Vite setup)
* **Language:** JavaScript (ES6+) or TypeScript (preferred)
* **Styling:** Tailwind CSS (for rapid, mobile-responsive UI) + Lucide React (for icons)
* **Routing:** React Router DOM (v6)
* **State/Data:** `@supabase/supabase-js` for direct database interaction.
* **Charts (Optional):** Recharts (for simple visualization of profits).
* **Hosting:** Vercel/Netlify (Frontend) + Supabase (Backend).

## 3. Database Schema (Supabase)
*Provide the following SQL to set up the database. All tables must have Row Level Security (RLS) enabled so users can only see their own data.*

### Tables

1.  **`breeds`**
    * `id`: uuid (Primary Key, default: `gen_random_uuid()`)
    * `user_id`: uuid (References `auth.users`, not null)
    * `name`: text (e.g., "Rhode Island Red", "Broiler Batch 1")
    * `description`: text (Optional)
    * `created_at`: timestamptz (default: `now()`)

2.  **`expenses`**
    * `id`: uuid (Primary Key)
    * `user_id`: uuid (References `auth.users`)
    * `breed_id`: uuid (Foreign Key -> `breeds.id`, Nullable - some expenses might be general)
    * `category`: text (Enum/Check: 'feed', 'medicine', 'utilities', 'other')
    * `amount`: numeric (Not null)
    * `date`: date (default: `now()`)
    * `notes`: text
    * `created_at`: timestamptz

3.  **`sales`**
    * `id`: uuid (Primary Key)
    * `user_id`: uuid (References `auth.users`)
    * `breed_id`: uuid (Foreign Key -> `breeds.id`)
    * `weight_kg`: numeric (Weight in KG)
    * `price_per_kg`: numeric
    * `total_revenue`: numeric (Calculated: weight * price)
    * `date`: date
    * `notes`: text
    * `created_at`: timestamptz

### Security (RLS)
* Enable RLS on all three tables.
* Create Policy: "Users can only view/insert/update/delete their own data" (where `auth.uid() = user_id`).

## 4. Frontend Application Structure

### A. Global Setup
* Initialize Supabase client in `src/supabaseClient.js`.
* Use Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
* **Auth Wrapper:** Create an `AuthProvider` context to handle checking if a user is logged in. If not, redirect to a Login page.

### B. Pages & Features

#### 1. Dashboard (Home)
* **Summary Cards:**
    * Total Active Breeds.
    * Total Revenue (All time or Monthly).
    * Total Expenses (All time or Monthly).
    * **Net Profit** (Revenue - Expenses) - Highlight in Green/Red.
* **Recent Activity:** A small list showing the last 5 transactions (mixed sales and expenses).

#### 2. Breed Management (`/breeds`)
* **List View:** Cards showing breed names.
* **Add/Edit Modal:** Simple form to add a new breed name.

#### 3. Expense Tracker (`/expenses`)
* **Input Form:**
    * Select Breed (Dropdown from `breeds` table).
    * Category (Select: Feed, Meds, etc.).
    * Amount (Number input).
    * Date (Date picker).
* **History Table:** List of past expenses with filter by Category.

#### 4. Sales Tracker (`/sales`)
* **Input Form:**
    * Select Breed.
    * Weight (kg).
    * Price per kg.
    * *Auto-calculate*: Show the "Total Revenue" field as read-only (calculated dynamically as user types weight/price).
* **History Table:** List of sales showing Date, Breed, Weight, and Total Earned.

## 5. UI/UX Guidelines
* **Mobile First:** Buttons should be large enough for touch targets.
* **Navigation:** A fixed bottom navigation bar (like an app) for mobile: [Home] [Expenses] [Sales] [Breeds].
* **Feedback:** Show success toasts/alerts when data is saved.
* **Loading States:** Show a spinner while fetching data from Supabase.

## 6. Implementation Steps for Kimi/AI

**Step 1: Setup & Configuration**
* Generate the `npm create vite@latest` command.
* Install dependencies: `npm install @supabase/supabase-js react-router-dom lucide-react clsx tailwind-merge`.
* Setup Tailwind CSS.
* Create the Supabase client file.

**Step 2: Database Setup (SQL)**
* Provide the raw SQL to run in the Supabase SQL Editor to create tables and RLS policies.

**Step 3: Authentication (Basic)**
* Create a simple Login component (Email/Password).
* Create a Protected Route wrapper to lock the app behind login.

**Step 4: Core Components**
* Create the Layout (Navbar/Bottom Nav).
* Implement the Dashboard logic (fetching sums).

**Step 5: Feature Implementation**
* Implement Breeds (CRUD).
* Implement Expenses (Form + Insert logic).
* Implement Sales (Form + Auto-calc logic + Insert).

## 7. Next Actions
Please start by generating **Step 2 (Database SQL)** so I can set up my Supabase backend first. Then, guide me through **Step 1 (Project Setup)**.

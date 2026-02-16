# Project Implementation Plan: Poultry Batch Tracker (Meat & Layers)

## 1. Project Overview
**Goal:** Build a mobile-first web application to track poultry farming operations by **Batch** (Flock).
**Core Logic:**
* The farm runs multiple "Batches" (e.g., "Broiler Group A", "Layer Flock 2026").
* **Meat Batches:** Focus on feed expenses vs. meat sales (weight).
* **Layer Batches:** Focus on feed expenses vs. egg sales (daily) + eventual bird sales (culling).
* **profitability** is calculated *per batch*.
**Architecture:** React (Frontend) + Supabase (Database/Auth).

## 2. Database Schema (Supabase)
*Provide the following SQL to set up the database. All tables must have Row Level Security (RLS).*

### Tables

1.  **`batches`** (Replaces 'breeds')
    * `id`: uuid (Primary Key)
    * `user_id`: uuid (References `auth.users`)
    * `name`: text (e.g., "Spring Broilers 2024")
    * `type`: text (Enum: 'meat', 'layer')
    * `status`: text (Enum: 'active', 'completed') — *Used to archive old flocks.*
    * `start_date`: date
    * `initial_count`: integer (How many birds did we start with?)
    * `created_at`: timestamptz

2.  **`expenses`**
    * `id`: uuid (Primary Key)
    * `user_id`: uuid (References `auth.users`)
    * `batch_id`: uuid (Foreign Key -> `batches.id`)
    * `category`: text (Enum: 'feed', 'medicine', 'utilities', 'other')
    * `amount`: numeric
    * `date`: date
    * `notes`: text

3.  **`sales`**
    * `id`: uuid (Primary Key)
    * `user_id`: uuid (References `auth.users`)
    * `batch_id`: uuid (Foreign Key -> `batches.id`)
    * `type`: text (Enum: 'meat', 'eggs', 'manure') — *Crucial for Layers who sell both eggs and meat.*
    * `quantity_count`: integer (Number of birds sold OR Number of egg trays/pieces)
    * `weight_kg`: numeric (Nullable. Required if type='meat')
    * `price_per_unit`: numeric (Price per kg OR Price per egg/tray)
    * `total_revenue`: numeric (Calculated)
    * `date`: date

### Security (RLS)
* Enable RLS on all tables.
* Policy: `auth.uid() = user_id` for ALL operations (Select, Insert, Update, Delete).

## 3. Frontend Application Structure

### A. Dashboard (Home)
**Logic:** Fetch only `status = 'active'` batches.
* **Meat Section (Active Batches):**
    * Card: "Broiler Batch A" -> Show Total Spent vs. Total Sales.
* **Layer Section (Active Batches):**
    * Card: "Layer Flock 1" -> Show Total Spent vs. Egg Sales (This Month/All Time).
* **Quick Actions Floating Button (+):**
    * Options: "Log Eggs", "New Expense", "New Sale".

### B. Features & Pages

#### 1. Batch Management (`/batches`)
* **Create Batch Form:** Input Name, Type (Radio: Meat/Layer), Start Date, Initial Count.
* **Archive Batch:** A button to "Mark as Completed." This hides it from the dashboard but keeps it in reports.

#### 2. Sales Entry Logic (`/sales/new`)
* **Step 1:** Select Batch.
* **Step 2 (Conditional UI):**
    * *If Batch Type == 'Meat':* Show inputs for **Weight (kg)** and **Price per kg**.
    * *If Batch Type == 'Layer':* Ask "What are you selling?" (Radio: Eggs | Old Birds).
        * *If Eggs:* Show **Quantity (Trays/Pcs)** and **Price per Tray**.
        * *If Old Birds:* Show **Weight (kg)** and **Price per kg**.
* **Step 3:** Auto-calculate `Total Revenue` and Save.

#### 3. Expense Entry (`/expenses/new`)
* Simple form: Select Batch -> Category -> Amount -> Date.

#### 4. Reports (`/reports`)
* **Batch P&L:** A detailed view for a specific batch (Active or Completed).
    * *Formula:* `Total Revenue` (Eggs + Meat) - `Total Expenses` = `Net Profit`.
    * *Metric:* Cost of Production (Total Expense / Total Birds or Total Eggs).

## 4. Implementation Steps for Kimi/AI

**Step 1: Setup & Config**
* Initialize Vite (React) + Tailwind + Supabase Client.
* Install `lucide-react` for icons (Egg icon, Bird icon, Dollar icon).

**Step 2: Database Migration**
* **Critical:** Provide the SQL to drop old tables (if any) and create the new `batches`, `sales`, `expenses` tables with the updated schema (handling `type` enums correctly).

**Step 3: State Management**
* Create a React Context or Hook (`useBatches`) to fetch active batches globally, as they are needed for every dropdown menu.

**Step 4: The Forms (The Complex Part)**
* Build the **Sales Form** with the conditional logic (Meat vs. Layer switching). *This is the most important UI component.*

**Step 5: Dashboard & Calculation**
* Implement the `sum` logic to aggregate sales/expenses by `batch_id` to display the "Current Profit" on the dashboard cards.

## 5. Next Actions
Please start by generating **Step 2 (The Updated SQL Schema)** so I can reset my database to support Batches and Egg tracking.

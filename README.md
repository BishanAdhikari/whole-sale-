# R.B Adhikari Stores Application

This is a standalone, single-outlet SaaS application for **R.B Adhikari Stores**, completely isolated inside `SaaS_Project/stores/`.

---

## Running the Application

### 1. Backend Setup
1. Open a terminal and navigate to `stores/backend`.
2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Verify the database connection in `.env`:
   - Port: `8002`
   - Database name: `rb_adhikari_stores_db` (Already created)
5. Run the FastAPI server:
   ```bash
   uvicorn app.main:app --reload --port 8002
   ```
6. The interactive API documentation is available at `http://127.0.0.1:8002/docs`.
7. Seed the default admin user (to log in immediately):
   ```bash
   python3 seed_user.py
   ```
   *Default Admin Credentials:*
   - **Email:** `admin@rbadhikari.com`
   - **Password:** `admin123`

### 2. Frontend Setup
1. Open a terminal and navigate to `stores/frontend`.
2. Install Node modules:
   ```bash
   npm install
   ```
3. Run the Next.js development server:
   ```bash
   npm run dev
   ```
   *Note: Configured to run on port `3001` to prevent conflicts with the optical-store frontend on port `3000`.*
4. Open your browser and navigate to `http://localhost:3001`.

---

## Key Features
- **Custom Branding:** Branded as R.B Adhikari Stores with all optical-specific terms (frames, lenses) and branch roles removed.
- **Stock Decrementing Transactions:** Decrements stock on checkouts safely using database-level row-locking (`SELECT FOR UPDATE`) to prevent overselling race conditions.
- **POS / Checkout Workspace:** Build shopping carts, search barcodes/codes, apply discounts, link registered customers, and complete purchases.
- **Customer Purchase History Logs:** View a clean, chronological history of all invoices and items purchased by any specific customer.

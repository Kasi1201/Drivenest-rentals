# DriveNest – Simple Step-by-Step Test Guide

Follow these easy steps to test and demonstrate the complete **DriveNest** application.

---

## ⚡ STEP 1: Supabase Configuration & Database Execution

1. Open your **Supabase Dashboard** -> Go to **SQL Editor** -> Click **New Query**.
2. Copy all text from `sql/schema.sql` -> Paste into SQL Editor -> Click **Run**.
3. Copy all text from `sql/additional_fix.sql` -> Paste into SQL Editor -> Click **Run**.
4. Open `.env.local` in the project root folder and set your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

---

## 🚀 STEP 2: Start the Project

Open a terminal or command prompt inside the project folder:

```bash
cmd /c npm run dev
```

Open your web browser and navigate to: **`http://localhost:3000`**

---

## 🧪 STEP 3: Complete End-to-End Testing Workflow

### 1. Create a Vehicle Owner Account
1. Click **Owner Portal** in the top header.
2. Click **New user? Create a free account**.
3. Register with:
   - Full Name: `Rajesh Owner`
   - Phone: `9876543210`
   - UPI ID: `rajesh@upi`
   - Email: `owner@demo.com`
   - Password: `password123`
4. Click **Register as Vehicle Owner**.

### 2. List a Vehicle for Rent
1. On the Owner Dashboard, fill in the **Add Vehicle** form:
   - Category: `Car / MPV / SUV`
   - Brand: `Toyota`
   - Model: `Innova Crysta`
   - Seating: `7`
   - Registration No: `KA01AB1234`
   - Location: `Airport Road, Bangalore`
   - 12-Hour Price: `2500` | 24-Hour Price: `5000`
   - Upload any sample vehicle photo (or leave empty for default).
2. Click **List Vehicle for Rent**. The vehicle will appear under **MY FLEET**.

---

### 3. Create a Customer Account (In Incognito Window)
1. Open a new **Incognito / Private Window** in your browser.
2. Go to `http://localhost:3000`.
3. Click **Customer Login** -> Click **Create a free account**.
4. Register with:
   - Full Name: `Anand Renter`
   - Phone: `9123456789`
   - Email: `customer@demo.com`
   - Password: `password123`
5. Click **Register as Customer**.

---

### 4. Book the Vehicle & Upload ID Proof
1. On the Customer Dashboard, find the live **Toyota Innova Crysta** listing.
2. Click **Book Vehicle Now →**.
3. Select Start Date/Time, choose Rental Duration (e.g. `12 Hours`), enter Delivery Address.
4. Select ID Proof Type: `Driving Licence`.
5. Upload any demo sample image file as ID Proof.
6. Click **Continue to Direct UPI Payment →**.

---

### 5. Pay via UPI & Submit Payment Proof
1. On the Payment page, observe the total amount (₹2,500) and Owner UPI ID (`rajesh@upi`).
2. Enter a demo 12-digit UTR reference number: `428911234567`.
3. Upload any sample screenshot image as Payment Screenshot.
4. Click **Submit Payment Proof**.

---

### 6. Owner Payment Verification & Realtime Chat
1. Switch back to your main browser window (Vehicle Owner session).
2. Refresh or view the **RENTAL REQUESTS** section on the Owner Dashboard.
3. Click **📄 View ID Proof** (opens customer's private document via signed URL).
4. Click **💳 View Payment Screenshot** (opens customer's payment screenshot).
5. Click **✅ Confirm Payment**. The status updates to **Confirmed**.
6. Click **💬 Chat Customer** -> Send a realtime chat message: *"Vehicle is ready for delivery at 10 AM!"*
7. Switch to the Incognito window (Customer session) -> Observe the message received live without refreshing!
8. Reply from Customer: *"Awesome, see you then!"*

---

### 7. Delivery & Completion
1. In the Owner window, click **🚚 Mark Delivered**.
2. When the rental period finishes, click **🎉 Complete Rental**.
3. The booking is archived under completed rentals.

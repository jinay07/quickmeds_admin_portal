# QuickMeds Admin Portal

This is the centralized web-based Administration Portal for the **QuickMeds** ecosystem, built with **Next.js** and **Firebase**.

It provides complete control over:
- **Pharmacies**: Onboarding, approvals, and inventory monitoring.
- **Delivery Partners**: Verification, approval, and live tracking.
- **Customers**: Support tickets, order history, and profiles.
- **Orders & Prescriptions**: Order tracking, manual assignments, and prescription verification.
- **Emergency & Security**: Real-time SOS monitoring and immutable Audit Logs.

## Technology Stack
- **Frontend**: Next.js 14 (App Router), React, CSS Modules, Recharts
- **Icons**: Lucide React
- **Backend / Database**: Firebase Firestore
- **Authentication**: Firebase Auth

## Getting Started

First, install the dependencies:

```bash
cd frontend
npm install
# or
yarn install
```

Then, run the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Configuration
Ensure your Firebase configuration is correctly set up in `frontend/src/lib/firebase.ts`. The portal relies on Firestore collections such as `orders`, `pharmacies`, `deliveryPartners`, `customers`, and `auditLogs`.

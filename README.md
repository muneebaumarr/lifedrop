# LifeDrop

**Every drop carries hope.**

[Open the live demo](https://lifedrop-tau.vercel.app/)

LifeDrop is a community blood donation coordination platform. Requesters can post a hospital's blood needs in one place, and willing donors can find open requests, volunteer, and follow their status. Supabase Realtime keeps both sides up to date as requests and responses change.

LifeDrop helps people coordinate. Hospitals determine donor eligibility, confirm compatibility, and manage blood collection. A volunteer response records an offer to help. Demo requests should use fictional details and omit patient names, diagnoses, and medical records.

## Try the live demo

Use two independent browser sessions, such as a regular window and a private window. The landing page offers **Continue as Requester** and **Continue as Donor**. Each creates a Supabase guest session that survives a page reload. Use the same browser session to return to a guest account.

1. As the requester, create an **urgent A+ request for two units in Peshawar**. Use a fictional hospital name and mark the description as a demo.
2. As the donor, open **Blood requests**. Find the request by hospital, city, urgency, or blood group, then select **I can help**.
3. As the requester, open the incoming volunteer response. Choose **Mark fulfilled** when the demonstration is complete.
4. As the donor, check **My responses** for the fulfilled status. The closed request leaves the active board and remains in the relevant history.

Donors can also withdraw an offer, and requesters can cancel requests they no longer need.

## How it works

| Layer | Role in LifeDrop |
| --- | --- |
| React, TypeScript, and Vite | Run the frontend, including the landing page, dashboards, request board, forms, and profile settings. |
| React Router, Tailwind CSS, and Lucide | Provide role-based navigation and a responsive interface. |
| Supabase Auth | Creates isolated guest sessions. A database trigger creates the profile at signup, and the app reads the stored role before opening a dashboard. |
| Supabase PostgreSQL | Stores `profiles`, `blood_requests`, and `donor_responses`. Constraints enforce valid values and a single response per donor and request. |
| Supabase Realtime | Refreshes request and volunteer data on database changes. A private closure event refreshes the board when a closed request falls outside a viewer's read policy. |
| Vercel | Hosts the frontend. The route rewrite in [vercel.json](vercel.json) supports direct visits to dashboard and request URLs. |

### Data access and privacy

- Row Level Security restricts profile reads and edits to the signed-in owner. Only requesters can create or close their own requests, and only donors can manage their own responses.
- Signed-in users can browse open requests. Closed requests remain available to their requester and donors with related response history.
- Requesters can see a volunteer's contact information through an access-checked database function only when the donor has explicitly opted in and their response remains active. Profiles are excluded from Realtime.
- The database prevents duplicate responses and rejects new or reactivated offers on fulfilled or cancelled requests. Filters help donors discover requests. The hospital confirms eligibility and compatibility.

## Run locally

Use Node.js 22.12 or newer. The commands below use PowerShell on Windows.

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` for your Supabase project, then open [http://localhost:5173](http://localhost:5173). Use the publishable key in the frontend and keep `.env.local`, secret keys, and service-role keys out of Git.

For a fresh Supabase project, apply the [initial migration](supabase/migrations/20261210050000_lifedrop.sql) and enable anonymous sign-ins. The migration creates the schema, RLS policies, profile trigger, and Realtime publication entries. Set the same two frontend variables in Vercel when deploying your own instance.

To run the fictional browser-only demo without a Supabase project:

```powershell
npm.cmd run dev -- --mode local-demo
```

The app labels this mode on screen. It stores data in the current browser and does not synchronize with other browsers or Supabase.

```powershell
npm.cmd run typecheck
npm.cmd run build
```

## Credits

Built for Supabase Builder Day in Peshawar. The landing photograph is illustrative. [Manuel Camacho-Navarro on Pexels](https://www.pexels.com/photo/blood-donation-drive-in-piura-peru-37191923/)

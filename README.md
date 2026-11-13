# TARS Web

Premium Next.js interface for the Traffic Administration and Regulation System.

## Local setup

```bash
npm install
copy .env.example .env.local
npm run dev
```

Start the API service on port 4000 before signing in. The app includes a public entry page, separate staff and owner sign-in journeys, responsive role-aware portals, loading states and API error feedback.

## Available portals

- System administrator: `/admin`
- Area manager: `/manager`
- Police officer: `/officer`
- Vehicle owner: `/owner/vehicles`

Demo account details are maintained in the API README. Vehicle owners verify using only their registered mobile number and driving licence number. Run `npm run typecheck` or `npm run build` before delivery.

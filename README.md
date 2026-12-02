# FitLife AI

FitLife AI is a responsive fitness and wellness demo built with React, TypeScript, and Vite. It brings workout planning, nutrition logging, activity tracking, sleep and wellness, progress reporting, and a sample fitness assistant into one app.

## Run locally

```sh
npm install
npm run dev
```

The production build is created with:

```sh
npm run build
npm run preview
```

## Included in this demo

- React Router navigation across dashboard, profile, workout, nutrition, activity, wellness, progress, assistant, and settings views.
- A public landing page at `/welcome`, sign-in and registration demonstration, and a profile onboarding flow.
- Local browser persistence for profile details, workouts, meals, water intake, and daily steps.
- Recharts activity and progress visualizations, plus Lucide icons.
- Tailwind CSS v4 configured through the Vite plugin; the current screen styling also includes app-specific CSS.

Authentication and AI responses are frontend demonstrations. Firebase and OpenAI are not connected, and no API keys are stored in the client.

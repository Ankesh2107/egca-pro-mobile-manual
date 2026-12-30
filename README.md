# EGCA Pro mobile

Pilots in India log every flight by hand on eGCA, the aviation regulator's website. This app fills in the entries for them, on Android and iOS.

It opens the real portal inside the app and types into its form. There is no official API to call.

## How it works

1. **Get the flights.** The app reads them from the airline's crew roster page, or the pilot types them in.
2. **Sign in.** The pilot enters their own password, the captcha and the one-time code.
3. **Reach the form.** The app clicks through the portal's menus to the logbook page.
4. **Fill one flight.** It enters the date, times, airports, aircraft and crew.
5. **Check it.** The app reads the values back from the portal and shows them.
6. **Submit or save as a draft.** The pilot presses the button. The app doesn't do it alone.

```mermaid
flowchart LR
    R[Crew roster page] -->|flights| A[React Native app]
    P[Pilot] -->|checks and submits| A
    A -->|runs a script| W[eGCA portal in a WebView]
    W -->|messages: form ready, values, errors| A
```

## Problems worth reading about

- **Two languages, one screen.** The app and the portal page can't call each other. `LogicEngine.js` is sent into the page and answers with messages such as `OTP_DETECTED` or `LOGBOOK_FORM_ENTERED`. Those messages move the app to the next step.
- **The form appears late.** The portal loads parts of the page after a click, so the script watches for the form instead of waiting a fixed time.
- **Airport codes differ.** Rosters use three letters (DEL) and the portal uses four (VIDP). The app carries a table of 296 airports.
- **Flights that cross midnight.** An arrival earlier than the departure counts as the next day.

## Your data

The password is stored in the phone's secure storage (`expo-secure-store`) only if the pilot saves it, and logging out deletes it. The app has no server of its own.

## Run it

```bash
npm install
npx expo start      # open it on a phone or emulator
npm test
```

To build an Android APK: `npx eas build --platform android --profile preview`.

The tests cover flight times, input formatting, the airport table and that the injected scripts are valid. They don't sign in to the portal.

## Files

| File | What it does |
|---|---|
| `App.js` | Screens, steps and messages from the portal page |
| `LogicEngine.js` | The script that runs inside the portal page |
| `flightTime.js` | Flight time, time and date formatting |

## Limits

- It depends on the portal's page layout. If the portal changes, the script needs an update.
- The operator is set by `FTO_CODE` in `LogicEngine.js`. Another airline needs its own code and roster reader.
- It isn't connected to or endorsed by the regulator or any airline.

Copyright Ankesh Rai. All rights reserved.

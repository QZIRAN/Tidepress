# Tidepress

A single-switch coastal print studio. Pick a sky, shore, visitor and tide to compose one of 81 prints. All of the illustration is drawn in code. A visitor who finds pointing difficult can let the choices cycle and use one switch mapped to Space. Each selection has a spoken label through an ARIA live region. Pause cycling to browse without a deadline.

**Development build.** Manual controls and synthetic SDK packets have been tested. Camera capture, signal reliability, screen reader behavior and usability with participants are unverified.

## Try it

Open index.html directly for manual mode with no installation. Press Space to lock each layer. Use arrows to browse, Undo to revise, or click a choice. Save PNG exports just the artwork. New print clears the composition.

For the desktop build use Node 24 and npm on Windows x64. Review the [SDK terms](https://physiology.presagetech.com/tos) before use. Install with npm ci, run npm test and launch with npm start. Electron downloads its runtime on first launch. No key is required for manual mode or tests.

## Optional camera switch

Only proceed on your own device with free credits confirmed in the [developer portal](https://physiology.presagetech.com/). Supply your own PRESAGE_API_KEY through the environment before starting Electron. Never commit or share it. Ensure nobody else is in view. Choose Set up live control and explicitly consent in the native dialog. The OS may also request permission. Relax, then hold a smile to lock the current choice. Release before selecting again. Try a six or ten second cycle if timing feels tight. Escape, Stop camera, window blur, completion or a two-minute limit ends capture. Close the app if the device indicator stays on.

The main process requests only MetricType.EXPRESSIONS from SmartSpectra 3.5.0. signal.cjs reads face.expression from decoded metrics. Stable HAPPY confidence below 35 arms the switch. At least 70 for 400 ms triggers it once. Gaps over 650 ms disarm it. These are provisional interaction thresholds. Expression scores can vary by lighting, pose and person. This tool makes no claim about mood or health.

## Consent and Data Handling

The app requests the default camera only after consent. No microphone, preview, recording, analytics or AI insights. Frames are processed locally by the SDK. The main process passes a transient confidence value and switch event to the UI. No biometric history is written by the app. Closing clears the in-memory session. Delete saved prints like ordinary files. The exported PNG contains no camera image or scores.

SDK telemetry and accumulated output are disabled. Online authentication and usage accounting still apply. Requests can be linked to an account. Presage documents no automatic expiry for readiness reports and associated access logs. Tidepress does not request readiness reports. Presage controls provider records and their retention and deletion. Consult [SDK privacy documentation](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy) and contact Presage for account deletion requests. Network behavior has not been independently audited.

## Credits and scope

Created for the December 2026 DEV Presage challenge with substantial OpenAI Codex assistance in design, implementation, tests and documentation. Original application code is MIT licensed. [SmartSpectra](https://presagetech.com/docs/smartspectra-sdk/nodejs/metrics) is a separate proprietary dependency. Electron and transitive dependencies retain their respective licenses. The lifecycle tests simulate consent, camera events and failures with a fake device in a Node VM. They cannot establish hardware behavior. Signal tests encode synthetic protobufs using the official package and exercise its decoder without initializing a camera session.

# Tidepress

A single-switch coastal print studio. Pick a sky, shore, visitor and tide to compose one of 81 prints. All of the illustration is drawn in code. A visitor who finds pointing difficult can let the choices cycle and use one switch mapped to Space. An ARIA live region exposes the current layer and choice to assistive technology. The preview image has a four-sentence description of the scene that changes with your choices. Pause cycling to browse without a deadline.

**Development build.** Manual controls and synthetic SDK packets have been tested. Camera capture, signal reliability, screen reader behavior and usability with participants are unverified.

## Try it

Open index.html directly for manual mode with no installation. Press Space to lock each layer. Use arrows to browse, Undo to revise, or click a choice. Choose Pause cycle or Resume cycle. P also works while the Lock button has focus. When the system prefers reduced motion, cycling starts paused. After the fourth choice, focus moves to Save PNG. Press Space again to export just the artwork. New print clears the composition.

For the desktop build use Node 24 and npm on Windows x64. Review the [SDK terms](https://physiology.presagetech.com/tos) before use. Install with npm ci, run npm test and launch with npm start. Electron downloads its runtime on first launch. No key is required for manual mode or tests.

### Reproduce the synthetic tests

- Run `npm test` to check the decoder, gesture timing, consent and shutdown logic with synthetic data and a fake capture device.
- Run `npm run test:studio` to exercise the actual Electron renderer and preload in a hidden window. The test sends synthetic protobuf data through the SDK decoder and switch logic. It crosses a cycle boundary, combines a manual press with a smile, checks automatic stop requests, tests six window widths and compares all 81 PNG outputs. No device is opened. The test bypasses the production camera process.
- Run `npm run test:a11y` to check manual, synthetic, finished and narrow-window states with [axe-core](https://github.com/dequelabs/axe-core). This also verifies keyboard focus, Space activation and repeat suppression. Automated checks cannot establish screen reader usability or full accessibility conformance.
- For a manual cross-check, open index.html with reduced motion enabled. Verify that the preview stays on Apricot sun. Press Right then Space. Moonrise should stay in the caption while the shore picker opens. Undo should return to Moonrise with the lock button focused.

## Optional camera switch

Only proceed on your own device with free credits confirmed in the [developer portal](https://physiology.presagetech.com/). First install and launch once without a key so Electron can finish downloading. Close it. After confirming your trial balance, supply your own PRESAGE_API_KEY through a private, process-scoped environment when launching the installed Electron binary with the project directory as its argument. On Windows the executable is `node_modules/electron/dist/electron.exe`. Avoid placing the secret in command history, shell profiles, or files in the repository. The app starts in manual mode and holds the key in process memory during the session. Never commit or share it. Ensure nobody else is in view. Choose Set up live control and explicitly consent in the native dialog. The OS may also request permission. Relax, then hold a smile to lock the current choice. The first qualifying smile sample pauses cycling so a hold can cross a cycle boundary. Release before selecting again. Selecting, browsing, pausing, changing speed or undoing during a hold cancels that gesture to prevent a double selection. Try a six or ten second cycle if timing feels tight. Escape, Stop camera, window blur, completion or a two-minute limit ends capture. Close the app if the device indicator stays on.

The main process requests only MetricType.EXPRESSIONS from SmartSpectra 3.5.0. signal.cjs reads face.expression from decoded metrics. Stable HAPPY confidence below 35 arms the switch. At least 70 for 400 ms triggers it once. Sample gaps over 650 ms disarm it. After 1.5 seconds without a fresh packet, the preview resumes cycling if enabled and the next gesture needs a new release. After 20 seconds without a stable sample the app requests camera shutdown. Switching to Space remains available. These are provisional interaction thresholds. Expression scores can vary by lighting, pose and person. This tool makes no claim about mood or health.

## Consent and Data Handling

The app requests the default camera only after consent. No microphone, preview, recording, analytics or AI insights. Frames are processed locally by the SDK. The main process reads the numeric confidence locally. Only switch phase and selection events reach the UI from the expression decoder. These states still reveal when someone interacts, so ask before recording or sharing them. No biometric history is written by the app. Closing clears the in-memory session. Delete saved prints like ordinary files. The exported PNG contains no camera image or scores.

SDK telemetry and accumulated output are disabled. Online authentication and usage accounting still apply. Requests can be linked to an account. Presage documents no automatic expiry for readiness reports and associated access logs. Tidepress does not request readiness reports. Presage controls provider records and their retention and deletion. Consult [SDK privacy documentation](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy) and contact Presage for account deletion requests. Network behavior has not been independently audited.

## Credits and scope

Created for the December 2026 DEV Presage challenge with substantial OpenAI Codex assistance in design, implementation, tests and documentation. Original application code is MIT licensed. [SmartSpectra](https://presagetech.com/docs/smartspectra-sdk/nodejs/metrics) is a separate proprietary dependency. Electron and transitive dependencies retain their respective licenses. The lifecycle tests simulate consent, camera events and failures with a fake device in a Node VM. They cannot establish hardware behavior. Signal tests encode synthetic protobufs using the official package and exercise its decoder without initializing a camera session.

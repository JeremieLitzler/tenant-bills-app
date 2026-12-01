# Troubleshooting

Problems met while using the app, in the first person, each with what was observed and what to do.

## In Free Adblocker Browser, the sync status stays green offline and the period list stays on "Chargement des périodes…"

On my phone, with no Wi-Fi, no mobile data and no airplane mode, the period list showed only "Chargement des périodes…" instead of the saved list, and the sync status at the top stayed green. Opening a period and coming back showed "Chargement des périodes…" again. Issues #206 and #207 were opened and closed for it.

What I found: the app does not know it is offline. The status is green when the browser says it is online (`navigator.onLine`, `src/composables/useOnline.ts`), and the list waits on its network request, shows the saved list only once that request fails, and asks again each time the list page opens. On a network link that carries no internet, a browser can keep saying it is online.

The probable cause is the browser, not the app: Free Adblocker Browser did not really install the app (no icon appeared on the home screen), and with Google Chrome the problem did not appear. This is a likely cause, not a proven one; I did not repeat the test on a clean install.

What to do: use Google Chrome, install the app from its "Installer" toast or its menu, and check that the app's icon is on the home screen before testing offline.

## On my iPhone, the app never offers to install itself

On an iPhone, the "Installer" toast does not appear, even when signed in.

What I found: Safari on iOS never fires the `beforeinstallprompt` event that the toast relies on (`src/components/layout/InstallPrompt.vue`). Issue #204 left iOS out of the first version because I cannot test a manual-steps toast there (`docs/grillings/2026-12-01-install-app-toast/GRILLING-SUMMARY.md`, Q2, and `docs/architecture.md`).

What to do: install by hand from Safari, with the Share button and then "Sur l'écran d'accueil". I have not tested this on the app, and I have not tested how the app behaves offline on an iPhone either.

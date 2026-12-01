# Troubleshooting

Problems met while using the app, in the first person, each with what was observed and what to do.

## In Free Adblocker Browser, the sync status stays green offline and the period list stays on "Chargement des périodes…"

### Symptom

On my phone, with no Wi-Fi, no mobile data and no airplane mode, the period list showed only "Chargement des périodes…" instead of the locally saved list. Also and the sync status at the top stayed green. Opening a period and coming back showed "Chargement des périodes…" again.

**Why**:

- The app does not know it is offline. The status is green when the browser says it is online (`navigator.onLine`, `src/composables/useOnline.ts`), and the list waits on its network request, shows the saved list only once that request fails, and asks again each time the list page opens. On a network link that carries no internet, a browser can keep saying it is online.
- The probable cause is the browser, not the app: Free Adblocker Browser did not really install the app (no icon appeared on the home screen). With Google Chrome, the problem did not appear on both Chrome and Free Adblocker Browser.

**What to do**: use Google Chrome, install the app from the "Installer" toast or the "Add to homescreen" menu, and check that the app's icon is on the home screen before testing offline.

## On Firefox, the install toast doesn't show

**Why**: Firefox never fires the `beforeinstallprompt` event that the toast relies on.

**What to do**: use Google Chrome, or install from the Firefox "Add to homescreen" menu. I have not tested the Firefox menu on the app.

## On Firefox, the "Add to homescreen" menu doesn't effectively add the app on homescreen

On my phone, I chose "Add to home screen" in the Firefox menu and nothing was added to the home screen.

**Why**: some Android phones block shortcuts from other apps by default, especially Xiaomi (MIUI, HyperOS), Huawei, Oppo, Vivo and Realme. Firefox then has no permission to put the shortcut on the home screen. This comes from the phone, not from the app. The advice comes from a Claude.ai answer, and it worked for me.

**What to do**:

1. Open Settings, then Apps, then Firefox, then Permissions (or "Other permissions").
2. Turn on "Home screen shortcuts" (it may be named "Create shortcuts" or "Add shortcuts to home screen").
3. Back in Firefox, choose Menu, then "Add to home screen" again. If a confirmation appears, tap Add, or drag the icon onto the screen yourself.
4. With a third-party launcher such as Nova, check that it allows pinned shortcuts, or try the phone's stock launcher.

## On Firefox, the app icon and name are not displayed

On my phone, the shortcut that Firefox added shows an Android-like default icon and the long name, not the app's icon and short name. Installed from Chrome, the app shows the short name and the correct icon.

**Why**: the app provides both, and the served manifest is correct: `name` "Factures Locataire Simplifiées", `short_name` "FLS App", and icons of 192, 512 and maskable 512 pixels. The two browsers do not install the same way:

- Chrome on Android installs the app as a WebAPK built from the manifest, so it uses `short_name` and the manifest icons.
- Firefox on Android does not install the app. [MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) says Firefox, Edge, Opera and other browsers "instead add a browser-badged home-screen shortcut that opens the site in the browser". That shortcut builds its own label and icon, which is why the long name and a generic icon appear.
- I did not find a document that says which name or icon Firefox takes for its shortcut, so how exactly Firefox picks them is not proven. Another project saw the same generated-letter icon in Firefox Android, caused there by the manifest URL resolving to the wrong path ([hermes-webui#2226](https://github.com/nesquena/hermes-webui/issues/2226)). Our manifest loads at the site root, so I do not think this is my case.

**What to do**: use Google Chrome and check the name and icon of the home screen shortcut.

## On my iPhone, the app never offers to install itself

On an iPhone, the "Installer" toast does not appear, even when signed in.

**Why**: Safari on iOS never fires the `beforeinstallprompt` event that the toast relies on (`src/components/layout/InstallPrompt.vue`). Issue #204 left iOS out of the first version because I cannot test a manual-steps toast there (`docs/grillings/2026-12-01-install-app-toast/GRILLING-SUMMARY.md`, Q2, and `docs/architecture.md`).

**What to do**: install by hand from Safari, with the Share button and then "Sur l'écran d'accueil". I have not tested this on the app, and I have not tested how the app behaves offline on an iPhone either.

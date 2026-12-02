# Manual test: dark mode follows the system setting (#228)

1. Set the OS to dark. Open the app and reload. The page never flashes light before it paints.
2. With the app open, switch the OS to light, then back to dark. The theme changes each time without a reload.
3. In dark, walk each page: sign-in, home (period list), new period, the period page (header, settings, the period table including an estimated badge and the sync badge dots), the closing checklist, the settlement, a closed period (read-only notice), a "not found" page. Text, icons, banners and buttons are readable; the default, outline and warning buttons keep their text legible.
4. Trigger each toast level (info: the "Recharger" prompt or the "Installer" offer; success: after installing; warning; error: for example the 409 test of `issue-52-two-devices-conflict.md`). Each is readable.
5. Scrollbars and native inputs are dark in dark mode.
6. Set the OS back to light and repeat steps 3 and 4 quickly: teal-800 buttons with white text, 800-shade status colours, muted text still readable.
7. Install the app: the icon and the browser bar colour are teal-800 `#115E59`.

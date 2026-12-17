# Landlord to Tenant Utility Bills Sharing Management

- Sonarqube: [![Quality gate status](https://sonarcloud.io/api/project_badges/measure?project=JeremieLitzler_tenant-bills-app&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=JeremieLitzler_tenant-bills-app)
- Deploy staging: [![Netlify Status (production)](https://api.netlify.com/api/v1/badges/3dd93245-864b-4747-ae9c-e4d20cf9f13c/deploy-status)](https://app.netlify.com/projects/tenant-bills-app/deploys)
- Deploy production: [![Netlify Status (staging)](https://api.netlify.com/api/v1/badges/bad1278a-f987-44d7-ac83-c12a027478c3/deploy-status)](https://app.netlify.com/projects/tenant-bills-app-staging/deploys)

## Goal

When you share your utility consumptions (water consumption, water treatment, electricity, internet, expenses for a water softener and the maintenance of the heat pump), the app brings an easy way to manage your share with your tenant.

The app is in french.

## Features

The journeys behind each feature are in [`docs/scenarios.md`](docs/scenarios.md). The glossary of the terms used here is [`GLOSSARY.md`](GLOSSARY.md).

- **Sign in with GitHub**: only the allowed GitHub accounts can use the app. See [`docs/environment-variables.md`](docs/environment-variables.md) (Sign-in details) and scenario "Case 1".
- **Rental periods**: a period covers twelve months of shared utility bills. You create the first period, then the next one when the current one ends. See [`docs/scenarios.md`](docs/scenarios.md) (Cases 4 and 5), [`docs/period-file.md`](docs/period-file.md) and ADR [0002](docs/adr/0002-twelve-month-periods.md).
- **Monthly entry**: each month holds the meter readings and the bills for water, water treatment, electricity, internet, the water softener and the heat pump maintenance. The app computes every total for you. See [`docs/period-file.md`](docs/period-file.md), [`docs/reference/sheet-formulas.md`](docs/reference/sheet-formulas.md) and ADR [0001](docs/adr/0001-store-inputs-compute-everything-else.md).
- **Next month in one click**: the app prefills the next month from the previous one. See [`docs/scenarios.md`](docs/scenarios.md) (Cases 3 and 6) and ADR [0007](docs/adr/0007-months-copied-forward-and-added-one-at-a-time.md).
- **Estimated last month**: the twelfth month can be filled with estimates until the real water bills arrive. See [`docs/period-file.md`](docs/period-file.md) (The estimated twelfth month), ADR [0006](docs/adr/0006-explicit-close-after-water-bills-and-estimated-last-month.md) and specs [#264](https://github.com/JeremieLitzler/tenant-bills-app/issues/264) and [#265](https://github.com/JeremieLitzler/tenant-bills-app/issues/265).
- **Settlement statement**: the balance between what the tenant paid in advance and their share, with a provisional warning while a month is incomplete, printable as a letter with the Print feature ("Imprimer"). See specs [#235](https://github.com/JeremieLitzler/tenant-bills-app/issues/235), [#244](https://github.com/JeremieLitzler/tenant-bills-app/issues/244), [#245](https://github.com/JeremieLitzler/tenant-bills-app/issues/245), [#246](https://github.com/JeremieLitzler/tenant-bills-app/issues/246) and [#247](https://github.com/JeremieLitzler/tenant-bills-app/issues/247).
- **Meter photos**: attach a picture of each of the three meters (electricity, softened water, non-softened water) to a period's settlement statement, printed on its second page. See ADR [0014](docs/adr/0014-meter-pictures-are-jpeg-files-in-the-data-repository.md) and spec [#247](https://github.com/JeremieLitzler/tenant-bills-app/issues/247).
- **Closing a period**: once the water bills are in, you close the period. A value edited afterwards is flagged. See [`docs/scenarios.md`](docs/scenarios.md) (Cases 7 and 8), [`docs/period-file.md`](docs/period-file.md) (Closing a period) and ADR [0006](docs/adr/0006-explicit-close-after-water-bills-and-estimated-last-month.md).
- **Works offline**: edits are saved on your device, then sent to GitHub when the connection returns. A status at the top shows what is pending. See ADR [0004](docs/adr/0004-per-cell-patch-queue-with-automatic-rebase.md), [`docs/architecture.md`](docs/architecture.md) (Save queue and local copies) and [`docs/manual-tests/issue-52-two-devices-conflict.md`](docs/manual-tests/issue-52-two-devices-conflict.md).
- **Installable app**: add it to your phone's home screen. See [`docs/architecture.md`](docs/architecture.md) (PWA), [`docs/troubleshooting.md`](docs/troubleshooting.md) and spec [#204](https://github.com/JeremieLitzler/tenant-bills-app/issues/204).
- **Light and dark theme**: follows your device setting. See [`docs/design-system.md`](docs/design-system.md), [`docs/accessibility.md`](docs/accessibility.md) and spec [#228](https://github.com/JeremieLitzler/tenant-bills-app/issues/228).
- **Period file upgrades**: an open period on an older file format is upgraded when you click, never silently. See ADR [0013](docs/adr/0013-period-files-upgraded-on-user-click-open-periods-only.md) and specs [#266](https://github.com/JeremieLitzler/tenant-bills-app/issues/266) and [#267](https://github.com/JeremieLitzler/tenant-bills-app/issues/267).

## How to use it

The app stores its data as JSON files in a private GitHub repository, read and written through Netlify functions. The structure is described in [`docs/architecture.md`](docs/architecture.md) and the file format in [`docs/period-file.md`](docs/period-file.md).

### Setup

1. Install Node.js and the pnpm version pinned in `package.json` (`packageManager`).
2. Install the dependencies: `pnpm install`.
3. Create a GitHub OAuth app and a data repository, then set the five environment variables per environment. See [`docs/environment-variables.md`](docs/environment-variables.md) (The variables, Environments).
4. For local development, create `.env.proton-pass` with `create-env-proton-pass.sh` (see [`docs/environment-variables.md`](docs/environment-variables.md), Local development).

### Run

- `pnpm run dev:netlify`: the app with the Netlify functions, needed to sign in. It needs `pass-cli` and the `.env.proton-pass` file from Setup step 4, and runs on Windows only as written (`netlify.cmd`).
- `pnpm run dev`: the front end only.
- `pnpm run build` and `pnpm run preview`: the production build.

### Check

- `pnpm run type-check`, `pnpm run lint`, `pnpm test`. What is tested and how: [`docs/architecture-tests.md`](docs/architecture-tests.md).

### Deploy

- Production and staging are two Netlify sites on two branches of the data repository. The staging deploy runs on each pull request. See [`docs/environment-variables.md`](docs/environment-variables.md) (Environments, How the staging deploy is wired).

### When something breaks

See [`docs/troubleshooting.md`](docs/troubleshooting.md).

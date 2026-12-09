# Grilling round v02 — Estimated month sections (#197)

## Settled in v01

- Q1: the heat pump `billedAmount` also counts as an estimated value, because on month 12 the landlord knows the real bill. Which months exactly is asked again in Q1b.
- Q2: the estimated state of each value goes in the period file, provided the shape stays simple. Q7 asks the shape and keeps the device-local option open.
- Q3: a section holding an estimated value shows a distinct icon instead of the check, `lsicon:sand-glass-outline`. Q3b asks about the icon set.
- Q4: an estimated value is marked in the month-form input only; the period table keeps its "Estimé" column badge.
- Q5: retyping the estimate does nothing; a confirm button next to the input unmarks the value.
- Q6: the "Confirmer le relevé réel" button and dialog go away; a reworded one-line notice stays on the estimated month.

## Q1b - Which heat pump amounts are estimated values

Your Q1 reason ("on month 12 the landlord knows the real bill") leaves two readings:

- a. Only the twelfth month's heat pump `billedAmount` is an estimated value. It holds the remainder of the annual amount, so the landlord corrects it there with the real bill. The first eleven amounts stay plain values.
- b. All twelve heat pump amounts are estimated values, each with its marker and confirm button, and each heat pump section shows the estimated icon until confirmed.

➡️ Recommendation: a. Every estimated value then appears at one moment, when the twelfth month is initialized, together with the estimated indexes. b keeps an estimated icon on eleven months for most of the year, while the real bill can only be known in month 12.

### Answer to Q1b

a. Twelfth month only.

## Q3b - The icon set for the estimated icon

ADR 0012 says icons are local components generated from the Iconify **Lucide** set. `lsicon:sand-glass-outline` is from the lsicon set.

- a. Use the Lucide `hourglass` icon, which shows the same idea, and keep ADR 0012 as is.
- b. Use `lsicon:sand-glass-outline` and amend ADR 0012 to allow any Iconify set, the generation steps staying the same.

➡️ Recommendation: a. It keeps one visual style across icons. b costs one ADR edit and buys the exact drawing you named.

### Answer to Q3b

a. Lucide `hourglass`.

## Q3c - Warning and estimated value in the same section

Today a warning icon replaces the check. A section can hold both a warning and an estimated value.

```
▾ Électricité  ⚠   <- option a: warning wins
▾ Électricité  ⌛  <- option b: estimated wins
```

- a. The warning icon wins.
- b. The estimated icon wins.

➡️ Recommendation: a. A warning points at a value that is likely wrong, which matters more than a value not yet confirmed; the input still shows its own estimated marker.

### Answer to Q3c

a. Warning wins.

## Q7 - The shape of the estimated state in the period file

Today `common.estimated` is `true` on the estimated twelfth month.

- a. `common.estimated` becomes the list of the line ids still estimated, for example `["waterConsumption.mainMeter", "heatPumpMaintenance.billedAmount"]`. Confirming or typing a different value removes the id; the key is removed with the last id. The month is estimated while the key exists.
- b. Keep `common.estimated: true` and add a second key holding the list.
- c. Step back to Q2 b: keep the list in IndexedDB as today, and only change the icons and buttons.

➡️ Recommendation: a. One key, one source of truth, and every reader of `common.estimated` (closing, settlement state, period table badge) keeps working on "key present". b means two keys that can disagree. c is the smallest change but keeps the #197 bug on any device other than the one that initialized the month.

### Answer to Q7

a. `common.estimated` becomes the list of still-estimated line ids.

## Q9 - What the estimated state changes besides the form icon

Closing a period already has two separate checks: "Chaque mois est complet" and "Aucun mois n'est estimé".

- a. Only the form icon: `monthCompleteness` stays as is, so the estimated month still counts as complete and closing reports it once, under "Aucun mois n'est estimé".
- b. `monthCompleteness` also counts an estimated value as missing, so closing reports the twelfth month under both checks.

➡️ Recommendation: a. The bug of #197 is what the form shows; b reports the same cause twice in the close dialog.

### Answer to Q9

a. Form icon only. Note: "Don't we have an issue that ask for a more" (answered as Q10 in v03).

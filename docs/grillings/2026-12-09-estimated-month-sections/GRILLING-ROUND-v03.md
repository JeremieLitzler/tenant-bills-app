# Grilling round v03 — Estimated month sections (#197)

## Settled in v02

- Q1b: only the twelfth month's heat pump `billedAmount` is an estimated value, marked when the twelfth month is initialized, with the estimated indexes. The first eleven amounts stay plain values.
- Q3b: the estimated section icon is Lucide `hourglass`; ADR 0012 stays as is.
- Q3c: when a section holds both a warning and an estimated value, the warning icon wins.
- Q7: `common.estimated` becomes the list of the line ids still estimated; confirming or typing a different value removes an id, and the key goes with the last id. The month is estimated while the key exists.
- Q9: only the month-form section icon changes; `monthCompleteness` stays as is, so closing reports the estimated month once, under "Aucun mois n'est estimé". Your note on Q9 is answered in Q10.

## Q10 - The issue your Q9 note points at

Your note: "Don't we have an issue that ask for a more". The closest open issue is **#20 "Grill estimating the readings of any month"**: today only the twelfth month is estimated; #20 grills estimating any month, for example after a missed reading.

The Q7 shape (a list in the month's `common.estimated`) works for any month, so #197 does not block #20, and #20 needs nothing from #197 beyond it.

- a. #20 is the one; keep it a separate issue, untouched by #197.
- b. #20 is the one; fold it into #197.
- c. You meant another issue (say which).

➡️ Recommendation: a. #20 is a separate grilling ("from which deltas", "which months"); folding it in would grow #197 well past its bug.

### Answer to Q10

It is #20; discard my question (#20 stays a separate issue).

## Q8 - Period files that still hold `estimated: true`

A file written before this change may hold `common.estimated: true` on its twelfth month.

- a. `true` reads as "every value the twelfth-month initialization estimates is still estimated": the indexes of the month's tariff mode and the heat pump amount. The landlord confirms or retypes each.
- b. `true` reads as the list from this device's IndexedDB copy when it has one, else as a.
- c. `true` reads as an empty list: the month is no longer estimated.

➡️ Recommendation: a. It never shows a value as confirmed when it was not, and needs no IndexedDB. b keeps the device-local code alive for a one-time case. c silently lifts the close block.

### Answer to Q8

a. All still estimated.

## Q8b - `schemaVersion` for the new shape of `common.estimated`

`docs/period-file.md` says adding an optional property is not a breaking change. Here the type of a key changes from `true` to a list. An app built before this change still reads a non-empty list as "estimated", since it only tests whether the value is set.

- a. `schemaVersion` stays `2`.
- b. `schemaVersion` becomes `3`, and older apps refuse the new files.

➡️ Recommendation: a. Older builds keep working on the file, and every device runs the latest build anyway.

### Answer to Q8b

With #197, it becomes 3. Now the real question is: how does the schema upgrade happen? On the production data branch, we're at month 3, so there is no estimated month. Still, the schema version needs an upgrade, and it should happen from the UI when the app detects that the latest schema version is greater than the non-closed periods'. That mechanism is a nice thing to have so we can train ourselves to think "if many users were to use the app, what's the upgrade strategy that the users can opt in whenever they decide?". Basically, a new route is needed to patch the `schemaVersion` on a click. The page loads a new component `UpgradePeriodFileFromV2ToV3` that does the simple "patch" update.

## Q11 - Switching the tariff mode on the estimated month

Today, switching `tariffMode` on the estimated month clears the estimated indexes of the tariff no longer read and shows a toast.

- a. Same as today, and their ids leave the list too. The registers of the new tariff mode are empty values, not estimates.
- b. Re-estimate the registers of the new tariff mode (Base total, or 30 % HC / 70 % HP) and add them to the list.

➡️ Recommendation: a. It keeps today's behaviour; b adds an estimate path for a rare switch.

### Answer to Q11

Let's do a in v1 and plan b as a v2 enhancement.

## Q12 - The IndexedDB estimate copy

With the list in the file, `src/sync/estimateCopies.ts` and the `estimates` store have no reader.

- a. Delete `estimateCopies.ts` and its calls. Devices keep their old, unused `estimates` store.
- b. Same as a, and also delete the store with an IndexedDB version 5 upgrade.

➡️ Recommendation: a. The leftover store holds a few numbers per device and harms nothing; b adds an upgrade step for no user-visible gain.

### Answer to Q12

b. Also drop the store.

## Q13 - Glossary terms

Proposed `GLOSSARY.md` changes:

- New, **Estimated value** (_Valeur estimée_): a value of the twelfth month that the app wrote from an estimate when it initialized the month (a current index, or the heat pump amount), until the landlord types a different value or confirms it.
- Rewritten, **Estimated month** (_Mois estimé_): the twelfth month of a period while it holds at least one estimated value.

- a. Yes, as written.
- b. Change the wording (say how).

➡️ Recommendation: a.

### Answer to Q13

a. Yes, as written (applied to `GLOSSARY.md`).

## Q14 - How an estimated input looks in the month form

```
Index actuel compteur général   ⌛ [ 1234.5 ]  [Confirmer]   <- option a
Index actuel compteur général      [ 1234.5 ]  [Confirmer]   <- option b (input in warning color)
                                   Estimé
```

- a. The `hourglass` icon before the input, with an "Estimé" label for screen readers.
- b. The input in the warning color with an "Estimé" text under it.

➡️ Recommendation: a. It reuses the section icon, so one sign means "estimated" everywhere in the form.

### Answer to Q14

a. Hourglass before the input.

## Q14b - The confirm button next to an estimated input

- a. A text button "Confirmer", with the accessible name "Confirmer l'estimation de <line label>".
- b. An icon-only check button, with the same accessible name.

➡️ Recommendation: a. Visible text needs no tooltip and reads the same for everyone; there are at most eight such buttons on one month.

### Answer to Q14b

~~b. Icon-only check.~~ Changed to a: text "Confirmer".

## Q6b - The reworded notice on the estimated month

Today: "Ce mois contient des index estimés, pas des relevés. Saisissez les index réels puis confirmez le relevé."

- a. "Ce mois contient des valeurs estimées. Saisissez la valeur réelle ou confirmez l'estimation de chacune."
- b. Your own wording.

➡️ Recommendation: a.

### Answer to Q6b

Add a call-to-action wording to invite to scroll down (wording asked as Q6c in v04).

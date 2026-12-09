# Grilling round v01 — Estimated month sections (#197)

## Starting point

From issue #197:

- An estimated value must clearly show as such.
- A confirm button on the input confirms that the estimate is the real value. A typed value different from the estimate clears the estimated state of the input.
- "Confirmer le relevé réel" seems obsolete with the above.

What the code does today:

- When the twelfth month is initialized, the app writes an estimated current index per meter and sets the month-level flag `common.estimated` in the period file.
- Which indexes are still estimated is known only from a copy kept in IndexedDB on the device that initialized the month (`src/sync/estimateCopies.ts`). Another device cannot tell.
- `monthCompleteness` counts an estimated index as present, so the water consumption and electricity sections show the green check while they hold only estimates.
- "Confirmer le relevé réel" opens a dialog listing the indexes still equal to their estimate, then removes `common.estimated` and the local copy.

```mermaid
flowchart LR
    I[Twelfth month initialized] --> E[Indexes written as estimates + common.estimated]
    E --> C{Section complete?}
    C -- today: yes, check shown --> X[Looks done while only estimates]
    E --> B[Confirmer le relevé réel] --> R[Flag removed]
```

## Q1 - Which values count as an estimated value

Two kinds of values are filled from an estimate today:

- a. Only the twelfth month's estimated current indexes: the three water meters, and the electricity registers of the month's tariff mode (Base, or HC and HP) of both meters.
- b. Also every month's heat pump `billedAmount`, filled from the annual `heatPumpInvoiceEstimate`.

➡️ Recommendation: a. The heat pump amount is a planned split of a known annual figure, not an estimate of a reading; marking it would put an estimated marker on all twelve months and keep every heat pump section incomplete until the real invoice arrives.

### Answer to Q1

b, because on month 12 the landlord will be aware of the real bill.

## Q2 - Where the estimated state of each index lives

- a. In the period file, so every device shows which indexes are still estimated.
- b. In IndexedDB on the device that initialized the month, as today.

➡️ Recommendation: a. With b, a second device (or the same one after clearing its storage) shows no estimated marker and counts the section complete: the very bug of #197. The file shape comes in a later round.

### Answer to Q2

Let's try the road to a, but keep it simple. The issue doesn't ask to persist, and today we have a working solution even if it doesn't persist on all devices.

## Q3 - Section icon while the section holds an estimated index

```
▾ Consommation d'eau  ✓        <- today
▾ Consommation d'eau  [Estimé] <- option a
▾ Consommation d'eau           <- option b
```

- a. A distinct "estimated" icon or badge replaces the check.
- b. No icon: the section is simply not complete.

➡️ Recommendation: a. Sections are collapsible, so a collapsed section hides its estimated inputs; b would show the same blank as a section with a missing value, without saying why.

### Answer to Q3

a, with the icon `lsicon:sand-glass-outline`.

## Q4 - Where an estimated index is marked as such

- a. In the month form input only. The period table keeps its "Estimé" column badge.
- b. In the month form input and in the period table cell.

➡️ Recommendation: a. The confirm button lives on the form input anyway, and the table's column badge already warns that the month holds estimates. b buys a per-cell view in the table, useful only if you read the twelfth month there rather than in the form.

### Answer to Q4

a. Month-form input only.

## Q5 - Retyping the same value as the estimate

Today, leaving an input whose text did not change saves nothing.

- a. The index stays estimated; only the confirm button confirms it.
- b. Retyping the same value counts as a confirmation.

➡️ Recommendation: a. The form cannot tell a retyped identical value from an untouched one, so b needs extra input tracking for no real gain: the confirm button is one click.

### Answer to Q5

Show a confirm button alongside the input to unmark the value as estimated.

## Q6 - The "Confirmer le relevé réel" notice, button and dialog

- a. Remove the button and the dialog; keep a notice on the estimated month, reworded to "type the real index or confirm each estimate".
- b. Remove the notice, the button and the dialog.
- c. Keep the button as a "confirm every remaining estimate" shortcut.

➡️ Recommendation: a. The notice tells why sections are not complete in one line; the per-input buttons replace the dialog's list.

### Answer to Q6

a. Keep a reworded notice only.

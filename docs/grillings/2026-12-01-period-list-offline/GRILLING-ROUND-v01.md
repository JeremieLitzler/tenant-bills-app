# Grilling round v01 - period list available offline (issue 155)

Context: issue #155 "Grill the period list available offline" asks for a local copy of the period list, deferred out of #49. The questions below were asked in chat while implementing it on the branch of #90 (PR 203); the answers are the user's.

## Q1 - How is the period list kept for offline?

a. Cache the list of period identifiers in its own IndexedDB store (a schema version bump from 3 to 4), written on each successful list load.
b. Derive the list from the existing period copies, with no new store. A period never opened has no copy, so it would be missing offline.
c. Both: cache the list, and also merge in the identifiers of the copies.

➡️ Recommendation: a. It shows every period the list ever saw, and the cost is one small store. Option b would show a silently incomplete list.

### Answer to Q1

a

## Q2 - When is the cached list refreshed?

a. Every successful list load overwrites it, and a successful period creation adds its identifier.
b. Same as a, but a successful load never removes identifiers the cache already has.

➡️ Recommendation: a. The remote list is the truth, and there is no delete-period feature that could make the two disagree.

### Answer to Q2

a

## Q3 - What does the list show offline?

a. The cached list plus the existing info toast "Copie locale affichée.".
b. The cached list plus a new toast, for example "Liste locale affichée.".
c. The cached list with no message.

➡️ Recommendation: b. "Copie locale affichée." names a period copy, while this is the list. Option c hides that the data may be stale.

### Answer to Q3

b

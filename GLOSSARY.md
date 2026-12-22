# Tenant bills

Tracking of the shared charges between the landlord and the tenant of the studio, month by month, and the yearly settlement of who owes what to whom.

## Parties

**Landlord** (_Bailleur_):
The owner who lives in the main dwelling, pays the utility bills and re-invoices the tenant's share.
_Avoid_: Owner, propriétaire

**Tenant** (_Locataire_):
The occupant of the studio who pays a monthly tenant bill advance and their share of the charges.
_Avoid_: Renter

**Occupant count** (_Nb d'occupants_):
The number of people counted for the landlord or the tenant in a month, used to split the fixed parts of the bills.
_Avoid_: Units, parts

## Time

**Period** (_Période_):
Up to twelve consecutive months, starting in the month the tenant entered the studio (any month, not always September), over which charges are tracked and then settled.
_Avoid_: Year, exercice

**Closed period** (_Période clôturée_):
A period whose settlement the landlord has declared final, once every reading and every bill of the period is in. Until it is closed, a period is open and its settlement is provisional. Nothing in a closed period changes.
_Avoid_: Finished, archived, complete period

**Draft period** (_Période brouillon_):
An open period that has only its first month, whatever the state of the previous period (none, still open or closed). It becomes ongoing as soon as its second month exists. Status `draft`, computed, never stored.

**Ongoing period** (status `ongoing`, not the Running period):
An open period with two to eleven months. Computed, never stored.

**Ending period** (_Période finissante_):
An open period whose twelfth month is initialized, whether or not the next period is created. Status `ending`, computed, never stored.

**Running period** (_Période en cours_):
The open period containing today.
_Avoid_: Current year

**Previous period** (_Période précédente_):
The period just before another one in the studio's chain, whoever the tenant was. The first period has none.

**Month** (_Mois_):
One column of a period, holding the readings and prices for that month. A month is named after the calendar month in which its consumption window starts: the "September" month runs from its mid-September start date to its mid-October end date.

**Start date** (_Date "Du"_):
The day a month's consumption window opens: the previous month's end date.

**End date** (_Date "Au"_):
The day the meters are read for a month; it closes the month's consumption window for every section.
_Avoid_: Reading date, index date

**Complete month** (_Mois complet_):
A month in which every input it requires is present.

**Estimated value** (_Valeur estimée_):
A value of the twelfth month that the app wrote from an estimate when it initialized the month (a current index, or the heat pump amount), until the landlord types a different value or confirms it.

**Estimated month** (_Mois estimé_):
The twelfth month of a period while it holds at least one estimated value.

## Money

**Tenant bill advance** (_Avance sur charges_):
The amount the tenant actually transferred in a month ahead of the settlement. The amount expected each month is set once per period.
_Avoid_: Charge advance, provision, deposit

**Balance** (_Avance sur charges - Consommations_):
The tenant bill advances received so far minus the tenant shares owed so far, followed during the period and final at the settlement.

**Collection subscription** (_Abonnement collecte_):
The fixed monthly part of the water treatment bill for wastewater collection, in two components: the distributor's (`monthlySubscriptionDistributor`) and the community's (`monthlySubscriptionCommunity`). Unlike the consumption part, it does not depend on the deltas: it is split between landlord and tenant by the occupant ratio.

**Bill** (_Facture_):
A section's utility bill for a month: the landlord share plus the tenant share.

**Tenant share** (_Part Locataire_):
The part of a section's monthly bill the tenant owes.

**Landlord share** (_Part Bailleur_):
The part of a section's monthly bill the landlord keeps.

**Settlement** (_Régularisation_):
The comparison, at the end of a period, of the tenant bill advances received with the tenant shares owed, giving the final balance and the next period's monthly tenant bill advance. The app does not record the payment of the settlement, in one go or in instalments (#19).
_Avoid_: Reconciliation, regularization

**Provisional settlement** (_Régularisation provisoire_):
The settlement of an open period, computed from the months entered so far; it can still change.

**Estimated settlement** (_Régularisation estimée_):
The provisional settlement while the last month of the period is estimated; it gives the next period's monthly tenant bill advance before the last reading is taken.

**Settlement statement** (_Bilan de consommation et charges_):
The printed letter the landlord hands the tenant, built from the settlement of a period: the amounts, who owes whom and how it is paid, the landlord's signature and the meter reading pictures.

## Sections

**Section**:
One kind of charge tracked in the table: water consumption, water treatment, electricity, water softener, internet, heat pump maintenance.

**Complete section** (_Section complète_):
A section of one month in which every input it requires is present.

**Delta**:
The difference between a month's current and previous indexes of a meter, in the unit of its section (cubic metres for water, kWh for electricity).

**Index** (_Index compteur_):
The cumulative value displayed by a meter at an end date.
_Avoid_: Counter value

**Previous index** (_Index précédent_):
The index of a meter at the previous month's end date.

**Current index** (_Index actuel_):
The index of a meter at this month's end date.

**Main meter** (_Compteur Général_):
The water meter measuring the whole house, landlord and tenant together.

**Meter picture** (_Photo de compteur_):
A photo of the electricity, softened water or non-softened water meter, uploaded on the print route and printed on page 2 of the Settlement statement. Not a meter: see Main meter and Studio meter.

**Studio meter** (_Compteur Studio_):
A meter measuring the tenant's consumption only; water has one for softened and one for unsoftened water.

**Tariff mode**:
How electricity is priced for a month: a single Base rate, or off-peak (HC) and peak (HP) rates.

# Grilling summary — Print the settlement to PDF (issue 192)

## Shared understanding

The landlord hands the tenant a PDF of the settlement. The app does not generate the PDF: it produces an HTML page with a print style and the user saves it as PDF through the browser's print dialog (`CTRL+P`, `window.print()`). The limits to write down: paper size, margins and the browser's header and footer belong to the user's print dialog.

The printed document is not the on-screen 12-month grid, which does not fit a portrait A4 page. It is a **Settlement statement** (_Bilan de consommation et charges_), modelled on the letter the landlord already hands over: period, advances received, one line per section with the tenant share, total, balance and its direction in words, next monthly advance, then a signature block, then the meter reading pictures. Monthly detail stays "available on request", as in the example.

The letter lives on its own route, `/periods/<id>/print`. The settlement page keeps its grid and gets one "Print to PDF" button that navigates to that route; it needs no print style. The route shows the inputs at the top (payment method, landlord signature upload, three picture uploads) and the letter under them, on screen. A "Print" button on the route calls `window.print()`; when printing, the inputs, the button, the back link, the navigation, the read-only notice and the twelfth-month banner are hidden, so only the letter is printed. The route has the same loader, not-found and retry states as the settlement page. Its document title is `Bilan de consommation et charges - <period>`, so the saved PDF has the right name.

Your example needs data the period file does not hold, so the real feature adds:

- a `landlordName` property (copied to the next period, like the other common inputs);
- a payment method (free text, one line)
- and the landlord's signature image, both asked on every generation and never persisted;
- three meter pictures (electricity, softened water, non-softened water) stored in the data repository as `period-attachments/<period>/<meter>.jpg`. A new upload replaces the file of the same meter, and the file name is the only link to the meter. Pictures are resized in the browser before upload (longest side 1600 px, JPEG 0.8), the original is not kept. Upload needs a connection, printing works offline with the pictures already uploaded, and pictures can be uploaded to a closed period.

"Provisoire" stays visible on paper: the title carries the state ("provisoire" or "Régularisation estimée"), and a printed sentence under the balance replaces the warning icon when a figure is understated, reusing the `provisionalWarning` text. A semi-transparent red watermark (added after v03, when you re-read the summary) reinforces it: red text at 40 % opacity, rotated about -30 degrees, centred and large, drawn over the content, on every printed page (the pictures page included), and also shown on screen so the preview matches the paper. It reads "PROVISOIRE" for a provisional settlement and "ESTIMÉ" for an estimated one, and never appears on a closed period. The title and the sentence stay: the watermark warns at a glance, the title names the state, the sentence explains an understated figure. It is text, not a background image, because text prints without the browser's "Background graphics" option; the prototype is where you judge the 40 %.

Layout: the letter on page 1 with the signature block at its bottom ("Le bailleur : <landlordName>" with the uploaded signature, "Le locataire : <tenantName>" with space to sign by hand, blank "Le ..., à ..." line for date and place). The pictures go on page 2 (forced page break), each with its label, and there is no page 2 when no picture was uploaded.

The prototype for this issue is one static `prototypes/settlement-print/index.html` (no Vue), using your example's meter images instead of a real upload. Because of your note on Q15 ("I'll need the prototype of the print route to make sure we're on the same page"), it must show the route as designed: the inputs on top, the letter under them, and the print preview with the inputs hidden. Q15's answer is recorded as A, to be confirmed against that prototype.

## Decision index

- Q1, v01: native print only (`window.print()`), no PDF library.
- Q2, v01: a dedicated letter layout instead of the 12-month grid; reopened and refined by Q15.
- Q3, v01: answered with new data needs (landlord name, payment method, signature, pictures); split into Q7 to Q14.
- Q4, v01: state in the title plus a printed sentence under the balance when a figure is understated; reopened by the watermark (Q21 to Q25).
- Q5, v01: single static `prototypes/settlement-print/index.html`, example meter images instead of a real upload.
- Q6, v01: hide the landlord-facing elements when printing; now applies to the print route (see Q15 and Q20).
- Q7, v02: `landlordName` in the period file, copied to the next period.
- Q8, v02: the payment method is never persisted, asked at each generation.
- Q9, v02: the payment method is free text, one line.
- Q10, v02: separate route `/periods/<id>/print`, inputs at the top and hidden when printing.
- Q11, v02: three pictures per period at `period-attachments/<period>/<meter>.jpg`, replaced on re-upload.
- Q12, v02: resize in the browser before upload (1600 px, JPEG 0.8).
- Q13, v02: picture upload needs a connection; printing works offline.
- Q14, v02: pictures can be uploaded to a closed period.
- Q15, v03: the settlement page only links to the print route; the route shows inputs then the letter; printing hides everything but the letter. To be confirmed against the prototype.
- Q16, v03: title "Bilan de consommation et charges <period>"; glossary term **Settlement statement** added.
- Q17, v03: the print route sets the document title to `Bilan de consommation et charges - <period>`.
- Q18, v03: pictures on page 2 with a forced page break, labelled; no page 2 without pictures.
- Q19, v03: signature block with the uploaded landlord signature, blank tenant space, blank date and place line.
- Q20, v03: same loader, not-found and retry states as the settlement page; read-only notice and twelfth-month banner on screen only.
- Q21, v04: watermark whenever the period is not closed: "PROVISOIRE" for a provisional settlement, "ESTIMÉ" for an estimated one, nothing when closed.
- Q22, v04: the watermark, the title state and the sentence under the balance all stay.
- Q23, v04: red text (`rgb(220 38 38)`) at 40 % opacity, about -30 degrees, centred, uppercase, large, drawn over the content, not clickable.
- Q24, v04: the watermark prints on every page, the pictures page included.
- Q25, v04: the watermark also shows on screen, so the preview matches the paper.

## Rejected alternatives

- Q1: app-generated PDF file. Not asked for; your comment accepts the browser's `CTRL+P`.
- Q2: printing the on-screen grid (landscape) or both the letter and the grid. The letter already hands over totals and says details are available on request.
- Q4: title only. The sentence keeps the meaning of the icon. (The watermark option lost in v01 and was brought back in v04.)
- Q5: a Vue page in the real app or a Vite prototype. The question is about print CSS, not state.
- Q7: retyping the landlord name each period, or never persisting it. It is stable across periods.
- Q8: persisting the payment method, in the period file or as an exception to read-only. Not chosen; the cost is that a reprint asks again.
- Q9: a fixed list of payment methods. You chose free text.
- Q10: a dialog before printing, or inputs on the settlement page. You chose a dedicated route.
- Q11: a dated history of uploads, or free pictures with captions. Replacement keeps the repository small.
- Q12: uploading the original photo, or rejecting large files.
- Q13: queuing pictures offline. The offline queue only knows JSON patches.
- Q14: blocking uploads on a closed period. The readings often arrive with the final bills.
- Q15: a print style on the settlement page too. A second print layout nobody asked for.
- Q17: leaving the default tab title.
- Q18: pictures small on page 1, or without a forced page break.
- Q19: an automatic date, or a place input.
- Q21: watermark for a provisional settlement only, or "PROVISOIRE" on an estimated one too. The paper should say what the title says.
- Q22: dropping the sentence under the balance, or keeping the watermark alone. They carry different information.
- Q23: a horizontal watermark, or one drawn behind the content.
- Q24: the watermark on page 1 only.
- Q25: print only. The on-screen letter would look final while the paper does not.

## Decided without being grilled

- The tenant signs by hand, in a blank space (not discussed).
  - Correct
- The "Différentiel" line, "arrondi à l'euro inférieur" rounding of the amount due and the "Payé" wording of your example are not in the letter; only what the app computes is. Whether the amount due is rounded down like in your example is open.
  - OK
- The period file schema version: adding `landlordName` may need a version bump and a read-compatibility rule. Left to the implementation ticket.
  - The updates aren't significant to block the UI. The upgrade should happen tranparently.
- Committing binary pictures to the data repository (commit message, API call) reuses the data commit conventions; not checked here.
  - Correct
- An ADR for storing binary attachments in the data repository (hard to reverse, surprising, a real trade-off against not persisting) is a candidate; I have not written it.
  - Approved
- The prototype and the write-up, which are the deliverables of issue 192, are still to produce.
  - Correct

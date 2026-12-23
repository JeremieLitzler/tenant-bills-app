# Meter pictures are resized JPEG files in the data repository

The three meter pictures of the Settlement statement (#247) are binary files committed to the data repository `JeremieLitzler/tenant-bills-data`, next to the period files.

- Path: `period-attachments/<period>/<meter>.jpg`, with `<period>` the period id, `2026-09-14_2027-09-12` (`2026-2027` before schema v4, ADR 0015), and `<meter>` one of `electricity`, `softened-water`, `non-softened-water`. The file name is the only link between a picture and its meter: the period file gets no new property.
- The browser resizes the photo before the upload (longest side 1600 px, JPEG quality 0.8, never enlarged). The original is not kept.
- One upload for a meter replaces the file (one commit, `data(<period>): <meter> meter picture`).
- The data proxy allows this second folder with the same strictness as `periods/`: a period id as the folder name (`YYYY-MM-DD_YYYY-MM-DD`, or the old `YYYY-YYYY`), the three meter names, a `.jpg` extension, content that starts with the JPEG signature (`FF D8 FF`, else 415) and at most 2 MB decoded (else 413). A read of a picture returns binary content.
- The pictures are written to the data repository at once, so uploading needs a connection. Each picture read from the repository is copied into IndexedDB (`meter-photos`, database version 5), so the letter still prints the pictures already uploaded offline.
- A closed period accepts picture uploads: they never touch the period file, which stays read-only.

## Considered options

- **Keep the pictures in IndexedDB only**: rejected, a lost device would lose them and a second device would not see them.
- **Base64 in the period file**: rejected, it would bloat every patch, rebase and period read.
- **A property in the period file naming each picture**: rejected, the file name already carries the link.
- **Another storage (object store, release assets)**: rejected for a second secret, a second proxy and a second place to back up.

## Consequences

- Git never forgets a file: a picture replaced or deleted stays in the repository history, and the repository only grows. At about 0.5 MB a picture, three pictures a year stay far under any GitHub limit, but the resize and the 2 MB cap are what keep it so. Removing a picture for good means rewriting the history of the data repository.
- Only the schema v3 to v4 upgrade deletes a picture: it moves each one to the period's new folder, copying before deleting (ADR 0013). Otherwise a replacement is the only change.

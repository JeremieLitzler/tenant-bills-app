# Sonar exceptions

Rules that are a no-issue in this repo. Do not change code to satisfy them: a human marks each issue as "Accept" (won't fix) on SonarQube Cloud.

## S6819: prefer a tag over an ARIA role

`Web:S6819` asks to replace `role="status"` with `<output>`. It does not apply: keep `role="status"`.

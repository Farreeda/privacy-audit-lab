# Data-flow audit workpad

## Scope
- Branch:
- Baseline commit:
- Policy version:
- Synthetic dataset only:

## Field trace (complete from observed code and evidence)

| Field | Origin | Consumer / destination | Purpose / necessity | Keep / transform / drop | Evidence (file and line) |
|---|---|---|---|---|---|
| email | | | | | |
| name | | | | | |
| phone | | | | | |
| IP | | | | | |
| demo token | | | | | |
| user ID | | | | | |
| booking ID | | | | | |
| amount | | | | | |
| category | | | | | |
| timestamp | | | | | |

## Fraud exception
What breaks if the identifier is simply removed?
Which identifier is available in both guest and web channels?
Compare options using test evidence, not just theory.

| Option | Matching behavior | Exposure / reversibility | Implementation & key lifecycle | Decision |
|---|---|---|---|---|
| Drop | | | | |
| Truncate or unkeyed digest | | | | |
| Purpose-specific keyed digest or token | | | | |

## Remediation evidence
| Policy ID | Before evidence | Changed code | After evidence | Result |
|---|---|---|---|---|
| LOG-01 | | | | |
| ANA-01 | | | | |
| FRD-01 | | | | |
| FRD-02 | | | | |
| RET-01 | | | | |

## Epilogue
What changed? What did the tests prove? What wasn't tested? Which legacy data
was corrected? What residual actions remain, with owner and next step?

# Lender Matching Engine — Complete Specification, Rules & Test Cases

> **Scope note:** This document describes the **exact current implementation** in the Loan Desk codebase (`src/lib/lender-matching.ts`, `src/lib/loan-math.ts`, and `src/components/screens/LenderMatchingScreen.tsx`). No code or functionality has been changed.

---

## 1. Source Files & Entry Points

| Layer | File | Responsibility |
| --- | --- | --- |
| Matching engine | `src/lib/lender-matching.ts` | Policy resolution (`resolveEffectivePolicy`), lender evaluation (`evaluateLenders`), formatting helpers |
| Financial math | `src/lib/loan-math.ts` | `calculateEMI`, `calculateEligibility`, `parseAmountInput`, `formatINR`, `exportToCSV` |
| UI screen | `src/components/screens/LenderMatchingScreen.tsx` | Customer input form, matching results table, CSV export, `Log file` handoff, Lender comparison table |
| Types | `src/types/loandesk.ts` | `Lender`, `ProductPolicyOverride`, `PropertyLtvOverride`, `MatchCandidateProfile`, `LenderMatchResult` |

---

## 2. Customer Inputs & How Each One Enters the Engine

When the user clicks **Find matching lenders**, `LenderMatchingScreen` builds a `MatchCandidateProfile` object and passes it to `evaluateLenders(profile, lenders)`.

| UI Field | Internal Field | Default When Blank | Used in `evaluateLenders`? |
| --- | --- | --- | --- |
| Loan product | `loanType` | `"Personal Loan"` | **Yes** — product check + product policy override lookup |
| Customer profile | `employmentType` | `"Salaried"` | **Yes** — borrower profile eligibility check (with legacy alias mapping) |
| Loan required (₹) | `requestedAmount` | `0` | **Yes** — ticket min/max checks, LTV check, shortfall check, `proposedEmi` target |
| Tenure (months) | `tenureYears` (`tenureMonths / 12`) | `0` | **Yes** — min/max tenure check + EMI/eligibility calculation |
| Monthly income (₹) | `monthlyIncome` | `0` | **Yes** — min income check, FOIR capacity, projected FOIR, shortfall check |
| Existing EMIs / mo (₹) | `existingEmi` | `0` | **Yes** — subtracted from max allowed EMI, added into projected FOIR |
| CIBIL score | `cibilScore` | `0` | **Yes** — compared to lender `minCibil` |
| City | `city` | `""` | **Yes** — substring match against `coverageAreas` |
| State | `stateName` | `""` | **Yes** — substring match against `coverageAreas` |
| Properties offered as security | `properties[]` (`{ type, value }`) | `[{ type: "Residential", value: 0 }]` | **Yes** — property-wise LTV calculation |
| Total property value (derived) | `propertyValue` | `0` | **Fallback only** (used if `properties` has no entry with `value > 0`) |
| Vintage (months) | `vintageMonths` | **Hardcoded `0` in UI** | Engine supports it, **but UI always sends `0`**, so it never triggers |
| **Documents the customer has** (`CUSTOMER_DOCS`, 13 checkboxes) | `checkedDocs` (UI state only) | `[]` | **No — NOT passed to `evaluateLenders`.** Has zero effect on status, score, eligible amount, remarks, or CSV export |

### Active Lender Pre-filter

Before evaluating any rules:

```ts
lenders.filter((l) => l.active)
```

Paused / inactive lenders (`active === false`) are completely skipped and never appear in the **Matching result** table.

---

## 3. Priority of Product-Wise & Property-Wise Criteria (`resolveEffectivePolicy`)

Every lender has a base (default) policy and optional nested overrides:

- **Base lender policy:** `lender.minRate`, `lender.maxRate`, `lender.minFoir`, `lender.maxFoir`, `lender.minLtv`, `lender.maxLtv`
- **Product-wise override:** `lender.productPolicies[loanType]` (contains `minRate`, `maxRate`, `minLtv`, `maxLtv`, `minFoir`, `maxFoir`, and optional nested `propertyLtvs`)
- **Lender-level property override:** `lender.propertyLtvs[propertyType]` (`minLtv`, `maxLtv`)
- **Product + Property override:** `lender.productPolicies[loanType].propertyLtvs[propertyType]` (`minLtv`, `maxLtv`)

### Resolution Priority Table

| Parameter | Priority Order (highest → lowest) | Override Rule |
| --- | --- | --- |
| **ROI (`minRate`)** | 1. `productPolicies[loanType].minRate`<br>2. `lender.minRate` | Field-by-field: override wins **only if `> 0`**. |
| **ROI (`maxRate`)** | 1. `productPolicies[loanType].maxRate`<br>2. `lender.maxRate` | Field-by-field: override wins **only if `> 0`**. |
| **FOIR (`minFoir`)** | 1. `productPolicies[loanType].minFoir`<br>2. `lender.minFoir` | Field-by-field: override wins **only if `> 0`**. |
| **FOIR (`maxFoir`)** | 1. `productPolicies[loanType].maxFoir`<br>2. `lender.maxFoir` | Field-by-field: override wins **only if `> 0`**. |
| **LTV (`minLtv`, `maxLtv`)** | 1. `productPolicies[loanType].propertyLtvs[propertyType]`<br>2. `lender.propertyLtvs[propertyType]`<br>3. `productPolicies[loanType]`<br>4. `lender.minLtv` / `lender.maxLtv` | **Pair override**: if `minLtv > 0 \|\| maxLtv > 0`, **both** `minLtv` and `maxLtv` are replaced by that tier's pair. |

### Which `propertyType` Is Used?

1. **For displayed `ltvRange` (the LTV column in Matching result):**
   - `primaryPropType` = `type` of the **first** property in `properties` with `value > 0`; if none have `value > 0`, uses `properties[0]?.type`.
2. **For the actual LTV maximum loan amount calculation:**
   - Iterates over **every** property with `value > 0`.
   - Calls `resolveEffectivePolicy(lender, profile.loanType, prop.type)` **independently for each property**, and sums their caps.

> **Note:** Loan ticket size (`minLoanAmount`, `maxLoanAmount`), tenure (`minTenureMonths`, `maxTenureMonths`, `maxTenureYears`), `minCibil`, `minMonthlyIncome`, `minVintageMonths`, `employmentTypes`, and `coverageAreas` are **lender-level only** (no product-wise or property-wise overrides).

---

## 4. Exact Evaluation Rules (Hard Fail vs Soft Penalty vs Neutral)

Each lender starts with:

- `hardFail = false`
- `softPenalty = 0`
- `reasons = []`

Then the engine evaluates these checks in sequence:

| # | Criterion | Condition Checked | Result | Penalty | Exact Remark Added |
| --- | --- | --- | --- | --- | --- |
| 1a | **Loan product** | `lender.loanTypes.length > 0` AND `!lender.loanTypes.includes(loanType)` | **Hard Fail** | — | `Does not offer {loanType}` |
| 1b | **Loan product (missing on lender)** | `lender.loanTypes.length === 0` | **Soft** | `-5` | `Loan products to verify` |
| 2 | **Customer profile** | `lender.employmentTypes.length > 0` AND no match (with legacy aliases below) | **Hard Fail** | — | `Excludes {employmentType} profile` |
| 3a | **CIBIL score (minor gap)** | `minCibil > 0` AND `cibilScore > 0` AND `0 < (minCibil - cibilScore) <= 20` | **Soft** | `-15` | `CIBIL {diff} pts below norm ({minCibil}+)` |
| 3b | **CIBIL score (major gap)** | `minCibil > 0` AND `cibilScore > 0` AND `(minCibil - cibilScore) > 20` | **Hard Fail** | — | `CIBIL below {minCibil}` |
| 3c | **CIBIL norm missing on lender** | `minCibil === 0` | **Neutral (info only)** | `0` | `CIBIL norm to verify` |
| 4 | **Minimum monthly income** | `minMonthlyIncome > 0` AND `monthlyIncome > 0` AND `monthlyIncome < minMonthlyIncome` | **Hard Fail** | — | `Monthly income below ₹{minMonthlyIncome}` |
| 5 | **Business/job vintage** | `minVintageMonths > 0` AND `vintageMonths > 0` AND `vintageMonths < minVintageMonths` | **Soft** | `-10` | `Vintage below {minVintageMonths} mos` *(currently inactive from UI because UI passes `0`)* |
| 6 | **Location / coverage** | `coverageAreas` non-empty AND `!== "pan india"` (case-insensitive) AND (`city` OR `stateName` provided) AND no bidirectional substring match | **Soft** | `-15` | `Coverage ({coverageAreas}) to verify for {city or stateName}` |
| 7a | **Tenure below minimum** | `minTenureMonths > 0` AND `requestedMonths < minTenureMonths` | **Soft** | `-10` | `Tenure below min {minTenureMonths} months` |
| 7b | **Tenure above maximum** | `lender.maxTenureMonths > 0` AND `requestedMonths > lender.maxTenureMonths` | **Soft** | `-10` | `Tenure capped at {maxTenureMonths} months` |
| 8 | **Property LTV cap exceeded** | `totalLtvCap > 0` AND `requestedAmount > totalLtvCap` | **Soft** | `-15` | Multi-prop: `LTV ({type1} {max1}% + {type2} {max2}%) caps amount at ₹{totalLtvCap}`<br>Single fallback: `LTV ({maxLtv}%) caps amount at ₹{ltvCap}` |
| 9a | **Below minimum ticket** | `requestedAmount > 0` AND `minLoanAmount > 0` AND `requestedAmount < minLoanAmount` | **Hard Fail** | — | `Below min ticket ₹{minLoanAmount}` |
| 9b | **Above maximum ticket** | `requestedAmount > 0` AND `maxLoanAmount > 0` AND `requestedAmount > maxLoanAmount` | **Soft** | `-20` | `Exceeds max ticket ₹{maxLoanAmount}` |
| 10a | **Eligible amount shortfall ≤ 25%** | `requestedAmount > 0` AND `monthlyIncome > 0` AND `cappedEligible < requestedAmount` AND `shortfallPct <= 25` | **Soft** | `-15` | `FOIR caps amount at ₹{cappedEligible}` |
| 10b | **Eligible amount shortfall > 25%** | `requestedAmount > 0` AND `monthlyIncome > 0` AND `cappedEligible < requestedAmount` AND `shortfallPct > 25` | **Hard Fail** | — | `FOIR eligible amount (₹{cappedEligible}) short by >25%` |
| 11 | **Documents checklist** | *(Not evaluated)* | **Ignored** | `0` | None |

### Legacy Profile Alias Matching (Rule 2)

If `lender.employmentTypes` does not contain the exact `employmentType`:
- Candidate `"Self-employed Professional"` matches lender values `"Professional"` or `"Self-Employed"`.
- Candidate `"Self-employed Business"` matches `"Self-Employed"`.
- Candidate `"Company / LLP / Partnership"` matches `"Self-Employed"`.
- If `lender.employmentTypes` is empty (`[]`), **all profiles pass**.

### Location Matching Logic (Rule 6)

`coverageAreas` is lowercased and split on `,` (trimmed, empty tokens removed). A match succeeds if **any** token `a` satisfies:

```ts
(cCity && a.includes(cCity)) ||
(cState && a.includes(cState)) ||
(cCity && cCity.includes(a)) ||
(cState && cState.includes(a))
```

If `coverageAreas` is empty OR equals `"pan india"`, location check is **skipped (pass)**.

---

## 5. Exact Calculation Formulas

### Step A — Effective Tenure

```text
maxMonths       = lender.maxTenureMonths > 0
                    ? lender.maxTenureMonths
                    : (lender.maxTenureYears > 0 ? lender.maxTenureYears × 12 : 240)
requestedMonths = profile.tenureYears > 0
                    ? Math.round(profile.tenureYears × 12)
                    : maxMonths
tenureMonths    = min(max(12, requestedMonths), maxMonths)
```

*(Note: check 7b uses `lender.maxTenureMonths > 0`, whereas `maxMonths` also falls back to `maxTenureYears × 12` or `240`.)*

### Step B — Effective FOIR & Midpoint ROI

```text
effectiveFoir = eff.maxFoir > 0 ? eff.maxFoir : 60
midRate       = (eff.minRate > 0 && eff.maxRate > 0)
                  ? (eff.minRate + eff.maxRate) / 2
                  : (eff.minRate || eff.maxRate || 10.5)
```

### Step C — Income / FOIR-Based Loan Eligibility (`calculateEligibility`)

```text
maxAllowedTotalEmi = monthlyIncome × effectiveFoir / 100
availableEmi       = max(0, maxAllowedTotalEmi - max(0, existingEmi))
r                  = midRate / 12 / 100
factor             = (1 + r) ^ tenureMonths

If monthlyIncome <= 0 OR availableEmi <= 0:
    eligibleLoanAmount = 0
Else if midRate <= 0:
    eligibleLoanAmount = availableEmi × tenureMonths
Else:
    eligibleLoanAmount = availableEmi × (factor - 1) / (r × factor)
```

### Step D — Lender Ticket Cap

```text
cappedEligible = lender.maxLoanAmount > 0
                   ? min(eligibleLoanAmount, lender.maxLoanAmount)
                   : eligibleLoanAmount
```

### Step E — Property-Wise LTV Cap

```text
If properties contains >= 1 entry with value > 0:
    totalLtvCap = Σ (prop.value × effectiveMaxLtv(lender, loanType, prop.type) / 100)
                  for every property where value > 0 AND effectiveMaxLtv > 0
    If any property had effectiveMaxLtv > 0 AND totalLtvCap > 0:
        cappedEligible = cappedEligible > 0 ? min(cappedEligible, totalLtvCap) : totalLtvCap
Else if propertyValue > 0 AND eff.maxLtv > 0:
    ltvCap         = propertyValue × eff.maxLtv / 100
    cappedEligible = cappedEligible > 0 ? min(cappedEligible, ltvCap) : ltvCap
```

> **Important behavior:** If `monthlyIncome === 0` (blank) so income-based `eligibleLoanAmount === 0`, and a property value IS entered, `cappedEligible` becomes `totalLtvCap` (via the `cappedEligible > 0 ? min(...) : totalLtvCap` branch).

### Step F — Proposed EMI & Projected FOIR

```text
requested     = profile.requestedAmount > 0 ? profile.requestedAmount : cappedEligible
targetAmount  = lender.maxLoanAmount > 0 ? min(requested, lender.maxLoanAmount) : requested
proposedEmi   = calculateEMI(targetAmount, midRate, tenureMonths).emi
                // = targetAmount × r × factor / (factor - 1)
projectedFoir = monthlyIncome > 0
                  ? round(((existingEmi + proposedEmi) / monthlyIncome) × 100, 1 decimal)
                  : 0
```

### Step G — Shortfall Percentage

Evaluated only when `requestedAmount > 0 && monthlyIncome > 0 && cappedEligible < requestedAmount`:

```text
shortfallPct = ((requestedAmount - cappedEligible) / requestedAmount) × 100
```

- `shortfallPct > 25` → **Hard Fail** (`Ineligible`)
- `0 < shortfallPct <= 25` → **Soft Penalty `-15`** (`Conditional`)

---

## 6. How Missing, Pending, or Blank Information Affects the Result

| Missing Field | Owner / Advisor Action | Actual Engine Effect |
| --- | --- | --- |
| Customer **Loan required** = blank / `0` | Skips ticket min/max, LTV excess penalty, and shortfall checks | `proposedEmi` is calculated on `cappedEligible` instead. Can still show `Eligible`! |
| Customer **Monthly income** = blank / `0` | Skips min income check, FOIR shortfall check, sets `projectedFoir = 0` | `eligibleLoanAmount = 0` (unless property value sets `totalLtvCap`). |
| Customer **CIBIL score** = blank / `0` | Skips CIBIL comparison completely | No penalty and no remark (unless lender also has `minCibil === 0`). |
| Customer **City & State** = both blank | Skips location/coverage check completely | No penalty, even for regional lenders. |
| Customer **Tenure** = blank / `0` | Defaults `requestedMonths = maxMonths` (lender max, or `240` mo) | Never triggers min/max tenure penalty. |
| Customer **Existing EMIs** = blank / `0` | Treated as `0` | Full `maxAllowedTotalEmi` is available. |
| Customer **Property value** = blank / `0` | Skips LTV cap calculation completely | `eligibleLoanAmount` is bounded only by FOIR and `maxLoanAmount`. |
| Customer **Documents checkboxes** | Not wired into `evaluateLenders` | **Zero effect** on matching or ranking. |
| Lender **`loanTypes`** = `[]` | Treated as "to verify" | Soft penalty `-5`, remark `Loan products to verify` (`Conditional`). |
| Lender **`employmentTypes`** = `[]` | Treated as "accepts all profiles" | Passes with `0` penalty. |
| Lender **`minCibil`** = `0` | Treated as "to verify" | Adds remark `CIBIL norm to verify` with **`0` penalty** (stays `Eligible` if no other issues!). |
| Lender **`maxFoir`** = `0` | Defaults internally to `60%` | Display column shows `to verify` (or `From {minFoir}%`). |
| Lender **`minRate` & `maxRate`** = `0` | `midRate` defaults to `10.5%`; `baseRate` for scoring defaults to `12%` | Display column shows `to verify`. |
| Lender **`maxLtv`** = `0` | LTV cap skipped | Display column shows `to verify`. |
| Lender **`minLoanAmount` / `maxLoanAmount`** = `0` | Unbounded on that side | Display column shows `to verify` / `From ...` / `Up to ...`. |
| Lender **`coverageAreas`** = `""` or `"Pan India"` | Treated as unrestricted | Passes with `0` penalty. |

---

## 7. Status Classification, Scoring & Ranking

### Final Status

```ts
if (hardFail)              status = "Ineligible";
else if (softPenalty > 0)  status = "Conditional";
else                       status = "Eligible";
```

If `reasons.length === 0`, the engine adds the default positive reason:
`"Meets {loanType} ROI, FOIR, LTV, and CIBIL criteria"`

### Ranking Score Formula (internal sort only)

```text
statusBase    = Eligible    → 100
                Conditional → 65
                Ineligible  → 15

baseRate      = eff.minRate > 0 ? eff.minRate : 12
rateAdvantage = max(0, 20 - baseRate)

score         = statusBase + rateAdvantage - softPenalty
```

Results are sorted **descending by `score`**: `results.sort((a, b) => b.score - a.score)`.

> **Important notes:**
> 1. `score` is used **only for sorting** — it is not shown as a column in the UI table or exported in CSV.
> 2. **Possible score inversion:** Because `softPenalty` is subtracted from `65` (Conditional) while `rateAdvantage` is added to `15` (Ineligible), a Conditional lender with many soft penalties (total ≥ ~50–60 pts) can sort **below** an Ineligible lender with a low `minRate`.
> 3. Lower `minRate` acts as the tie-breaker among lenders with the same status and penalty total.

---

## 8. Key Edge Cases & Subtle Interactions in Current Logic

1. **LTV + FOIR Double-Trigger:**
   When `requestedAmount > totalLtvCap`, the engine adds the LTV remark (`softPenalty += 15`) **and** lowers `cappedEligible = min(cappedEligible, totalLtvCap)`. Immediately afterward, the shortfall check compares `cappedEligible` (now LTV-capped!) against `requestedAmount`. Therefore:
   - If the LTV shortfall is **≤ 25%**, the lender gets **both** `LTV caps amount... (-15)` **and** `FOIR caps amount at ... (-15)` = **`-30` total**.
   - If the LTV shortfall is **> 25%**, the lender gets **hard-failed** as **`Ineligible`** with the message `FOIR eligible amount (...) short by >25%` — even when the customer's income was plenty and the gap was strictly caused by LTV!
2. **Documents checkboxes are UI-only:** Checking/unchecking items under *Documents the customer has* does not filter, penalize, or add remarks. Document requirements are currently managed separately on the **Document Checklist** screen (`src/lib/document-matrix.ts`).
3. **Vintage check is wired in engine, inactive in UI:** `LenderMatchingScreen.tsx` passes `vintageMonths: 0`.
4. **Displayed `ltvRange` on multi-property cases:** Only the first property with `value > 0` drives the `LTV` column text, while the `Max Eligible` amount and LTV remark sum across **all** valued properties.
5. **Single-lender `minCibil === 0` stays `Eligible`:** Unlike empty `loanTypes` (`-5`), missing `minCibil` adds `"CIBIL norm to verify"` without adding any penalty, so it still displays as `Eligible` (note: this also replaces the default `"Meets ... criteria"` message because `reasons.length` is non-zero).
6. **`tenureMonths` vs `maxTenureYears`:** Soft penalty 7b (`Tenure capped at ...`) only triggers when `lender.maxTenureMonths > 0`; lenders that only define `maxTenureYears` still clamp calculation tenure via `maxMonths`, without emitting the tenure-cap penalty/remark.
7. **`Log file` handoff:** Clicking **Log file** passes `requestedAmount || m.eligibleAmount`, `cibilScore`, `monthlyIncome`, `tenureYears || m.lender.maxTenureYears || 20`, `loanType`, and the matched lender to create a new application.

---

## 9. Practical Worked Examples (Verified Math)

### Example 1 — Clean Home Loan Match (`Eligible`)
- **Customer:** Home Loan, Salaried, Requested `₹50,00,000`, Tenure `240 mo`, Monthly income `₹1,20,000`, Existing EMI `₹15,000`, CIBIL `775`, City `Ahmedabad`, State `Gujarat`.
- **Lender (base):** Active, offers Home Loan, accepts Salaried, `minCibil 725`, `minMonthlyIncome 30000`, `coverageAreas "Pan India"`, `minRate 8.5%`, `maxRate 9.5%` (mid `9.0%`), `maxFoir 60%`, `minLoanAmount 5,00,000`, `maxLoanAmount 5,00,00,000`, `maxTenureMonths 360`.
- **Calculations:**
  - `maxAllowedTotalEmi` = `1,20,000 × 60%` = `₹72,000`
  - `availableEmi` = `72,000 - 15,000` = `₹57,000`
  - `eligibleLoanAmount` (at `9.0%`, `240 mo`) = **`₹63,35,262`**
  - `proposedEmi` on `₹50,00,000` = **`₹44,986`**
  - `projectedFoir` = `(15,000 + 44,986) / 1,20,000 × 100` = **`50%`**
- **Checks:** All pass (`hardFail = false`, `softPenalty = 0`).
- **Status:** **`Eligible`**
- **Score:** `100 + (20 - 8.5) - 0` = **`111.5`**
- **Remark:** `Meets Home Loan ROI, FOIR, LTV, and CIBIL criteria`

---

### Example 2 — Multi-Property LAP With Product+Property LTV Override (`Eligible`)
- **Customer:** `Loan Against Property (LAP)`, Self-employed Business, Requested `₹55,00,000`, Tenure `180 mo`, Monthly income `₹1,80,000`, Existing EMI `₹20,000`, CIBIL `750`, City `Surat`, Properties: **Residential `₹60,00,000`** + **Commercial `₹40,00,000`**.
- **Lender policy:** Base LTV `50%`, `productPolicies["Loan Against Property (LAP)"]` has `minRate 10%`, `maxRate 11%` (mid `10.5%`), `maxFoir 60%`, `propertyLtvs: { Residential: 65%, Commercial: 55% }`.
- **Calculations:**
  - `FOIR eligible` (at `10.5%`, `180 mo`, avail EMI `₹88,000`) = **`₹79,60,927`**
  - `totalLtvCap` = `(60,00,000 × 65%) + (40,00,000 × 55%)` = `39,00,000 + 22,00,000` = **`₹61,00,000`**
  - `cappedEligible` = `min(79,60,927, 61,00,000)` = **`₹61,00,000`** (≥ requested `₹55,00,000`)
  - `proposedEmi` on `₹55,00,000` = **`₹60,797`**
  - `projectedFoir` = `(20,000 + 60,797) / 1,80,000 × 100` = **`44.9%`**
- **Display nuance:** `LTV` column shows the `primaryPropType` (`Residential`, `65%`), even though Commercial was evaluated at `55%` in the cap math.
- **Status:** **`Eligible`** · **Score:** `100 + (20 - 10) - 0` = **`110`**

---

### Example 3 — Small Shortfall & Minor CIBIL Gap (`Conditional`)
- **Customer:** Personal Loan, Salaried, Requested `₹10,00,000`, Tenure `60 mo`, Monthly income `₹60,000`, Existing EMI `₹12,000`, CIBIL `715`, City `Rajkot`.
- **Lender:** `minCibil 725` (10 pts gap ≤ 20), `minRate 12%`, `maxRate 14%` (mid `13%`), `maxFoir 55%`, `coverageAreas "Pan India"`.
- **Calculations:**
  - `availableEmi` = `60,000 × 55% - 12,000` = `₹21,000`
  - `eligibleLoanAmount` (at `13%`, `60 mo`) = **`₹9,22,952`**
  - `shortfallPct` = `(10,00,000 - 9,22,952) / 10,00,000 × 100` = **`7.7%`** (≤ 25% → soft penalty!)
  - `proposedEmi` on `₹10,00,000` = **`₹22,753`**
  - `projectedFoir` = `(12,000 + 22,753) / 60,000 × 100` = **`57.9%`**
- **Penalties:** CIBIL 10 pts below (`-15`) + FOIR shortfall (`-15`) = **`-30`**.
- **Status:** **`Conditional`**
- **Score:** `65 + (20 - 12) - 30` = **`43`**
- **Remarks:** `CIBIL 10 pts below norm (725+) · FOIR caps amount at ₹9,22,952`

---

### Example 4 — LTV-Driven Shortfall Turning Into Hard Fail (`Ineligible`)
- **Customer:** LAP, Salaried, Requested `₹45,00,000`, Tenure `180 mo`, Monthly income `₹2,50,000`, Existing EMI `₹0`, CIBIL `780`, Property: Residential `₹50,00,000`.
- **Lender:** `maxLtv 60%`, `minRate 9%`, `maxRate 11%` (mid `10%`), `maxFoir 65%`.
- **Calculations:**
  - `FOIR eligible` = **`₹1,51,21,834`** (plenty of income!)
  - `ltvCap` = `50,00,000 × 60%` = **`₹30,00,000`**
  - `cappedEligible` becomes `₹30,00,000`
  - Because `requestedAmount (45L) > ltvCap (30L)` → **`-15`** + remark `LTV (Residential 60%) caps amount at ₹30,00,000`
  - Shortfall check uses `cappedEligible (30L)`: `(45L - 30L) / 45L × 100` = **`33.3%`** (> 25%!) → **`hardFail = true`** + remark `FOIR eligible amount (₹30,00,000) short by >25%`
  - `proposedEmi` on `₹45,00,000` = **`₹48,357`** · `projectedFoir` = **`19.3%`**
- **Status:** **`Ineligible`** (score: `15 + (20 - 9) - 15` = **`11`**)

---

### Example 5 — Ranking & Possible Conditional-vs-Ineligible Score Inversion

| Lender | Status | `minRate` | `rateAdvantage` | `softPenalty` | Final `score` | Rank |
| --- | --- | --- | --- | --- | --- | --- |
| Lender A | `Eligible` | `8.5%` | `11.5` | `0` | **`111.5`** | 1 |
| Lender B | `Eligible` | `9.25%` | `10.75` | `0` | **`110.75`** | 2 |
| Lender C | `Conditional` | `8.4%` | `11.6` | `15` (CIBIL -10 pts) | **`61.6`** | 3 |
| Lender E | `Ineligible` | `8.5%` | `11.5` | `0` (CIBIL >20 pts below) | **`26.5`** | **4** |
| Lender D | `Conditional` | `12%` | `8` | `75` (cov + tenure + ticket + LTV + FOIR) | **`-2.0`** | **5** |

Notice **Lender E (`Ineligible`) ranks above Lender D (`Conditional`)** under the current scoring formula.

---

## 10. QA Test Cases Matrix

| ID | Scenario | Input / Setup | Expected Status | Expected Penalty / Remark |
| --- | --- | --- | --- | --- |
| TC-01 | Paused lender | `lender.active = false` | Excluded from results | Not shown |
| TC-02 | Product not offered | `loanTypes: ["Home Loan"]`, request `"Personal Loan"` | `Ineligible` | `Does not offer Personal Loan` |
| TC-03 | Lender with empty products | `loanTypes: []` | `Conditional` | `-5`, `Loan products to verify` |
| TC-04 | Legacy profile alias | Lender accepts `["Self-Employed"]`, customer is `"Company / LLP / Partnership"` | `Eligible` | Passes profile check |
| TC-05 | Profile excluded | Lender accepts `["Salaried"]`, customer is `"NRI"` | `Ineligible` | `Excludes NRI profile` |
| TC-06 | CIBIL exactly 20 pts below | `minCibil 750`, customer `730` | `Conditional` | `-15`, `CIBIL 20 pts below norm (750+)` |
| TC-07 | CIBIL 21 pts below | `minCibil 750`, customer `729` | `Ineligible` | `CIBIL below 750` |
| TC-08 | CIBIL blank on customer | `minCibil 750`, customer `0` | `Eligible` (if else passes) | Skipped |
| TC-09 | CIBIL norm `0` on lender | `minCibil 0`, customer `600` | `Eligible` (if else passes) | `0` penalty, `CIBIL norm to verify` |
| TC-10 | Below min income | `minMonthlyIncome 40000`, customer `35000` | `Ineligible` | `Monthly income below ₹40,000` |
| TC-11 | Regional coverage mismatch | `coverageAreas: "Mumbai, Pune"`, customer city `"Rajkot"`, state `"Gujarat"` | `Conditional` | `-15`, `Coverage (Mumbai, Pune) to verify for Rajkot` |
| TC-12 | Blank city & state | `coverageAreas: "Mumbai"`, customer city `""`, state `""` | `Eligible` | Skipped |
| TC-13 | Below min tenure | `minTenureMonths 24`, customer `12 mo` | `Conditional` | `-10`, `Tenure below min 24 months` |
| TC-14 | Above max tenure | `maxTenureMonths 60`, customer `84 mo` | `Conditional` | `-10`, `Tenure capped at 60 months` (calc uses `60 mo`) |
| TC-15 | Below min ticket | `minLoanAmount 500000`, requested `300000` | `Ineligible` | `Below min ticket ₹5,00,000` |
| TC-16 | Above max ticket | `maxLoanAmount 5000000`, requested `6000000` | `Conditional` | `-20`, `Exceeds max ticket ₹50,00,000` (if shortfall ≤ 25%) |
| TC-17 | LTV override hierarchy | Base `50%`, Lender-Prop `55%`, Product `60%`, Product-Prop `65%` | Uses **`65%`** | Tier 1 (`productPolicies[loanType].propertyLtvs[propType]`) wins |
| TC-18 | Documents unchecked | All 13 `CUSTOMER_DOCS` unchecked vs all checked | **Identical result** | Documents are not evaluated by `evaluateLenders` |

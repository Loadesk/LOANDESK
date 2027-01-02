# Smart Lender Matching Engine — Revised Logic & Specification

**Status:** Implemented in codebase (revised specification matching exact live logic)  
**Source of Truth:**
- `/src/types/loandesk.ts` — domain types, `MatchStatus`, `CriterionOutcome`, `PolicyVerificationState`, `ProductPolicyOverride`, `MatchCandidateProfile`, `LenderMatchResult`
- `/src/lib/lender-matching.ts` — `SECURED_PROPERTY_PRODUCTS`, `resolveEffectivePolicy`, `evaluateDocumentReadiness`, `evaluateLenders`, formatters
- `/src/components/screens/LenderMatchingScreen.tsx` — input validation controls, 4-status filter chips, ranked table, expandable audit breakdown, 23-column CSV export
- `/src/components/LoanOfferComparisonModal.tsx` — offer comparison modal default highlight aligned to the 4-status vocabulary
- `/src/lib/loan-math.ts` — `calculateEligibility`, `calculateEMI`, `formatINR`, `exportToCSV`
- `/src/lib/gujarat-cities.ts` — `GUJARAT_CITIES`, `isGujaratCity`

---

## 1. Summary of All 14 Fixes (Review Item → Resolution)

| # | Review Issue | Revised Implementation |
|---|---|---|
| 01 | Customer documents disconnected from matching | All 13 `CUSTOMER_DOCS` checkboxes are passed via `documentsHeld` into `evaluateLenders`. `evaluateDocumentReadiness` maps mandatory and conditional docs by loan product and borrower profile separately from credit eligibility. |
| 02 | Missing customer data could produce `Eligible` | Added explicit `*Provided` flags (`monthlyIncomeProvided`, `requestedAmountProvided`, `tenureProvided`, `cibilProvided`, `vintageProvided`) and `existingEmiConfirmed` (UI checkbox: *"No existing EMIs (explicitly confirm ₹0)"*). Missing mandatory fields produce `Insufficient Data` and list `missingInputs[]`. |
| 03 | LTV shortfall mixed with FOIR shortfall | Separated `incomeEligibleAmount`, `ltvEligibleAmount`, `ticketEligibleAmount`, and `tenureEligibleMonths`. FOIR shortfall compares strictly against `incomeEligibleAmount`; LTV excess compares strictly against `ltvEligibleAmount` (`Conditional`, code `LTV_CAP_EXCEEDED`, never a FOIR failure). |
| 04 | Ranking could place `Ineligible` above `Conditional` | Enforced strict status-first sort: `Basic Match (4)` → `Conditional (3)` → `Insufficient Data (2)` → `Not Matched (1)`. Numeric `score` only breaks ties inside the same status band. |
| 05 | Missing lender policy silently assumed | Added `PolicyVerificationState` (`Verified` / `Indicative` / `Not Configured` / `To Verify`). Missing ROI, FOIR, LTV, product list, CIBIL norm, employment types, or coverage area are tracked in `checks[]`, `toVerifyItems[]`, and `assumptions[]`. Indicative calculations (`10.5%` ROI, `60%` FOIR) are explicitly labeled as assumptions and trigger `Insufficient Data`. |
| 06 | Incomplete product-wise overrides | Extended `ProductPolicyOverride` with optional `minCibil`, `minMonthlyIncome`, `minLoanAmount`, `maxLoanAmount`, `minTenureMonths`, `maxTenureMonths`, `minVintageMonths`, and `employmentTypes`. Coverage area remains lender-level; property-level overrides apply to LTV. |
| 07 | Substring location matching false positives | Replaced bidirectional `.includes()` with `normalizeLocationToken` exact matching. `"pan india"` / `"all india"` are handled explicitly; `"gujarat"` / `"all gujarat"` match normalized state `"gujarat"` or `isGujaratCity(city)`. Unmatched locations become `To Verify` (`Conditional`). |
| 08 | Multi-property LTV display mismatched calculation | Added `propertyBreakdowns: PropertyLtvBreakdown[]` storing per-property type, value, `minLtv`, `maxLtv`, `capAmount`, `source`, and `state`. Multi-property rows display combined text (e.g., `Residential 75% + Commercial 60%`) and the expandable audit panel shows the property-wise table. |
| 09 | Vintage supported by engine but inactive in UI | Added dynamic vintage input (`Employment vintage (months)` for Salaried, `Business / practice vintage (months)` otherwise) with `vintageProvided` flag. Evaluated whenever a lender configures `minVintageMonths > 0`. |
| 10 | Inconsistent tenure normalization | Normalized `maxTenureMonths` in one place inside `resolveEffectivePolicy`: `prodPolicy.maxTenureMonths` → `lender.maxTenureMonths` → `lender.maxTenureYears * 12` → `0` (not configured). The same normalized value drives calculation, capping, remarks, and display. Blank tenure is never replaced with lender max. |
| 11 | Ambiguous `minLtv` semantics | Explicitly defined as **indicative / display-only floor**. `maxLtv` is the enforced collateral cap. When `maxLtv` is set and `minLtv > 0`, the LTV pass check notes `Floor X% display-only`. When only `minLtv > 0` (no `maxLtv`), `ltvState` is `"Indicative"`. |
| 12 | Default positive remark overstated skipped checks | Remarks are generated exclusively from individual `checks[]`. `Basic Match` lists the exact passed criterion names (`All evaluated checks passed (...)`); skipped, unconfigured, or unverified checks never appear as passed. |
| 13 | Status vocabulary mismatch | Standardized across engine, UI badges, clickable filter chips, expandable breakdown, comparison modal (`LoanOfferComparisonModal.tsx`), and CSV export: `Basic Match`, `Conditional`, `Insufficient Data`, `Not Matched`. |
| 14 | Combined caps and EMI basis hard to interpret | Engine and UI expose `incomeEligibleAmount`, `ltvEligibleAmount`, `ticketEligibleAmount`, `tenureEligibleMonths`, `eligibleAmount`, `limitingFactor`, `availableEmi`, `proposedEmi`, `proposedEmiBasis` (`"Requested Amount"` / `"Indicative Eligible Amount"` / `"Not Assessed"`), and `projectedFoir`. |

---

## 2. Eleven-Step Matching Workflow

1. **Validate customer inputs** — Check mandatory inputs (`Loan required`, `Tenure`, `Monthly income`, `Existing EMI confirmed`, `CIBIL 300–900`, `City / State`, and `Property value` for secured products). Distinguish blank vs. explicit `₹0`.
2. **Filter active lenders** — Evaluate only lenders where `lender.active === true`. Inactive lenders are excluded from ranked results.
3. **Resolve effective lender policy** — Call `resolveEffectivePolicy(lender, profile.loanType, primaryPropType)` field-by-field while preserving `source` and `PolicyVerificationState`.
4. **Check product, borrower profile & underwriting norms** — Check `loanTypes`, `employmentTypes`, `minCibil`, `minMonthlyIncome`, `minVintageMonths`, and exact `coverageAreas`.
5. **Calculate independent Income / FOIR eligibility** — Compute `availableEmi` and `incomeEligibleAmount` using explicit ROI (`rateForCalc`), FOIR (`foirForCalc`), and normalized tenure (`calcMonths`).
6. **Calculate independent Collateral / LTV eligibility** — Compute property-wise `capAmount` and sum into `ltvEligibleAmount` with `propertyBreakdowns[]`. Keep strictly separate from FOIR.
7. **Evaluate ticket & tenure constraints independently** — Compare requested amount against `minLoanAmount` / `maxLoanAmount` and requested months against `minTenureMonths` / `maxTenureMonths`.
8. **Evaluate document readiness** — Compare `documentsHeld` against product/profile mandatory and conditional document lists (`evaluateDocumentReadiness`). Keep separate from credit eligibility.
9. **Combine independent caps & compute proposed EMI** — Set `eligibleAmount = min(applicable caps)` and record `limitingFactor`, `proposedEmi`, `proposedEmiBasis`, and `projectedFoir`.
10. **Assign 4-status outcome & rank status-first** — Apply status precedence rules, generate criterion-derived remarks, sort by `STATUS_RANK` descending then `score` descending then lender name, and assign `rank` (`1..N`).
11. **Present, export & hand off** — Render table, clickable status filters, expandable audit breakdown, 23-column CSV export, offer comparison modal, and `Apply` handoff with matching status/amount values.

---

## 3. Customer Inputs & Mandatory Field Rules

### 3.1 `MatchCandidateProfile` Input Mapping

| UI Field | Profile Property | Explicit Flag | Mandatory? |
|---|---|---|---|
| Loan product | `loanType` | Always selected | Yes |
| Customer profile | `employmentType` | Always selected | Yes |
| Loan required (₹) | `requestedAmount` | `requestedAmountProvided` (`raw !== "" && val > 0`) | Yes |
| Tenure (months) | `tenureYears` (`months / 12`) | `tenureProvided` (`raw !== "" && months > 0`) | Yes |
| Monthly income (₹) | `monthlyIncome` | `monthlyIncomeProvided` (`raw !== "" && val > 0`) | Yes |
| Existing EMIs (₹) + confirm checkbox | `existingEmi` | `existingEmiConfirmed` (`noExistingEmi \|\| raw !== ""`) | Yes |
| CIBIL score (300–900) | `cibilScore` | `cibilProvided` (`raw !== "" && val > 0`) + range `300–900` | Yes |
| Employment / Business vintage (months) | `vintageMonths` | `vintageProvided` (`raw !== ""`) | Conditional — mandatory per lender when `minVintageMonths > 0` |
| City / State | `city`, `stateName` | `Boolean(normCity \|\| normState)` | Yes (checked in `baseMissingInputs`) |
| Properties offered as security | `properties[]`, `propertyValue` | `totalOfferedPropertyValue > 0` | Yes for `SECURED_PROPERTY_PRODUCTS` |
| Documents the customer has (13 checkboxes) | `documentsHeld` | Array of checked document names | Optional (drives readiness, not credit pass/fail) |

### 3.2 `SECURED_PROPERTY_PRODUCTS`

The following products require `totalOfferedPropertyValue > 0` for a complete match:
- `Home Loan`
- `Loan Against Property (LAP)`
- `Project Finance`
- `Construction Finance`
- `Builder and Real Estate Finance`

---

## 4. Field-by-Field Policy Resolution (`resolveEffectivePolicy`)

Each field resolves independently (preventing a partial override such as setting only `maxLtv` from zeroing out `minLtv`).

| Field | Resolution Priority (highest → lowest) | Verification State / Source |
|---|---|---|
| `minRate` | `prodPolicy.minRate > 0` → `lender.minRate` → `0` | `rateState = "Verified"` if `minRate > 0 \|\| maxRate > 0`, else `"To Verify"` |
| `maxRate` | `prodPolicy.maxRate > 0` → `lender.maxRate` → `0` | `rateSource`: `"Product override"` / `"Lender base"` / `"Not configured"` |
| `minFoir` | `prodPolicy.minFoir > 0` → `lender.minFoir` → `0` | `foirState = "Verified"` if `maxFoir > 0`, else `"To Verify"` |
| `maxFoir` | `prodPolicy.maxFoir > 0` → `lender.maxFoir` → `0` | `foirSource`: `"Product override"` / `"Lender base"` / `"Not configured"` |
| `minLtv` | `prodPropLtv.minLtv` → `lenderPropLtv.minLtv` → `prodPolicy.minLtv` → `lender.minLtv` → `0` | Display-only floor. Independent from `maxLtv`. |
| `maxLtv` | `prodPropLtv.maxLtv` → `lenderPropLtv.maxLtv` → `prodPolicy.maxLtv` → `lender.maxLtv` → `0` | Enforced collateral cap. `ltvState`: `"Verified"` (`maxLtv > 0`), `"Indicative"` (`minLtv > 0` only), else `"To Verify"`. |
| `minCibil` | `prodPolicy.minCibil > 0` → `lender.minCibil` → `0` | Lender-wide fallback if unset on product |
| `minMonthlyIncome` | `prodPolicy.minMonthlyIncome > 0` → `lender.minMonthlyIncome` → `0` | Lender-wide fallback if unset on product |
| `minLoanAmount` | `prodPolicy.minLoanAmount > 0` → `lender.minLoanAmount` → `0` | Lender-wide fallback if unset on product |
| `maxLoanAmount` | `prodPolicy.maxLoanAmount > 0` → `lender.maxLoanAmount` → `0` | Lender-wide fallback if unset on product |
| `minTenureMonths` | `prodPolicy.minTenureMonths > 0` → `lender.minTenureMonths` → `0` | Lender-wide fallback if unset on product |
| `maxTenureMonths` | `prodPolicy.maxTenureMonths > 0` → `lender.maxTenureMonths > 0` → `lender.maxTenureYears * 12` → `0` | Single canonical value in months |
| `minVintageMonths` | `prodPolicy.minVintageMonths > 0` → `lender.minVintageMonths` → `0` | Lender-wide fallback if unset on product |
| `employmentTypes` | non-empty `prodPolicy.employmentTypes` → non-empty `lender.employmentTypes` → `[]` | Empty list triggers `PROFILE_TO_VERIFY` (`To Verify`), never silent "accept all" |
| `coverageAreas` | `lender.coverageAreas` (lender-level only) | Empty string triggers `LOCATION_POLICY_TO_VERIFY` (`To Verify`) |

> **Note on `minLtv`:** `minLtv` is documented and displayed purely as an indicative floor reference. Only `maxLtv` caps the collateral-based eligible loan amount (`propertyValue * maxLtv / 100`).

---

## 5. Evaluation Rules, Outcomes & Reason Codes

Each check records `{ code, criterion, outcome, detail, source? }` using the `CriterionOutcome` enum:
- `Passed`
- `Failed`
- `Conditional`
- `Not Provided`
- `Not Configured`
- `To Verify`
- `Not Applicable`

### 5.1 Criterion Table

| Criterion | Condition | Outcome | Reason Code | Effect |
|---|---|---|---|---|
| Loan product | `lender.loanTypes.length === 0` | `To Verify` | `PRODUCT_TO_VERIFY` | `hasMaterialUnverifiedPolicy = true`, adds to `toVerifyItems` |
| Loan product | Does not include `profile.loanType` | `Failed` | `PRODUCT_NOT_OFFERED` | `hardFail = true` |
| Loan product | Includes `profile.loanType` | `Passed` | `PRODUCT_MATCH` | Pass |
| Customer profile | `eff.employmentTypes.length === 0` | `To Verify` | `PROFILE_TO_VERIFY` | `hasConditional = true`, penalty `-5`, adds to `toVerifyItems` |
| Customer profile | Does not match (`profileMatchesLender`) | `Failed` | `PROFILE_EXCLUDED` | `hardFail = true` |
| Customer profile | Matches (incl. `Self-Employed` / `Professional` aliases) | `Passed` | `PROFILE_MATCH` | Pass |
| CIBIL score | `eff.minCibil <= 0` | `Not Configured` | `CIBIL_POLICY_TO_VERIFY` | `hasConditional = true`, penalty `-5`, adds to `toVerifyItems` |
| CIBIL score | Missing or outside `300–900` | `Not Provided` | `CIBIL_NOT_PROVIDED` | Listed in `missingInputs` |
| CIBIL score | Short by `1–20` pts below `eff.minCibil` | `Conditional` | `CIBIL_MINOR_GAP` | `hasConditional = true`, penalty `-15` |
| CIBIL score | Short by `> 20` pts below `eff.minCibil` | `Failed` | `CIBIL_BELOW_CUTOFF` | `hardFail = true` |
| CIBIL score | `cibilScore >= eff.minCibil` | `Passed` | `CIBIL_PASS` | Pass |
| Minimum income | `eff.minMonthlyIncome <= 0` | `Not Configured` | `MIN_INCOME_NOT_CONFIGURED` | Informational |
| Minimum income | Missing income | `Not Provided` | `INCOME_NOT_PROVIDED` | Listed in `missingInputs` |
| Minimum income | `monthlyIncome < eff.minMonthlyIncome` | `Failed` | `MIN_INCOME_FAILED` | `hardFail = true` |
| Minimum income | `monthlyIncome >= eff.minMonthlyIncome` | `Passed` | `MIN_INCOME_PASS` | Pass |
| Vintage | `eff.minVintageMonths <= 0` | `Not Configured` | `VINTAGE_NOT_CONFIGURED` | Informational |
| Vintage | `!vintageProvided` | `Not Provided` | `VINTAGE_NOT_PROVIDED` | Added to lender `missingInputs` |
| Vintage | `vintageMonths < eff.minVintageMonths` | `Conditional` | `VINTAGE_BELOW_NORM` | `hasConditional = true`, penalty `-10` |
| Vintage | `vintageMonths >= eff.minVintageMonths` | `Passed` | `VINTAGE_PASS` | Pass |
| Location coverage | `coverageAreas` blank | `To Verify` | `LOCATION_POLICY_TO_VERIFY` | `hasConditional = true`, penalty `-5`, adds to `toVerifyItems` |
| Location coverage | `"pan india"` or `"all india"` | `Passed` | `LOCATION_PASS_PAN_INDIA` | Pass |
| Location coverage | `!hasLocationInput` | `Not Provided` | `LOCATION_NOT_PROVIDED` | Listed in `missingInputs` |
| Location coverage | Exact token match (city, state, or `gujarat` / `all gujarat` via `isGujaratCity`) | `Passed` | `LOCATION_PASS` | Pass |
| Location coverage | No exact token match | `To Verify` | `LOCATION_TO_VERIFY` | `hasConditional = true`, penalty `-15`, adds to `toVerifyItems` |
| Tenure | `!tenureProvided` | `Not Provided` | `TENURE_NOT_PROVIDED` | Listed in `missingInputs` |
| Tenure | `requestedMonths < eff.minTenureMonths` | `Conditional` | `TENURE_BELOW_MIN` | `hasConditional = true`, penalty `-10` |
| Tenure | `requestedMonths > eff.maxTenureMonths` | `Conditional` | `TENURE_CAPPED` | `hasConditional = true`, penalty `-10` |
| Tenure | Both min and max are `0` | `Not Configured` | `TENURE_TO_VERIFY` | Adds `"Tenure limit"` to `toVerifyItems` |
| Tenure | Within configured range | `Passed` | `TENURE_PASS` | Pass |
| ROI policy | Both `minRate` and `maxRate` are `0` | `To Verify` | `ROI_TO_VERIFY` | `hasMaterialUnverifiedPolicy = true`, assumes `10.5%` (logged in `assumptions`) |
| FOIR policy | `maxFoir <= 0` | `To Verify` | `FOIR_POLICY_TO_VERIFY` | `hasMaterialUnverifiedPolicy = true`, assumes `60%` (logged in `assumptions`) |
| Collateral / LTV | Unsecured product and no property value | `Not Applicable` | `LTV_NOT_APPLICABLE` | Not applicable |
| Collateral / LTV | Secured product and value is `0` | `Not Provided` | `PROPERTY_VALUE_NOT_PROVIDED` | Listed in `missingInputs` |
| Collateral / LTV | No `maxLtv` configured for offered property type(s) | `To Verify` | `LTV_POLICY_TO_VERIFY` | `hasMaterialUnverifiedPolicy = true`, adds to `toVerifyItems` |
| Collateral / LTV | `requestedAmount > ltvEligibleAmount` (partial unconfigured props also flag `hasConditional`) | `Conditional` | `LTV_CAP_EXCEEDED` | `hasConditional = true`, penalty `-15` (NEVER FOIR fail) |
| Collateral / LTV | `requestedAmount <= ltvEligibleAmount` | `Passed` | `LTV_PASS` | Pass (`minLtv` noted as display-only floor if `> 0`) |
| Ticket size | `requestedAmount < eff.minLoanAmount` | `Failed` | `TICKET_BELOW_MIN` | `hardFail = true` |
| Ticket size | `requestedAmount > eff.maxLoanAmount` | `Conditional` | `TICKET_ABOVE_MAX` | `hasConditional = true`, penalty `-20` |
| Ticket size | Both min and max are `0` | `Not Configured` | `TICKET_NOT_CONFIGURED` | Adds `"Loan ticket limits"` to `toVerifyItems` |
| Ticket size | Within configured range | `Passed` | `TICKET_PASS` | Pass |
| FOIR / Income capacity | `incomeEligibleAmount < requestedAmount` by `> 25%` | `Failed` | `FOIR_SHORTFALL_MAJOR` | `hardFail = true` |
| FOIR / Income capacity | `incomeEligibleAmount < requestedAmount` by `<= 25%` | `Conditional` | `FOIR_SHORTFALL_MINOR` | `hasConditional = true`, penalty `-15` |
| FOIR / Income capacity | `incomeEligibleAmount >= requestedAmount` | `Passed` | `FOIR_PASS` | Pass |
| Documents | `missingMandatoryDocs.length === 0` | `Passed` | `DOCS_READY` | Readiness only — does not alter credit status |
| Documents | `missingMandatoryDocs.length > 0` | `Conditional` | `DOCS_PENDING` | Appends pending count to remarks; does not alter credit `status` or `eligibleAmount` |

> **Location Matching Detail:** `normalizeLocationToken` lowercases, strips non-alphanumeric characters to spaces, and collapses whitespace. Tokens are split on `,` and `/`. Exact equality is required — e.g., `"Sur"` will NOT match `"Surat"`, and `"Indore"` will NOT match `"India"`.

> **Mandatory City / State Note:** Because `baseMissingInputs` requires City or State from the customer, leaving both blank produces `Insufficient Data` even if a lender is marked `"Pan India"`.

> **Profile Alias Rules (`profileMatchesLender`):**
> - Exact match always passes.
> - `Self-employed Professional` matches lender entries `"Professional"` or `"Self-Employed"`.
> - `Self-employed Business` and `Company / LLP / Partnership` match lender entry `"Self-Employed"`.

---

## 6. Independent Eligibility & EMI Formulas

1. **Calculation ROI (`rateForCalc`)**
   - If `minRate > 0 && maxRate > 0`: `(minRate + maxRate) / 2`
   - Else if `minRate > 0 || maxRate > 0`: `minRate || maxRate`
   - Else: `10.5%` (stored in `assumedRateUsed`, logged in `assumptions[]`, sets `hasMaterialUnverifiedPolicy = true`)

2. **Calculation FOIR (`foirForCalc`)**
   - If `maxFoir > 0`: `maxFoir`
   - Else: `60%` (stored in `assumedFoirUsed`, logged in `assumptions[]`, sets `hasMaterialUnverifiedPolicy = true`)

3. **Eligible Tenure (`tenureEligibleMonths`)**
   - If `requestedMonths > 0`: `eff.maxTenureMonths > 0 ? Math.min(requestedMonths, eff.maxTenureMonths) : requestedMonths`
   - Else: `null` (blank tenure is never replaced with lender max)
   - `calcMonths = tenureEligibleMonths ? Math.max(12, tenureEligibleMonths) : 0`

4. **Calculation A — Income / FOIR Eligibility (`incomeEligibleAmount`)**
   - Uses `calculateEligibility(monthlyIncome, safeExistingEmi, foirForCalc, rateForCalc, calcMonths)` when `incomeProvided && calcMonths > 0`.
   - `safeExistingEmi = existingEmiConfirmed ? Math.max(0, existingEmi) : 0`.
   - Rounded to nearest rupee, floored at `0`.

5. **Calculation B — Property-wise Collateral / LTV Eligibility (`ltvEligibleAmount`)**
   - For each property in `valuedProps` (or `fallbackPropValue` if only `propertyValue` is supplied):
     - Resolves `resolveEffectivePolicy(lender, profile.loanType, prop.type)`.
     - If `maxLtv > 0`: `capAmount = Math.round((prop.value * propPolicy.maxLtv) / 100)`, `state = "Verified"`.
     - Else: marks `ltvAnyUnconfigured = true`, `capAmount = 0`, `state = "To Verify"`.
   - `ltvEligibleAmount` is the sum of configured property caps (or `null` if no property has a configured `maxLtv`).

6. **Calculation C — Ticket Size Cap (`ticketEligibleAmount`)**
   - `eff.maxLoanAmount > 0 ? eff.maxLoanAmount : null`.

7. **Combined Indicative Eligible Amount & Limiting Factor**
   - Collects applicable caps: `Income / FOIR` (when `incomeProvided && calcMonths > 0`), `LTV Cap` (when `ltvEligibleAmount !== null`), and `Max Ticket` (when `ticketEligibleAmount !== null`).
   - `eligibleAmount = min(capCandidates)` (rounded integer, `>= 0`).
   - `limitingFactor` = label of the smallest cap (`"Income / FOIR"`, `"LTV Cap"`, `"Max Ticket"`, or `"Not Assessed"`).

8. **Proposed EMI & Projected FOIR**
   - Basis priority:
     1. If `requestedProvided`: `emiTarget = requestedAmount`, `proposedEmiBasis = "Requested Amount"`
     2. Else if `eligibleAmount > 0`: `emiTarget = eligibleAmount`, `proposedEmiBasis = "Indicative Eligible Amount"`
     3. Else: `proposedEmiBasis = "Not Assessed"`
   - `proposedEmi = Math.round(calculateEMI(emiTarget, rateForCalc, calcMonths).emi)`
   - `projectedFoir = incomeProvided ? Math.round(((safeExistingEmi + proposedEmi) / monthlyIncome) * 1000) / 10 : null`

---

## 7. Document Readiness Mapping (Separate from Credit Status)

The 13 customer-side checkboxes in `LenderMatchingScreen.tsx` are:
`PAN`, `Aadhaar`, `Salary slips`, `Form 16`, `ITR`, `Audited financials`, `GST returns`, `Bank statements`, `Business proof`, `Property title deed`, `Approved plan`, `Property tax receipt`, `Existing loan statement`.

| Condition | Mandatory Docs | Conditional Docs |
|---|---|---|
| Base (all loans) | `PAN`, `Aadhaar`, `Bank statements` | `Existing loan statement` |
| `employmentType === "Salaried"` | `Salary slips`, `Form 16` | — |
| Non-salaried profiles | `ITR`, `Business proof` | `Audited financials`, `GST returns` |
| `SECURED_PROPERTY_PRODUCTS` | `Property title deed` | `Approved plan`, `Property tax receipt` |
| `Balance Transfer / Loan Takeover` | Moves `Existing loan statement` from conditional to mandatory | — |

- `documentReadiness.loginPendingDocs` equals `missingMandatoryDocs`.
- Document readiness is displayed as `available / requiredCount` plus stage summary (`All mapped docs ready`, `Login docs ready · N conditional pending`, or `N mandatory doc(s) pending`).
- Toggling documents updates readiness, `DOCS_READY`/`DOCS_PENDING`, remarks, and CSV — it does **not** change `status`, `score`, or `eligibleAmount`.

---

## 8. 4-Status Precedence & Status-First Ranking

### 8.1 Status Assignment (Strict Precedence)

```ts
let status: MatchStatus = "Basic Match";
if (hardFail) {
  status = "Not Matched";
} else if (missingInputs.length > 0 || hasMaterialUnverifiedPolicy) {
  status = "Insufficient Data";
} else if (hasConditional || toVerifyItems.length > 0) {
  status = "Conditional";
}
```

### 8.2 Strict Status-First Sorting

1. `STATUS_RANK`: `Basic Match (4)` > `Conditional (3)` > `Insufficient Data (2)` > `Not Matched (1)`.
2. Secondary tie-breaker **only within the same status band**:
   - `baseRateForScore = eff.minRate > 0 ? eff.minRate : 12`
   - `rateAdvantage = Math.max(0, 20 - baseRateForScore)`
   - `coverageBonus = requestedProvided && finalEligibleAmount >= requestedAmount ? 5 : 0`
   - `score = round2(rateAdvantage + coverageBonus - softPenalty)`
3. Tertiary tie-breaker: alphabetical `lender.name.localeCompare(...)`.
4. Final `rank` is assigned sequentially (`1..N`) with `rankExplanation`.

---

## 9. Worked Examples

### Example A — Clean Home Loan (`Basic Match`)
- **Customer:** Salaried, requested `₹40,00,000`, tenure `240 mo`, income `₹1,20,000`, existing EMI `₹0` (confirmed), CIBIL `780`, vintage `48 mo`, Ahmedabad / Gujarat, Residential property `₹60,00,000`, all mandatory docs checked.
- **Lender:** Offers Home Loan, accepts Salaried, CIBIL `700+`, min income `₹35,000`, vintage `24 mo`, ROI `8.5%–9.5%`, FOIR `60%`, max LTV `80%`, ticket `₹5L–₹2Cr`, max tenure `300 mo`, coverage `Gujarat`.
- **Checks:** Product, profile, CIBIL, income, vintage, location, tenure, LTV (`₹48L` cap ≥ `₹40L`), ticket, FOIR (`> ₹40L`), docs — all `Passed`.
- **Result:** `Basic Match`, `limitingFactor = "LTV Cap"` (if income cap exceeds `₹48L`) or `"Income / FOIR"`, remarks list the exact evaluated criteria passed.

### Example B — LAP LTV-Only Shortfall (`₹45L` / `₹50L` / `60%` → `Conditional`, NOT FOIR Fail)
- **Customer:** LAP request `₹45,00,000`, Residential property `₹50,00,000`, high income giving `incomeEligibleAmount ≈ ₹1,51,00,000`, existing EMI confirmed, CIBIL `760`, Ahmedabad / Gujarat.
- **Lender:** `maxLtv = 60%` → `ltvEligibleAmount = ₹30,00,000`.
- **Checks:**
  - `Collateral / LTV`: `₹45L > ₹30L` → **`Conditional` (`LTV_CAP_EXCEEDED`)**
  - `FOIR / Income capacity`: `₹1.51Cr >= ₹45L` → **`Passed` (`FOIR_PASS`)**
- **Result:** `status = "Conditional"`, `eligibleAmount = ₹30,00,000`, `limitingFactor = "LTV Cap"`. **Never** reported as a FOIR hard failure.

### Example C — Multi-Property LAP (`Residential + Commercial`)
- **Customer:** Residential `₹40,00,000` + Commercial `₹50,00,000`.
- **Lender:** Residential `maxLtv = 75%` (`₹30,00,000` cap) + Commercial `maxLtv = 60%` (`₹30,00,000` cap).
- **Result:** `ltvEligibleAmount = ₹60,00,000`; table LTV displays `Residential 75% + Commercial 60%`; expandable panel shows each property row with type, value, LTV %, cap amount, and policy source.

### Example D — Missing CIBIL or Unconfirmed Existing EMI (`Insufficient Data`)
- **Customer:** CIBIL blank OR existing EMI blank with *"No existing EMIs"* unchecked.
- **Result:** `missingInputs` lists the exact missing fields; `status = "Insufficient Data"` (never `Basic Match`).

### Example E — Status-First Ranking Prevents Inversion
- **Lender A:** `Conditional` with `-40` exception penalties and `11.5%` ROI.
- **Lender B:** `Not Matched` (product or hard CIBIL fail) with `8.2%` ROI.
- **Result:** Lender A (`STATUS_RANK = 3`) always ranks **above** Lender B (`STATUS_RANK = 1`).

---

## 10. UI Audit Breakdown & 23-Column CSV Export

### 10.1 Expandable Per-Lender Audit Panel
Clicking the row chevron expands:
- 6-card cap & EMI grid: `Income / FOIR Cap`, `Collateral LTV Cap`, `Max Ticket Cap`, `Eligible Tenure`, `Available EMI`, `EMI Basis`
- `Property-Wise Collateral / LTV Breakdown` table (when properties exist)
- `Criterion-by-Criterion Evaluation` list with outcome badge per check
- `Document Readiness` summary (Available, Missing mandatory, Missing conditional)
- `Ranking, Assumptions & Gaps` (`Rank #N` explanation, `Assumptions`, `To Verify`)

### 10.2 CSV Export Columns (23 Columns)
1. `Rank`
2. `Lender`
3. `Match Status`
4. `Limiting Factor`
5. `Income Eligible`
6. `LTV Cap`
7. `Max Ticket Cap`
8. `Tenure Eligible (mo)`
9. `Final Indicative Eligible`
10. `Proposed EMI`
11. `EMI Basis`
12. `Projected FOIR %`
13. `ROI Band`
14. `ROI State`
15. `LTV Band`
16. `FOIR Band`
17. `Docs Ready`
18. `Missing Mandatory Docs`
19. `Reason Codes`
20. `Missing Inputs`
21. `To Verify`
22. `Assumptions`
23. `Remarks`

---

## 11. QA & Acceptance Test Matrix (QA-01 to QA-20)

| ID | Scenario | Expected Behavior in Revised Engine | Status |
|---|---|---|---|
| QA-01 | Missing CIBIL on customer | `cibilProvided = false`; `missingInputs` includes CIBIL; status = `Insufficient Data` (never `Basic Match`). | Covered |
| QA-02 | Missing monthly income | `monthlyIncomeProvided = false`; `incomeEligibleAmount = 0`; status = `Insufficient Data`. | Covered |
| QA-03 | Existing EMI blank & unconfirmed | `existingEmiConfirmed = false`; flagged in `missingInputs`; requires amount or explicit `₹0` checkbox. | Covered |
| QA-04 | LTV-only shortfall > 25% | `FOIR_PASS` + `LTV_CAP_EXCEEDED` (`Conditional`); reason cites LTV cap, never FOIR failure. | Covered |
| QA-05 | FOIR-only shortfall > 25% | `LTV_PASS` + `FOIR_SHORTFALL_MAJOR` (`Failed` → `Not Matched`); reason cites income/FOIR shortfall. | Covered |
| QA-06 | Both FOIR and LTV shortfall | Both caps calculated and displayed independently in checks, breakdown grid, and CSV. | Covered |
| QA-07 | Ranking inversion check | `STATUS_RANK` sorts `Basic Match` > `Conditional` > `Insufficient Data` > `Not Matched` before `score`. | Covered |
| QA-08 | Missing max FOIR on lender | `foirState = "To Verify"`, `assumedFoirUsed = 60` logged in `assumptions[]`, status = `Insufficient Data`. | Covered |
| QA-09 | Missing ROI on lender | `rateState = "To Verify"`, `assumedRateUsed = 10.5` logged in `assumptions[]`, status = `Insufficient Data`. | Covered |
| QA-10 | Missing CIBIL policy on lender | Check outcome = `Not Configured` (`CIBIL_POLICY_TO_VERIFY`); added to `toVerifyItems[]`; never claims CIBIL passed. | Covered |
| QA-11 | Documents differ | Readiness counts, missing lists, `DOCS_READY`/`DOCS_PENDING`, remarks, and CSV change; credit status & `eligibleAmount` stay unchanged. | Covered |
| QA-12 | Product override | `resolveEffectivePolicy` resolves product-level ROI, FOIR, LTV, CIBIL, income, ticket, tenure, vintage, and employment types. | Covered |
| QA-13 | Multi-property collateral | `propertyBreakdowns[]` sums per-property caps; combined LTV text matches calculated total. | Covered |
| QA-14 | Tenure configured in years only | Normalized once to `maxTenureYears * 12` months for calc, warning (`TENURE_CAPPED`), EMI, and display. | Covered |
| QA-15 | Vintage requirement | UI supplies `vintageMonths` + `vintageProvided`; triggers `VINTAGE_NOT_PROVIDED`, `VINTAGE_BELOW_NORM`, or `VINTAGE_PASS`. | Covered |
| QA-16 | Location false positive | Exact normalized token matching prevents partial substring false positives; non-matches become `To Verify`. | Covered |
| QA-17 | `minLtv` semantics | Documented and surfaced as display-only floor; `maxLtv` is the enforced cap; `minLtv` alone yields `Indicative`. | Covered |
| QA-18 | Default positive remark | Remarks derive strictly from evaluated `checks[]`; skipped/unconfigured checks are never reported as passed. | Covered |
| QA-19 | CSV consistency | 23-column CSV mirrors exact on-screen rank, status, independent caps, EMI basis, doc counts, codes, gaps, and assumptions. | Covered |
| QA-20 | Inactive lender (`active = false`) | Filtered out at the start of `evaluateLenders` before evaluation and ranking. | Covered |

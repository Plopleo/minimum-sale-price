# Minimum Sale Price - French Real Estate Break-Even Calculator

A Next.js tool that calculates the **minimum sale price** at which a French property owner breaks even, accounting for all costs incurred during the purchase and ownership period.

## What it does

Given your purchase parameters, it computes the lowest price you can sell for without losing money:

```
Min sale price = (down payment + notary fees + total loan amounts + interest paid) / (1 - agent fee rate)
```

The result panel shows a breakdown of how the sale proceeds are split between:
- **Remaining mortgage** (capital restant dû) - what goes back to the bank
- **Agent fees** (commission d'agence)
- **Net recovered** - what you actually pocket

## Inputs

**At purchase**
- Down payment (apport initial)
- Notary fees (frais de notaire) - with a toggle for whether they were funded from the down payment or separately

**Loans** - supports multiple loans simultaneously, each with:
- Amount borrowed
- Duration (years)
- Annual interest rate

**At sale**
- Years owned
- Real estate agent fee rate (%)

## Tech stack

- [Next.js](https://nextjs.org) (App Router)
- Tailwind CSS
- Inputs persisted to `localStorage`

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

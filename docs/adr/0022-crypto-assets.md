# 22. Crypto Assets

Date: 2026-12-04

## Status

```
UI:      Complete
API:     Integrated against the documented contract (not yet verified against a live backend)
```

## Purpose

Lets an admin control which crypto assets (one token on one blockchain) customers are offered:
activate or deactivate an asset, choose which assets every new customer gets a wallet for
("Create at sign-up"), and pull new tokens in from the custody provider (Blockradar).

## Routes

| Route | Page |
|-------|------|
| `/asset-management/crypto` | Crypto Assets list |
| `/asset-management/crypto/[assetId]` | Same list with the asset detail drawer open (deep-linkable) |

Reached from Asset Management → System Assets Portfolio → **Crypto** card → **View Assets**
(the card is matched by asset class name `crypto`).

The screen is rendered by `crypto/layout.tsx`, and both child pages return `null`. The list stays
mounted while the drawer opens and closes, and the drawer reads `assetId` from the route params.
Filters (`q`, `blockchain`, `status`, `autoCreate`) live in the URL and carry over when the drawer
opens or closes.

## API

| Operation | Method | Endpoint |
|-----------|--------|----------|
| List + summary | GET | `/v1/crypto-assets?q=&blockchain=&status=&autoCreate=` |
| Detail | GET | `/v1/crypto-assets/:assetId` |
| Activate / deactivate | PATCH | `/v1/crypto-assets/:assetId/status` |
| Create at sign-up | PATCH | `/v1/crypto-assets/:assetId/auto-create` |
| Sync from provider | POST | `/v1/crypto-assets/sync` |

Layers follow ADR 0004: `services/route|client|queries|functions/crypto-asset.*`,
`types/crypto-asset.type.ts`, and `keyFactory.cryptoAssets`.

## Decisions

- **Two list queries.** An unfiltered query feeds the summary tiles and the blockchain filter
  options, and tells "no assets at all" apart from "no matches". The filtered query feeds the
  table. With no filters set, both share one cache entry.
- **The auto-create toggle is optimistic.** This departs from ADR 0002's "no optimistic updates".
  The spec asks for it, and a toggle that lags behind the click feels broken. All cached lists and
  the detail are patched, then restored on error. Every mutation refetches `cryptoAssets.all`
  afterwards.
- **Activation is not offered when it would fail.** The client blocks it when the provider is
  unreachable, doesn't list the token, or has it disabled. A 422 is still shown inline in the
  modal in case the client's view is stale.
- **Mutation errors are both toasted and returned** so modals can show the server message inline.
- **Nested dialogs.** The Activate/Deactivate modal is rendered inside whichever dialog opened it
  (the drawer or the sync result). Base UI then treats it as nested, so focus returns to the
  dialog underneath.

## Permissions

`viewportfolio` to view. `approveportfolio` to sync, activate, deactivate and change auto-create.
Without it, action buttons are hidden and toggles are read-only. As elsewhere (`util/permission.ts`),
sessions with no stored permission list are treated as allowed, and the backend's 403 is the
authority.

## Out of scope

The customer app's handling of `assetActive: false` wallets ("No longer supported", withdraw only)
and `GET /v1/crypto-assets/supported` belong to the customer app. The back office doesn't render
customer crypto wallets today.

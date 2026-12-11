# Implementation Plan: Pasarela de pago de prueba

**Branch**: `006-pasarela-pago` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

## Summary

Reemplazar la tarjeta de prueba del checkout y de la reparación (HU-16, HU-67) por un diálogo «Pago seguro» con verificación, cuotas, Yape y comprobante (HU-70 a HU-76).

## Technical Context

TypeScript estricto; React + Vite; Hono en Cloudflare Workers; Drizzle + postgres.js sobre PostgreSQL (Neon con Hyperdrive); Vitest y Playwright. Sin dependencias nuevas.

## Constitution Check

| Principio | Cumplimiento |
|---|---|
| I y III | Sin dependencias ni funciones fuera de HU-70 a HU-76 |
| V y XII | Solo marca y 4 dígitos; CVV, número y documento no se guardan ni se registran |
| VI | Prueba antes del código en cada historia |
| VII | Pedido, pago, stock, cupón, número de operación y verificación en una transacción |
| IX y X | Teclado, foco, errores por campo, claro y oscuro |
| XI | Cada tarea y prueba nombra su HU |

Sin violaciones en los principios.

Puerta 6 (extremo a extremo): por decisión del responsable del proyecto, antes de fusionar esta feature se ejecutan sus pruebas de navegador y la batería completa corre una sola vez al integrar las features pendientes, además de la ejecución automática en cada subida a `main`.

## Project Structure

```text
src/shared/gateway.ts                    marcas, tarjetas de prueba, cuotas y validación (web y servidor)
src/worker/services/gateway.ts           interfaz PaymentGateway y pasarela de prueba
src/worker/services/payment-intents.ts   crear, verificar y consumir la verificación
src/worker/routes/payments.ts            POST /api/payments/card
src/web/components/SecurePayment.tsx     diálogo «Pago seguro»
drizzle/0007_pasarela_pago.sql
```

Se retiran `src/worker/services/payments.ts` y su prueba unitaria.

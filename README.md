# 17. WeddingPlan — Online Wedding Card (WeddingPlan — Thiệp Cưới Online)

> **Category:** Web · Running · **Languages:** `TypeScript (Next.js 15)`, `HTML / Tailwind` · **Runtime:** Docker · Next.js · Cloudflare Tunnel

## Overview
- **EN:** WeddingPlan is a production Next.js 15 + React 19 + Tailwind CSS 4 platform enabling couples to publish personalized wedding websites in minutes, hosted on Docker + Cloudflare Tunnel.
- **VI:** WeddingPlan là nền tảng web tạo thiệp cưới trực tuyến xây dựng bằng Next.js 15, React 19, TypeScript và Tailwind CSS 4, chạy production trong Docker container phía sau Cloudflare Tunnel.

## Preview

![WeddingPlan — Online Wedding Card](../../assets/miwedi-wedding.png)

## Architecture & Execution Flow

```mermaid
flowchart LR
    A["Couple / Guest"] <-->|"Next.js 15 App"| B["Wedding Card & RSVP / QR"]
    C["Admin CMS"] <-->|"Manage Themes & Cards"| D["Backend Database"]
    B <--> D
```

## Key Features & Modules
### English
- Template gallery with 87+ pastel wedding invitation designs and rapid 2-minute builder.
- Includes background music, guest RSVP form, wishes wall, and QR gift codes.
- Admin CMS managing themes, announcements, templates, and user cards.

### Tiếng Việt
- Kho 87+ mẫu thiệp cưới pastel tinh tế, hỗ trợ tạo và xem trước thiệp trong 2 phút.
- Tích hợp nhạc nền, form xác nhận tham dự (RSVP), lời chúc và mã QR mừng cưới.
- Trang Admin CMS quản trị giao diện, danh sách thiệp, thông báo và cấu hình hệ thống.

## Tech Stack
`Next.js 15`, `React 19`, `TypeScript`, `Docker`

---
*Part of [Trương Quốc Phong's IT & Automation Portfolio](../../README.md).*

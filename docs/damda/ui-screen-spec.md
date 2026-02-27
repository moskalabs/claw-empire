# DAMDA UI Screen Specification
> .pen 디자인 파일 기반 화면별 UI 스펙 정리
> 작성: 연주 (디자인팀 시니어) | 2026-02-27

---

## Design System Overview

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| **Primary Blue** | `#155dfc` | Active nav icon/text, primary actions |
| **Primary Blue Light** | `#eff6ff` | Active nav bg, info card bg |
| **Primary Blue Border** | `#bedbff` | Summary card border |
| **Dark** | `#030213` | Primary button bg |
| **Text Primary** | `#101828` | Page headings (H1, H2) |
| **Text Body** | `#0a0a0a` | Card titles, body text |
| **Text Secondary** | `#4a5565` | Subtitles, descriptions, inactive nav |
| **Text Muted** | `#6a7282` | Tertiary text |
| **Text Placeholder** | `#99a1af` | Empty state text |
| **BG Page** | `#f9fafb` | Main content area background |
| **BG Card** | `#ffffff` | Cards, header, navigation |
| **BG Tab** | `#ececf0` | Tab list background |
| **BG Tab Active** | `#ffffff` | Selected tab |
| **Border Default** | `#e5e7eb` | Header/nav top border |
| **Border Card** | `rgba(0,0,0,0.1)` | Card shadow-like border |
| **Success Green** | `#00c950` / `#10b981` | Positive values, growth indicators |
| **Success BG** | `#f0fdf4` | Goal achieved card bg |
| **Success Border** | `#b9f8cf` | Goal card border |
| **Error Red** | `#ef4444` | Negative values, alerts |
| **Chart Blue** | `#3b82f6` | Chart data series |
| **Chart Purple** | `#8b5cf6` | Chart data series |
| **Chart Pink** | `#ec4899` | Chart data series |
| **Chart Amber** | `#f59e0b` | Chart data series |

### Typography

| Style | Font | Size | Weight | Line Height | Usage |
|-------|------|------|--------|-------------|-------|
| **H1** | Arimo | 24px | 700 | 1.33 | Page titles in header |
| **H2** | Arimo | 24px | 700 | 1.33 | Section headings |
| **H4** | Arimo | 16px | normal | 1.5 | Card section titles |
| **Body** | Arimo | 16px | normal | 1.5 | General body text |
| **Body SM** | Arimo | 14px | normal | 1.43 | Descriptions, tab labels, button text |
| **Caption** | Arimo | 12px | normal | 1.33 | Nav labels, small text |
| **Chart Label** | Arimo | ~12px | normal | 1.33 | Chart axis labels |
| **Accent** | Inter | - | - | - | Secondary font (limited use) |

### Spacing & Layout

| Property | Value |
|----------|-------|
| **Content Width** | 1248px (centered in viewport) |
| **Content Padding** | Horizontal centering with ~414px side margins |
| **Card Corner Radius** | 14px |
| **Button Corner Radius** | 8px |
| **Nav Button Radius** | 10px |
| **Tab Corner Radius** | 14px |
| **Card Gap** | 24px |
| **Section Gap** | 24px |
| **Inner Padding** | 24px |
| **Card Border** | 0.67px `rgba(0,0,0,0.1)` |

### Component Tokens

| Component | Height | Properties |
|-----------|--------|------------|
| **Header** | 85px | White bg, bottom border `#e5e7eb` |
| **Bottom Nav** | 85px | White bg, top border `#e5e7eb` |
| **Nav Button (Active)** | 60px | `#eff6ff` bg, `#155dfc` icon+text, radius 10 |
| **Nav Button (Inactive)** | 60px | Transparent bg, `#4a5565` icon+text, radius 10 |
| **Primary Button** | 36px | `#030213` bg, white text, radius 8 |
| **Outline Button** | 36px | White bg, `rgba(0,0,0,0.1)` border, radius 8 |
| **Tab List** | 36px | `#ececf0` bg, radius 14 |
| **Tab Active** | 29px | `#ffffff` bg, radius 14 |
| **Progress Bar** | 8px | `rgba(3,2,19,0.2)` track, colored fill, pill radius |
| **Metric Card** | 189px | White bg, radius 14, card border |

---

## Screen Inventory

| # | Screen ID | Screen Name | Nav Active | Tabs |
|---|-----------|-------------|------------|------|
| 1 | `otUqK` | 대시보드 (Dashboard) | 대시보드 | - |
| 2 | `cs91j` | 재무 데이터 입력 - 이번 달 실적 | 입력 | 이번 달 실적 / 목표 설정 |
| 3 | `vK4jo` | 재무 데이터 입력 - 목표 설정 | 입력 | 이번 달 실적 / 목표 설정 |
| 4 | `hSH7n` | 재무 리포트 - 손익계산서 | 리포트 | 손익계산서 / 비용 분석 / 전월 대비 |
| 5 | `9mU6Z` | 재무 리포트 - 비용 분석 | 리포트 | 손익계산서 / 비용 분석 / 전월 대비 |
| 6 | `FVjAr` | 재무 리포트 - 전월 대비 | 리포트 | 손익계산서 / 비용 분석 / 전월 대비 |
| 7 | `GhzOs` | 설정 (Placeholder) | 설정 | - |

---

## Screen Details

### 1. 대시보드 (Dashboard)

**구조**: Header > Main Content > Bottom Nav

#### Header
- 좌: 페이지 타이틀 (H1) + 부제목
- 우: 기간 표시 + 알림 아이콘

#### Main Content (`gVn7n`)
```
[Metric Card x4] ← 가로 배치, 각 300px
  └ Card Header: 지표명 + 더보기 아이콘
  └ Card Body: 금액(H2), 변화율 텍스트, Progress Bar

[Chart Row x2] ← 612px 씩 2컬럼
  └ 좌: 비용 구조 차트 (empty state: "비용 데이터를 입력하면 차트가 표시됩니다")
  └ 우: 월별 추이 Line Chart

[재무 현황 분석 Card] ← full width
  └ Blue info box (radius 10, bg #eff6ff)
  └ 아이콘 + AI 분석 요약 텍스트 2줄
```

#### Metric Cards (4개)
| 순서 | 추정 항목 | Progress Bar |
|------|-----------|-------------|
| 1 | 총 잔액 / 매출 | 있음 (colored fill) |
| 2 | 이번달 매출 | 있음 (colored fill) |
| 3 | 이번달 비용 | 있음 (gray `#f3f4f6` empty) |
| 4 | 영업이익 | 있음 (colored fill) |

#### Bottom Navigation
4개 탭: **대시보드**(active) / 입력 / 리포트 / 설정
- Active: `#eff6ff` bg + `#155dfc` 아이콘&텍스트
- Inactive: 투명 bg + `#4a5565` 아이콘&텍스트

---

### 2. 재무 데이터 입력 - 이번 달 실적

**구조**: Header > Title Bar > Tab List > Tab Panel > Bottom Nav

#### Title Bar (`Fo0J0`)
- 좌: "재무 데이터 입력" (H2, `#101828`) + "이번 달 매출과 비용을 입력하세요" (14px, `#4a5565`)
- 우: [저장] 버튼 (Primary, `#030213` bg, white text, 76px wide)

#### Tab List (`vYa0k`)
- 2탭: **이번 달 실적**(active) / 목표 설정
- `#ececf0` bg, active tab `#ffffff`, radius 14

#### Tab Panel - 이번 달 실적 (`ZIUPM`)
```
[매출 섹션 Card] ← height 177px
  └ Header row (70px): 섹션 제목
  └ Content: 매출액, 기타수입 입력 rows (gap 8px)

[비용 섹션 Card] ← height 593px
  └ Header row (70px): 섹션 제목
  └ Content: 계정과목별 비용 행 (인건비, 임대료, 운영비, 마케팅비, 세금, 금융비용)
  └ 각 행: 카테고리 | 세부항목 | 금액 (16px gap)

[요약 Card] ← height 244px, bg #eff6ff, border #bedbff
  └ Header row (50px): 섹션 제목
  └ Content: 영업이익, 영업이익률, 전월 대비 (12px gap)
```

---

### 3. 재무 데이터 입력 - 목표 설정

**구조**: 입력 화면과 동일한 레이아웃, "목표 설정" 탭 활성

#### Tab Panel - 목표 설정 (`IzXVe`)
```
[목표 설정 Card] ← height 447px
  └ Header row (70px): 섹션 제목
  └ Content: 월 매출 목표, 월 비용 한도, 영업이익률 목표, 현금보유 목표

[달성 현황 Card] ← height 215px, bg #f0fdf4, border #b9f8cf
  └ Header row (46px): 섹션 제목
  └ Content: 목표 대비 달성률 (8px gap, 144px content)
```

---

### 4. 재무 리포트 - 손익계산서

**구조**: Header > Title Bar > Tab List > Tab Panel > Bottom Nav

#### Title Bar (`Uct9m`)
- 좌: "재무 리포트" (H2) + "손익계산서 및 재무 분석" (14px)
- 우: [엑셀 다운로드] 버튼 (Outline, icon + text, 138px)

#### Tab List (`4bvVK`)
- 3탭: **손익계산서**(active) / 비용 분석 / 전월 대비
- 각 414px 너비 균등 분배

#### Tab Panel - 손익계산서 (`AoUPe`)
```
[손익계산서 Card] ← fill height
  └ Header (70px): 제목 + 기간 텍스트
  └ Table Header Row (53px): 항목 | 금액 (border bottom)
  └ Table Body (329px): 계정과목별 행
    - 매출액, 매출원가, 매출총이익
    - 판매관리비 (인건비, 임대료, 운영비, 마케팅비 등)
    - 영업이익
  └ Summary Row (100px): bg #eff6ff, 영업이익 강조
  └ Footer (96px): 추가 요약 정보
```

---

### 5. 재무 리포트 - 비용 분석

#### Tab Panel - 비용 분석 (`lbwUH`)
```
[비용 분석 Card] ← height 504px
  └ Header (70px): 제목 + 기간
  └ Content: 카테고리별 비용 분석 (차트 or 테이블)
  └ 384px content area (gap 24px)

[분석 요약 Card] ← height 183px
  └ Header (46px): 섹션 제목
  └ Content (88px): 주요 인사이트 텍스트
```

---

### 6. 재무 리포트 - 전월 대비

#### Tab Panel - 전월 대비 (`ywcnk`)
```
[Bar Chart Card] ← height 419px
  └ Header (70px): 제목 + 기간
  └ BarChart (300px): 전월 vs 당월 비교 막대 차트

[Metric Cards Row] ← 3컬럼, 각 405px, height 171px
  └ Card 1: 매출 변화
  └ Card 2: 비용 변화
  └ Card 3: 이익 변화

[비교 테이블 Card] ← height 183px
  └ Header (46px): 섹션 제목
  └ Content (88px): 상세 비교 데이터
```

---

### 7. 설정 (Placeholder)

**구조**: Header > Main Content > Bottom Nav

#### Main Content (`ayFMq`)
- "설정" (H2, 24px, bold)
- "설정 기능은 곧 추가됩니다." (16px, `#4a5565`)
- padding: 24px

---

## Global Layout Pattern

모든 화면 공통 구조:

```
┌─────────────────────────────────────────┐
│  Header (85px)                          │
│  ┌─────────────────────────────────┐    │
│  │  Title + Actions                │    │
│  └─────────────────────────────────┘    │
│  BG: #ffffff, border-bottom: #e5e7eb    │
├─────────────────────────────────────────┤
│  Main Content Area                      │
│  BG: #f9fafb                            │
│  ┌─────────────────────────────────┐    │
│  │  Content (1248px centered)      │    │
│  │  margin-top: 109px              │    │
│  │  gap: 24px                      │    │
│  └─────────────────────────────────┘    │
├─────────────────────────────────────────┤
│  Bottom Navigation (85px)               │
│  BG: #ffffff, border-top: #e5e7eb       │
│  ┌────┬────┬────┬────┐                  │
│  │대시│입력│리포│설정│  4-tab, centered  │
│  │보드│    │트  │    │                   │
│  └────┴────┴────┴────┘                  │
└─────────────────────────────────────────┘
```

---

## Implementation Notes for Frontend

### Card Component
- `border-radius: 14px`
- `border: 0.67px solid rgba(0,0,0,0.1)`
- `background: #ffffff`
- Vertical layout with gap 24px

### Tab Component
- Container: `background: #ececf0`, `border-radius: 14px`, height 36px
- Active Tab: `background: #ffffff`, `border-radius: 14px`, height 29px
- Text: 14px Arimo, `#0a0a0a`

### Summary/Highlight Card
- Info (Blue): `bg: #eff6ff`, `border: #bedbff`
- Success (Green): `bg: #f0fdf4`, `border: #b9f8cf`

### Button Variants
| Variant | BG | Text | Border | Height |
|---------|-----|------|--------|--------|
| Primary | `#030213` | `#ffffff` | none | 36px |
| Outline | `#ffffff` | `#0a0a0a` | `rgba(0,0,0,0.1)` | 36px |

---

*Source: `pencil-DamdaFrist.pen` (7 frames analyzed)*
*최종 업데이트: 2026-02-27*

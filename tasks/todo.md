# QA 검증 리포트: CEO 지시 반영 여부 점검

**검증 대상**: `ops/` 설정 파일 6종 (branch: climpire/fa23846d)
**검증 기준**: CEO 지시 — "예산 적어도 OK, 지원자 많이 몰린 건 거르고, 최신 위주, 10명 이내일 때 지원"
**검증일**: 2026-02-27
**검증자**: Hawk (품질관리팀)

---

## CEO 지시 요약

| # | 지시 내용 | 반영 상태 |
|---|----------|-----------|
| 1 | 예산 적어도 괜찮다 | ✅ 반영됨 (minBudget 200~500만 수준) |
| 2 | 지원자 많이 몰린 건 거르기 | ❌ **미반영 — CRITICAL** |
| 3 | 최신 위주로 | ⚠️ 부분 반영 (maxDaysSincePosted=7 있으나 가중치 낮음) |
| 4 | 10명 이내 지원 시 우리가 지원 | ❌ **미반영 — CRITICAL** |

---

## CRITICAL 결함 (즉시 수정 필요)

### C-1. 지원자 수 필터링 기준 누락

**파일**: `ops/filtering-criteria.json`
**현재 상태**: `globalCriteria`에 `maxApplicants` 필드 없음
**CEO 지시**: "지원자가 너무 많이 몰린거는 거르고... 아직 10명 이내로 지원했을때"

**수정 필요**:
```json
// globalCriteria에 추가
"maxApplicantCount": 10
```

### C-2. 플랫폼 크롤링 필드에 지원자 수 없음

**파일**: `ops/platform-config.json`
**현재 상태**: 모든 플랫폼의 `fields` 맵에 `applicantCount` 없음
**영향**: 지원자 수를 수집하지 않으면 C-1 필터를 적용할 수 없음

**수정 필요**:
```json
// 각 플랫폼 fields에 추가
"applicantCount": true
```

위시켓은 프로젝트 상세 페이지에서 지원자 수 표시됨.
프리모아/크몽은 플랫폼별 확인 필요 — 표시하지 않는 경우 대안 로직 필요.

### C-3. 샘플 데이터에 지원자 수 필드 없음

**파일**: `ops/sample-projects.json`
**현재 상태**: 프로젝트 스키마에 `applicantCount` 미포함
**영향**: 필터 테스트/검증 불가

**수정 필요**: 각 샘플 프로젝트에 `"applicantCount": N` 추가

### C-4. 점수 산출에 지원자 수 가중치 없음

**파일**: `ops/filtering-criteria.json` → `scoringWeights`
**현재 상태**:
```json
{
  "budgetMatch": 0.25,
  "techStackMatch": 0.30,
  "durationFit": 0.15,
  "recency": 0.15,
  "categoryRelevance": 0.15
}
```
합계: 1.00 — 지원자 수 경쟁도(competitionLevel) 가중치 0

**수정 필요**: `competitionLevel` 가중치 추가하고 전체 재조정. 예:
```json
{
  "budgetMatch": 0.20,
  "techStackMatch": 0.25,
  "durationFit": 0.10,
  "recency": 0.20,
  "categoryRelevance": 0.10,
  "competitionLevel": 0.15
}
```

---

## HIGH 결함

### H-1. 최신 위주 가중치 부족

**파일**: `ops/filtering-criteria.json` → `scoringWeights.recency`
**현재 상태**: `recency: 0.15` (전체 15%)
**CEO 지시**: "최신 위주로" — 최신성을 강조하고 있으나 가중치가 budget(0.25)이나 techStack(0.30)보다 낮음

**권장**: recency 가중치를 0.20 이상으로 상향

### H-2. 정렬 기준 불명확

**파일**: `ops/platform-config.json`
**현재 상태**:
- 위시켓: `order_by: "submit"` — "최신순"인지 "지원순"인지 모호
- 프리모아: `sort: "latest"` — OK
- 크몽: `sort: "latest"` — OK

**수정 필요**: 위시켓 `order_by` 값이 정확히 "최신등록순"을 의미하는지 검증. 위시켓 실제 파라미터 확인 후 명시적 코멘트 추가.

---

## MEDIUM 결함 (경고만, 코드 수정 불요)

### M-1. 지원자 수 비공개 플랫폼 대응 전략 부재

프리모아·크몽이 지원자 수를 공개하지 않는 경우 대안 로직(예: 등록일 기준 추정, 모집 마감 임박 여부 등) 정의가 필요함.

### M-2. 자동지원 시 경쟁도 검증 미포함

`application-pipeline.json`의 `scored → auto_apply_or_review` 전환 시 점수만 확인. 지원자 수가 10명 초과인 경우 점수와 무관하게 **hard reject** 해야 한다는 로직이 파이프라인에 없음.

### M-3. 크롤 스케줄 빈도

하루 3회 크롤링(09/14/19시)은 합리적이나, "최신 위주 + 10명 이내" 조건을 고려하면 초기에는 더 잦은 크롤링(예: 2시간 간격)이 경쟁력 확보에 유리할 수 있음.

---

## 검증 요약

| 등급 | 건수 | 조치 |
|------|------|------|
| CRITICAL | 4건 | 즉시 수정 필요 |
| HIGH | 2건 | 즉시 수정 필요 |
| MEDIUM | 3건 | 경고 보고 (수정 불요) |

**결론**: CEO 핵심 지시인 "지원자 10명 이내 필터링"이 설정 파일 전반에 **완전 누락**됨. 크롤러 필드, 필터링 기준, 점수 가중치, 파이프라인 로직, 샘플 데이터 모두에서 `applicantCount` 관련 처리가 없음. **이 상태로 가동하면 CEO 지시와 다른 결과가 나옴.**

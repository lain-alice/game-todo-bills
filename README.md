# 덕질 수첩

가챠 게임 숙제, 덕질 일정, 덕질 비용을 한곳에서 관리하는 앱입니다.

- **오늘**: 일일·주간·월간·N일마다·기간 이벤트 할 일을 체크합니다. 게임마다 초기화 시각이 다르고, 일일 숙제를 다 한 날에는 도장이 찍힙니다.
- **일정**: 픽업, 티켓팅, 행사, 생일을 달력과 D-day로 봅니다.
- **가계부**: 과금, 굿즈, 행사 비용을 기록하고 월 예산과 비교합니다. 외화와 정기 결제도 다룹니다.
- **게임**: 게임과 할 일을 관리하고, 기록을 백업합니다.

| 역할 | 사용한 것 |
|---|---|
| 화면 | Vite, React 19, TypeScript |
| 디자인 | CSS 한 파일 (`src/styles.css`), 밝은 화면과 어두운 화면 지원 |
| 데이터베이스와 로그인 | Supabase (Postgres, Auth). **monthly-bills와 같은 프로젝트** |
| 값 검사 | zod (백업 파일을 읽을 때) |

서버 코드는 없습니다. 브라우저가 Supabase에 직접 요청하고, DB의 RLS(행 단위 보안) 규칙이 내 데이터만 읽고 쓰게 합니다.

## 코드 읽는 순서

1. **`supabase/migrations/`** 어떤 데이터를 저장하는지
2. **`src/lib/tasks.ts`** 핵심 계산. 초기화, 완료 여부, 도장. 예시는 `tasks.test.ts`에 있습니다.
3. **`src/hooks/useHobbyData.ts`** 데이터를 읽고, 바꾸고, 저장에 실패하면 되돌립니다.
4. **`src/App.tsx`** 로그인 여부와 화면 고르기
5. **`src/screens/TodayScreen.tsx`** 첫 화면

```
src/
  App.tsx, AppContext.ts   앱의 틀과 모든 화면이 함께 쓰는 값
  screens/                 화면 5개 (오늘, 일정, 가계부, 게임, 로그인)
  dialogs/                 추가·수정 입력 창
  components/              화면 조각
  hooks/                   데이터, 로그인, 현재 시각, 화면 주소
  lib/                     계산과 Supabase 연결
    tasks.ts               숙제 계산 (순수 함수)
    schedules.ts           일정 계산 (순수 함수)
    money.ts, dates.ts     금액과 날짜 계산 (순수 함수)
    api.ts                 Supabase와 주고받기
    backup.ts              백업 파일 읽고 쓰기
```

## 완료 여부는 저장하지 않습니다

`hobby_task_logs`에는 "어느 기간에 몇 번 했는지"만 저장합니다.

```
주간 보스 (매주 3회)  →  기간 w2026-12-21, 횟수 2  →  화면에서 2/3으로 계산
```

월요일 5시가 지나면 기간 이름이 `w2026-12-28`로 바뀌고, 그 기간의 기록은 아직 없으니 체크가 저절로 풀립니다.
초기화를 위해 따로 실행되는 작업이 없습니다. 시각은 기기의 시간대를 따릅니다.

## 체크를 누르면 일어나는 일

```
도장 클릭 (components/TaskRow.tsx)
  → actions.setLogs (hooks/useHobbyData.ts)
      1. 화면을 먼저 바꾼다 (낙관적 업데이트)
      2. 저장을 줄 세워 하나씩 보낸다 (lib/api.ts → Supabase)
      3. 실패하면 안내하고, 서버의 데이터를 다시 읽어 화면을 되돌린다
```

## 내 컴퓨터에서 실행하기

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # 값 채우기 (Supabase 대시보드 → Project Settings → API Keys)
npm run dev                  # http://localhost:5173
```

| 명령어 | 하는 일 |
|---|---|
| `npm test` | 계산과 백업 테스트 |
| `npm run lint` / `npm run typecheck` | 코드 검사 |
| `npm run build` | 배포용 파일 만들기 (`dist/`) |

## monthly-bills와 함께 쓰는 DB

- 로그인 계정이 같습니다. monthly-bills에서 가입했다면 그대로 로그인하면 됩니다.
- 이 앱의 테이블은 모두 `hobby_`로 시작합니다. monthly-bills의 `bills`, `payments`는 읽지도 쓰지도 않습니다.
- 두 저장소가 DB 하나를 나눠 쓰므로 `supabase db push`는 "모르는 마이그레이션이 있다"며 멈출 수 있습니다.
  `migration repair`로 기록을 지우지 말고, 새 마이그레이션은 Supabase SQL Editor에서 실행한 뒤 파일로 남기세요.

## 배포 설정

- 환경변수는 `.env.example`의 두 값입니다. `secret` 키는 브라우저에 공개되므로 절대 넣지 않습니다.
- Supabase → Authentication → URL Configuration의 Redirect URLs에 이 앱의 주소(`http://localhost:5173/**`와 배포 주소)를 추가합니다.
  빠뜨리면 가입 확인과 비밀번호 재설정 메일의 링크가 monthly-bills로 갑니다. 로그인만 할 때는 필요 없습니다.

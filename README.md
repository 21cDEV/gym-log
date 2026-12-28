# TRAINING DASHBOARD

기록은 최소한으로 탭하고, 점진적 과부하는 한눈에 보는 개인용 운동 기록 PWA.
모든 데이터는 기기의 브라우저(IndexedDB)에만 저장됩니다. 서버, 계정, 외부 전송은 없습니다.

## 실행

```bash
npm install
npm run dev        # = vite --host → http://localhost:5173 (+ 같은 Wi-Fi용 Network 주소 출력)
npm test           # Vitest 단위 테스트 (src/lib/overload.test.ts)
npm run build      # 타입 체크 + 프로덕션 빌드 → dist/
npm run preview    # 빌드 결과 미리보기 → http://localhost:4173/gym-log/
```

## 바로 쓰기 (배포 주소)

**https://sweat7777-prog.github.io/gym-log/**

HTTPS로 배포되어 있어 홈 화면에 설치하면 오프라인에서도 동작합니다(서비스 워커가 앱 파일을 캐시).

### 폰에 설치
- **iPhone (Safari 필수)**: 위 주소 접속 → 하단 공유 버튼(□↑) → “홈 화면에 추가” → 추가.
- **Android (Chrome)**: 위 주소 접속 → 주소창의 설치 아이콘 또는 메뉴(⋮) → “앱 설치”/“홈 화면에 추가”.
- 설치 후 홈 화면 아이콘으로 실행하면 전체 화면 앱처럼 열립니다. 처음 한 번은 온라인 상태에서 열어야 오프라인 캐시가 준비됩니다.

### 데이터는 이 기기에만 있습니다
- 기록은 폰 브라우저의 IndexedDB에만 저장되고 어디에도 전송되지 않습니다.
- 앱 삭제, 브라우저 데이터 삭제, 기기 변경 시 사라질 수 있으니 **설정 → JSON 내보내기**로 주기적으로 백업하세요. 복원은 **설정 → JSON 가져오기**.
- 데이터는 주소(origin)별로 따로 저장됩니다. 개발 서버(`192.168…`)에서 쓰던 기록은 배포 주소로 자동으로 넘어오지 않으니 JSON으로 옮기세요.
- iPhone에서는 Safari 탭과 홈 화면 앱의 저장소가 분리되어 있습니다. 홈 화면 앱에서 기록하세요.

### 재배포
`main` 브랜치에 push하면 GitHub Actions(`.github/workflows/deploy.yml`)가 테스트 → 빌드 → GitHub Pages 배포를 자동으로 합니다. 설치된 앱은 다음 실행 때 새 버전으로 자동 업데이트됩니다.

```bash
git add -A && git commit -m "변경 내용" && git push
```

`git push`가 `could not read Username` 오류로 실패하면 GitHub CLI 인증을 git에 연결하세요(한 번만): `gh auth setup-git`

## 개발 서버를 폰에서 열기 (같은 Wi-Fi)
1. PC에서 `npm run dev` 실행 (`vite --host`라서 LAN에 열립니다).
2. 터미널의 `Network: http://192.168.x.x:5173/` 주소를 폰 브라우저에 입력.
3. 안 열리면 macOS 방화벽에서 node 수신 연결을 허용하세요.
4. LAN의 `http://` 주소에서는 서비스 워커가 동작하지 않습니다(HTTPS 필요). 실제 사용은 배포 주소를 쓰세요.

> 개발 서버는 루트(`/`)에서, 프로덕션 빌드는 `/gym-log/` 하위 경로 기준으로 만들어집니다(`vite.config.ts`의 `base`). `npm run preview` 후 `http://localhost:4173/gym-log/` 로 확인할 수 있습니다.

## 기능
- **운동**: 빈 운동 또는 루틴으로 시작. 운동을 추가하면 지난번 세트(중량×횟수, 세트 수)가 자동으로 채워짐.
  세트마다 큰 ± 버튼(중량 ±2.5kg, 횟수 ±1), 숫자 탭으로 직접 입력, 큰 체크 버튼. “세트 추가”는 직전 세트 복사.
  운동마다 “지난번: …”과 오늘의 추천(아래 규칙)을 보여주고, “추천 적용” 한 번으로 반영.
  연필 버튼 → 순서 변경/운동 삭제/세트 삭제/목표 반복수. 모든 변경은 즉시 저장(새로고침·앱 종료에도 유지).
  완료 → 요약(총 볼륨, PR, 지난 같은 루틴 대비 볼륨).
- **운동 검색**: 부위별 기본 운동 목록. 검색어와 일치하는 운동이 없으면 그 이름으로 바로 새 운동 생성(부위 선택은 옵션).
- **루틴**: 이름 + 운동 순서 + 기본 세트 수(+선택: 목표 반복수). 운동 중/완료 후 “루틴으로 저장”.
- **대시보드**: 이번 주 운동 횟수·볼륨, 최근 4주 종목별 상승/정체/하락 배지, 3세션 이상 기록 갱신이 없는 종목 강조,
  최근 8주 주간 볼륨, 최근 4주 부위별 볼륨. 종목을 누르면 e1RM(Epley) 추이, 탑세트 중량, 세션 볼륨, PR 목록.
- **근육별 자극**: 대시보드의 앞/뒤 인체 지도에 근육별 주당 가중 세트를 색으로 표시(이번 주 / 최근 7일 / 최근 4주 주평균).
  근육을 누르면 세트·볼륨·기여한 운동, 아래에 ‘부족한 부위’(주 6세트 미만)와 전체 표. 운동 상세 화면 맨 아래 ‘자극 근육’ 칩으로 주동/보조 근육 수정.
- **기록**: 날짜별 목록, 열어서 수정(이름·날짜·세트)/삭제.
- **설정**: JSON 내보내기(파일 다운로드), 가져오기(병합 또는 전체 교체), 전체 삭제.

## 계산 규칙 (`src/lib/overload.ts`)
- 기록에는 **체크한 세트만** 반영됩니다.
- e1RM = 중량 × (1 + 횟수/30) (Epley, 1회는 중량 그대로).
- 오늘의 추천: 목표 반복수 = 루틴/운동에 지정한 값, 없으면 지난 세션의 최대 반복수.
  지난번 모든 세트가 목표 달성 → 각 세트 +2.5kg(횟수=목표). 아니면 같은 중량, 목표 미달 세트만 +1회. 맨몸(0kg)은 항상 +1회.
- 추세(최근 28일, 세션 2회 이상): 세션 순번에 대한 e1RM·볼륨 선형회귀의 상대 변화량으로 분류.
  상승 = e1RM +1.5%↑ 또는 (e1RM 하락 아님 & 볼륨 +5%↑) / 하락 = e1RM -1.5%↓ & 볼륨 증가 없음, 또는 볼륨 -10%↓ / 그 외 정체.
- 근육별 자극(`src/lib/muscles.ts`): 완료 세트 × 가중치(주동 1, 보조 0.5), 볼륨도 같은 가중치. 사용자 운동은 부위 기본 근육(가슴→가슴, 등→광배, 하체→대퇴사두 …).
  색 단계(주당 세트): 0 미자극 / 1–5 낮음 / 6–9 보통 / 10–20 충분 / 20+ 많음.
- 정체 강조: 마지막 e1RM 또는 최고 중량 PR 이후 3세션 이상.

## 구조
```
src/
  lib/        types, db(Dexie), overload(순수 계산 + 테스트), actions, hooks, router, seed
  components/ ui, NumField, ExercisePicker, WorkoutEditor, Charts, NameSheet
  screens/    Dashboard, ExerciseDetail, Workout, Summary, Routines, History, Settings
scripts/gen-icons.mjs  PWA 아이콘 생성 (node scripts/gen-icons.mjs)
```
Vite + React + TypeScript, Tailwind CSS v4, Dexie, vite-plugin-pwa, Recharts, Vitest.

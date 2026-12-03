# 에셋 출처

저장소를 공개하기 전에 이 표의 "확인 필요"를 모두 없애야 합니다. 확인되지 않는 것은 라이선스가 분명한 에셋(CC0 등)으로 교체합니다.

원본의 에셋은 팀원들이 각자 인터넷에서 모은 것입니다. 무료 사이트와 유료 사이트가 섞여 있고, Unity 에셋 스토어에서 가져온 것도 있을 수 있습니다. 4년이 지나 누가 어디서 받았는지 되짚기 어려우므로, 파일 안에 기록이 없는 "확인 필요" 항목은 대부분 확인이 아니라 교체로 풀어야 합니다. 예외는 원본을 찾아 대조할 수 있는 것들입니다(갤러리의 천체 사진, 우주 망원경 모델).

유료 에셋은 보통 구매한 사람이 자기 결과물에 넣어 쓰는 것만 허용하고, 파일 자체를 다시 배포하는 것은 금지합니다. 그런 파일이 섞여 있을 수 있으므로, 교체를 마친 뒤에도 이 저장소를 그대로 공개하지 않습니다. 예전 파일이 커밋 기록에 남기 때문에, 기록을 정리하거나 새 저장소로 옮긴 뒤에 공개합니다.

출처가 확인된 것은 앱의 크레딧 화면(`/credits`, 데이터는 `src/data/credits.ts`)에 표기합니다. 표기가 필요한 에셋을 새로 쓰면 그 파일에도 추가하세요.

`public/`의 파일은 2022년 원본 저장소의 에셋을 `pnpm assets`로 변환한 것입니다. 원본 파일 경로는 원본 저장소의 `frontend/src/assets/` 기준입니다.

## 지금 쓰는 것

| 파일 | 원본 | 출처 · 라이선스 | 상태 |
|---|---|---|---|
| `models/world/ground.glb` | `model/world/mdl-ground.glb` | 파일에 정보 없음. 3ds Max 장면을 Blender로 내보낸 흔적 | 확인 필요 |
| `models/world/library.glb` | `model/world/mdl-library.glb` | 파일에 정보 없음 (Blender 내보내기) | 확인 필요 |
| `models/world/museum.glb` | `model/world/mdl-museum.glb` | 파일에 정보 없음 (Blender 내보내기) | 확인 필요 |
| `models/world/witch-house.glb` | `model/world/mdl-witchhouse.glb` | 파일에 정보 없음 (Blender 내보내기) | 확인 필요 |
| `models/world/observatory.glb` | `model/world/mdl-observatory.glb` | 파일에 정보 없음 (Microsoft glTF 내보내기) | 확인 필요 |
| `models/world/spaceship.glb` | `model/world/mdl-spaceship.glb` | 파일에 정보 없음 (Microsoft glTF 내보내기) | 확인 필요 |
| `models/world/satellite.glb` | `model/world/mdl-satellite.glb` | 파일에 정보 없음 (Microsoft glTF 내보내기) | 확인 필요 |
| `models/world/npc-*.glb` (5개) | `model/world/mdl-npc-1…5.glb` | 파일에 정보 없음 (Microsoft glTF 내보내기) | 확인 필요 |
| `models/world/exclamation-mark.glb` | `model/world/mdl-exclamation-mark.glb` | 파일에 정보 없음 (Microsoft glTF 내보내기) | 확인 필요 |
| `textures/sky-world.webp` | `img/world/bg-world.jpg` | 정보 없음 | 확인 필요 |
| `images/logo.webp` | `img/common/logo-rmbg.png` | 원작 팀 로고. 팀원이 직접 그린 그림(2026-12-03 확인). 크레딧 화면의 원작 항목에 표기 | 문제 없음 |
| `textures/pano-aurora.webp`, `images/pano-aurora-thumb.webp` | `img/observatory/img-aurora360-1.jpg` | [Unsplash 사진](https://unsplash.com/photos/IuyhXAia8EA) (원본 코드 주석에 기록). Unsplash 라이선스 | 촬영자 이름 확인 후 표기 |
| `models/museum/jwst.glb` | `model/museum/mdl-james.glb` | [The James Webb Space Telescope](https://sketchfab.com/3d-models/the-james-webb-space-telescope-dcb95b3193be49e7a60192055df2315d) · Ignazio Pillitteri · CC BY 4.0. 설명 대화상자에 표기 | 문제 없음 |
| `models/museum/exit-sign.glb` | `model/museum/mdl-exit.glb` | [Low poly emergency exit sign](https://sketchfab.com/3d-models/low-poly-emergency-exit-sign-c722867b5bf5457daf598bb3bc68dd24) · Mckai · CC BY 4.0. 크레딧 화면에 표기 | 문제 없음 |
| `models/museum/galaxy.glb` | `model/museum/mdl-rubin.glb` | [Need some space?](https://sketchfab.com/3d-models/need-some-space-d6521362b37b48e3a82bce4911409303) · Loïc Norgeot · CC BY 4.0. 장면과 크레딧 화면에 표기. 파일은 원본 그대로(거의 흰색인 점 5만 개)이고, 장면이 별의 위치만 읽어 색·밝기·크기를 새로 입힘(변경 사실도 함께 표기) | 문제 없음 |
| `models/museum/lodos.glb` | `model/museum/mdl-spaceship.glb` | [Lodos](https://sketchfab.com/3d-models/lodos-ff4b129e2c9f4dac9a910362894646cb) · WKFO · CC BY-SA 4.0. 장면과 크레딧 화면에 표기. 변환한 이 파일도 CC BY-SA 4.0 | 문제 없음 |
| `models/museum/hubble.glb`, `chandra.glb`, `spitzer.glb`, `fermi.glb`, `kepler.glb` | `model/museum/mdl-*.glb` | 파일에 정보 없음. NASA가 공개한 모델일 가능성이 있음 | 확인 필요 |
| `models/museum/fence.glb`, `elevator.glb`, `gallery.glb` | `model/museum/mdl-*.glb` | 파일에 정보 없음 (Blender 내보내기) | 확인 필요 |
| `images/gallery/*.webp` (10장) | `img/museum/img-*.{png,jpg}` | 허블 우주망원경 등의 천체 사진으로 보임. 사진마다 출처와 크레딧 확인 필요 | 확인 필요 |
| `models/moon/rabbit.glb` | `model/moon/mdl-rabbit.glb` | [Rabbit Squat](https://sketchfab.com/3d-models/rabbit-squat-08d4bf632019457bbfb87c3a9b3b9803) · hanjum · CC BY 4.0. 달토끼 대화상자에 표기 | 문제 없음 |
| `models/moon/ground.glb` | `model/moon/mdl-moon-ground.glb` | 파일에 정보 없음 (Blender 내보내기) | 확인 필요 |
| `models/moon/flag.glb` | `model/moon/mdl-flag.glb` | 모델은 파일에 정보 없음. 깃발 천의 그림은 원작 팀 로고(팀원이 그림) | 확인 필요 |
| 달 하늘의 지구 | 없음 | 코드로 그린 그림 (`src/scenes/moon/Earth.tsx`) | 문제 없음 |
| 플레이어 캐릭터 | 없음 | 코드로 만든 도형 (`src/scenes/avatar/Avatar.tsx`) | 문제 없음 |
| 배경음 | 없음 | 브라우저에서 합성 (`src/audio/ambient.ts`) | 문제 없음 |
| 글꼴 Pretendard | npm `pretendard` | SIL Open Font License 1.1 | 문제 없음 |

천문대의 Stellarium 화면은 외부 서비스 [Stellarium Web](https://stellarium-web.org/)을 그대로 띄우는 것이라 저장소에 포함된 에셋이 없습니다.

## 가져오지 않은 것

- **달 하늘 사진, 우주여행 카드의 달·화성·태양 사진** (`img/moon/bg-moonsky.jpg`, `img/spaceship/`): 출처를 알 수 없어 코드로 그린 지구와 행성으로 대신했습니다.
- **퀴즈 문제** (원본 Redis): 페이지에 들어 있던 기본 3문제는 사실관계를 고쳐서 쓰고, 나머지는 새로 냈습니다 (`src/data/quiz.ts`).

- **위성 설명 6편** (원본 DB의 `SATELLITE` 테이블): 백과사전 글을 옮긴 것이고 발사일 오류도 있어 새로 썼습니다 (`src/data/telescopes.ts`).
- **박물관의 카펫·입구·바깥 풍경·우주 배경** (`mdl-carpet.glb` 46MB, `mdl-enterance.glb`, `img-backimg.png`, `bg-space.jpg`): 코드로 만든 도형과 별 배경으로 대신했습니다.

- **도서관 책 내용 31편** (원본 DB의 `BOOK` 테이블): 온라인 백과사전의 글을 옮긴 것이라 쓰지 않고, 같은 주제로 새로 썼습니다 (`src/data/library.ts`).
- **별자리 운세 문구** (원본 DB의 `HOROSCOPE` 테이블): 포털에서 수집한 글이라 쓰지 않고, 직접 쓴 문구를 조합합니다 (`src/lib/horoscope.ts`).
- **별자리 그림 12장** (`img/horoscope/`): 출처를 알 수 없어 쓰지 않고 별자리 기호로 대신합니다.

- **플레이어 캐릭터 모델 9개** (`model/common/`): 타사 게임 캐릭터라 쓰지 않습니다.
- **배경음악 9곡** (`audio/`): 출처를 알 수 없어 쓰지 않습니다.

## 아직 쓰지 않지만 출처가 파일에 남아 있는 것

Sketchfab에서 받은 모델로, 파일 안에 제작자와 라이선스가 기록되어 있습니다. 사용할 때 아래 표기를 화면이나 문서에 넣어야 합니다.

| 원본 | 제목 · 제작자 | 라이선스 |
|---|---|---|
| `model/museum/mdl-vending-machine.glb` | [Red Japanese Vending Machine](https://sketchfab.com/3d-models/red-japanese-vending-machine-a8a6874f62da478f8572554959d3c62e) · Watanuki_San | CC BY 4.0 |

원본의 나머지 모델에는 출처 정보가 없습니다.

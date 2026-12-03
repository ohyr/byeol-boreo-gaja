// The six space telescopes on the museum's first floor. The 2022 version kept their descriptions
// in the database (copied from encyclopedias, with one wrong launch date); these are written anew.

export type TelescopeId = 'hubble' | 'jwst' | 'chandra' | 'spitzer' | 'fermi' | 'kepler'

export interface Telescope {
  id: TelescopeId
  name: string
  englishName: string
  launched: string
  /** The kind of light it observes. */
  light: string
  body: readonly string[]
  /** Attribution the 3D model's licence asks for, where it is known. */
  modelCredit?: string
}

export const TELESCOPES: readonly Telescope[] = [
  {
    id: 'hubble',
    name: '허블 우주망원경',
    englishName: 'Hubble Space Telescope',
    launched: '1990년 4월 24일',
    light: '가시광선 · 자외선 · 근적외선',
    body: [
      '지구 대기 밖, 약 540km 상공을 도는 지름 2.4m의 반사 망원경이에요. 대기의 방해를 받지 않아서 지상 망원경보다 훨씬 또렷한 사진을 찍을 수 있어요.',
      '우주왕복선을 탄 우주비행사들이 다섯 번이나 찾아가 고치고 부품을 바꿔 준 덕분에 30년 넘게 관측을 이어 오고 있어요. 우주의 나이와 팽창 속도를 재는 데 큰 역할을 했어요.',
    ],
    modelCredit: '3D 모델: NASA "Hubble Space Telescope (A)" (NASA 3D Resources)',
  },
  {
    id: 'jwst',
    name: '제임스 웹 우주망원경',
    englishName: 'James Webb Space Telescope',
    launched: '2021년 12월 25일',
    light: '적외선',
    modelCredit: '3D 모델: "The James Webb Space Telescope" by Ignazio Pillitteri (CC BY 4.0)',
    body: [
      '금을 입힌 육각형 거울 18장을 이어 붙인 지름 6.5m의 주경을 가진, 지금까지 우주로 보낸 가장 큰 망원경이에요. 로켓에 실릴 때는 접혀 있다가 우주에서 펼쳐졌어요.',
      '지구에서 약 150만 km 떨어진 곳에서 테니스장만 한 차양막으로 햇빛을 가린 채, 적외선으로 우주 초기의 은하와 외계 행성의 대기를 살펴봐요.',
    ],
  },
  {
    id: 'chandra',
    name: '찬드라 엑스선 관측선',
    englishName: 'Chandra X-ray Observatory',
    launched: '1999년 7월 23일',
    light: '엑스선',
    body: [
      '엑스선으로 우주를 보는 망원경이에요. 엑스선은 지구 대기에 막혀 땅에서는 볼 수 없어서 우주로 올라가야 해요.',
      '블랙홀 주변, 초신성의 잔해, 은하단을 채운 뜨거운 가스처럼 수백만 도가 넘는 곳을 관측해요. 이름은 별의 최후를 연구한 천체물리학자 찬드라세카르에게서 따왔어요.',
    ],
    modelCredit: '3D 모델: NASA "Chandra X-ray Observatory" (NASA 3D Resources)',
  },
  {
    id: 'spitzer',
    name: '스피처 우주망원경',
    englishName: 'Spitzer Space Telescope',
    launched: '2003년 8월 25일',
    light: '적외선',
    body: [
      '적외선으로 먼지 구름 속에서 태어나는 별과 멀리 있는 차가운 천체를 관측한 망원경이에요. 망원경 자신의 열이 방해가 되지 않도록 아주 차갑게 식혀서 썼어요.',
      '지구를 뒤따라가며 태양을 도는 궤도에서 16년 넘게 일하고 2020년 1월에 임무를 마쳤어요. 지구 크기 행성 일곱 개가 도는 트라피스트-1 행성계를 밝히는 데도 한몫했어요.',
    ],
    modelCredit: '3D 모델: NASA "Spitzer Space Telescope" (NASA 3D Resources)',
  },
  {
    id: 'fermi',
    name: '페르미 감마선 우주망원경',
    englishName: 'Fermi Gamma-ray Space Telescope',
    launched: '2008년 6월 11일',
    light: '감마선',
    body: [
      '빛 가운데 에너지가 가장 높은 감마선으로 하늘 전체를 살피는 망원경이에요. 약 3시간마다 온 하늘을 한 번씩 훑어봐요.',
      '블랙홀이 내뿜는 제트, 펄서, 감마선 폭발처럼 우주에서 가장 격렬한 현상을 관측해요. 발사된 뒤에 물리학자 엔리코 페르미의 이름을 따서 새 이름을 얻었어요.',
    ],
    modelCredit: '3D 모델: NASA "Fermi Gamma-ray Large Area Space Telescope" (NASA 3D Resources)',
  },
  {
    id: 'kepler',
    name: '케플러 우주망원경',
    englishName: 'Kepler Space Telescope',
    launched: '2009년 3월 7일',
    light: '가시광선',
    body: [
      '행성이 별 앞을 지나갈 때 별빛이 아주 조금 어두워지는 것을 포착해서 외계 행성을 찾은 망원경이에요.',
      '한쪽 하늘의 별 15만여 개를 몇 년 동안 지켜본 끝에 2,600개가 넘는 외계 행성을 찾아냈어요. 연료가 다해 2018년에 임무를 마쳤어요.',
    ],
    modelCredit: '3D 모델: NASA "Kepler (A)" (NASA 3D Resources)',
  },
]

export const TELESCOPE_BY_ID: Readonly<Record<TelescopeId, Telescope>> = Object.fromEntries(
  TELESCOPES.map((telescope) => [telescope.id, telescope]),
) as Record<TelescopeId, Telescope>

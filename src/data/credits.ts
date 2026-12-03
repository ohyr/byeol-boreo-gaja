// Everyone whose work this project stands on. Shown on the credits page; ASSETS.md is the
// maintainers' version, which also lists what still has to be traced.

export interface Credit {
  name: string
  by?: string
  license?: string
  url?: string
  /** Where it is used. */
  note?: string
}

export interface CreditGroup {
  title: string
  /** A line under the title. */
  about?: string
  items: readonly Credit[]
}

const sketchfab = (slug: string) => `https://sketchfab.com/3d-models/${slug}`
const nasaModel = (slug: string) => `https://science.nasa.gov/3d-resources/${slug}/`
/** A model's folder in NASA's own repository of the same collection, for the ones downloaded from there. */
const nasaFiles = (folder: string) => `https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/${encodeURIComponent(folder)}`
const hubbleImage = (id: string) => `https://esahubble.org/images/${id}/`
const nasaImage = (slug: string) => `https://science.nasa.gov/asset/hubble/${slug}/`

export const CREDITS: readonly CreditGroup[] = [
  {
    title: '원작',
    items: [
      {
        name: '별보러가자 (2022, SSAFY 팀 프로젝트)',
        by: '별보러가자 팀',
        url: 'https://github.com/ohyr/byeolboleogaja',
        note: '월드의 구성, 주민과 대사, 로고',
      },
    ],
  },
  {
    title: '3D 모델',
    about: '모두 웹에서 쓰기 좋게 변환·압축했습니다.',
    items: [
      {
        name: 'The James Webb Space Telescope',
        by: 'Ignazio Pillitteri',
        license: 'CC BY 4.0',
        url: sketchfab('the-james-webb-space-telescope-dcb95b3193be49e7a60192055df2315d'),
        note: '박물관 1층',
      },
      {
        name: 'Low poly emergency exit sign',
        by: 'Mckai',
        license: 'CC BY 4.0',
        url: sketchfab('low-poly-emergency-exit-sign-c722867b5bf5457daf598bb3bc68dd24'),
        note: '박물관 출구',
      },
      {
        name: 'Rabbit Squat',
        by: 'hanjum',
        license: 'CC BY 4.0',
        url: sketchfab('rabbit-squat-08d4bf632019457bbfb87c3a9b3b9803'),
        note: '달토끼. 오른팔을 앞으로 돌렸고, 절구와 공이는 코드로 만들었습니다',
      },
      {
        name: 'Need some space?',
        by: 'Loïc Norgeot',
        license: 'CC BY 4.0',
        url: sketchfab('need-some-space-d6521362b37b48e3a82bce4911409303'),
        note: '갤러리 너머의 은하. 별의 위치를 쓰고 색과 밝기는 새로 입힘',
      },
      {
        name: 'Lodos',
        by: 'WKFO',
        license: 'CC BY-SA 4.0',
        url: sketchfab('lodos-ff4b129e2c9f4dac9a910362894646cb'),
        note: '갤러리 너머의 우주선. 변환한 파일도 같은 라이선스로 제공합니다',
      },
      {
        name: 'Hubble Space Telescope (A)',
        by: 'NASA',
        url: nasaModel('hubble-space-telescope-a'),
        note: '박물관 1층. NASA 3D Resources',
      },
      {
        name: 'Kepler (A)',
        by: 'NASA',
        url: nasaModel('kepler-a'),
        note: '박물관 1층. NASA 3D Resources',
      },
      {
        name: 'Fermi Gamma-ray Large Area Space Telescope',
        by: 'NASA',
        url: nasaModel('fermi-gamma-ray-large-area-space-telescope'),
        note: '박물관 1층. NASA 3D Resources',
      },
      {
        name: 'Chandra X-ray Observatory',
        by: 'NASA',
        url: nasaFiles('Chandra X-ray Observatory'),
        note: '박물관 1층. NASA 3D Resources',
      },
      {
        name: 'Spitzer Space Telescope',
        by: 'NASA',
        url: nasaFiles('Spitzer Space Telescope'),
        note: '박물관 1층. NASA 3D Resources',
      },
      {
        name: 'Space Shuttle (A)',
        by: 'NASA',
        url: nasaFiles('Space Shuttle (A)'),
        note: '월드와 달의 우주선. NASA 3D Resources. 궤도선만 남기고 색을 입혔고, 착륙 장치는 새로 만들어 달았습니다',
      },
      {
        name: 'Satellite Kit',
        by: 'NASA',
        url: nasaFiles('Satellite Kit'),
        note: '박물관 위를 도는 위성. NASA 3D Resources. 부품 세 개를 맞추고 몸통에 금색을 입혔습니다',
      },
      {
        name: 'Ultimate Monsters',
        by: 'Quaternius',
        license: 'CC0',
        url: 'https://quaternius.com/packs/ultimatemonsters.html',
        note: '별자리 운세의 권토끼. 가만히 선 동작만 남겼고, 마술모자는 코드로 만들어 씌웠습니다',
      },
      {
        name: 'Ultimate Modular Men',
        by: 'Quaternius',
        license: 'CC0',
        url: 'https://quaternius.com/packs/ultimatemodularcharacters.html',
        note: '천문대의 오박사와 우주선 조종사 이빙빙(월드와 달). 가만히 선 동작만 남기고 색을 다시 칠했습니다',
      },
      {
        name: 'Ultimate Modular Women',
        by: 'Quaternius',
        license: 'CC0',
        url: 'https://quaternius.com/packs/ultimatemodularwomen.html',
        note: '도서관의 박배우와 박물관의 윤쿼카. 색을 다시 칠했고, 책과 쿼카 귀는 코드로 만들어 붙였습니다',
      },
      {
        name: 'Ultimate Space Kit',
        by: 'Quaternius',
        license: 'CC0',
        url: 'https://quaternius.com/packs/ultimatespacekit.html',
        note: '박물관 지붕의 유리 돔',
      },
      {
        name: 'Buildings Pack',
        by: 'Quaternius',
        license: 'CC0',
        url: 'https://quaternius.com/packs/buildings.html',
        note: '도서관 건물',
      },
      {
        name: 'Moon Rock 01',
        by: 'Poly Haven (Greg Zaal, Rico Cilliers, Jenelle van Heerden, Dario Barresi)',
        license: 'CC0',
        url: 'https://polyhaven.com/a/moon_rock_01',
        note: '달의 바위',
      },
      {
        name: 'Moon Meteor 01',
        by: 'Poly Haven (Greg Zaal, Rico Cilliers, Jenelle van Heerden)',
        license: 'CC0',
        url: 'https://polyhaven.com/a/moon_meteor_01',
        note: '달 표면의 흙. 지형은 코드로 만듦',
      },
      {
        name: 'Lakeside Night',
        by: 'Poly Haven (Greg Zaal, Jarod Guest)',
        license: 'CC0',
        url: 'https://polyhaven.com/a/lakeside_night',
        note: '마을의 밤하늘. 사진의 별과 은하수, 지평선의 노을만 쓰고 더 어둡게 손봄',
      },
    ],
  },
  {
    title: '갤러리의 천체 사진',
    about: '박물관 2층에 걸린 사진입니다. 웹에 맞게 줄이고 형식을 바꿨습니다. 물고기 머리 성운을 뺀 나머지는 2022년 원작에 쓰인 판입니다.',
    items: [
      {
        name: '창조의 기둥 (독수리 성운, M16)',
        by: 'NASA, ESA/Hubble and the Hubble Heritage Team',
        license: 'CC BY 4.0',
        url: hubbleImage('heic1501a'),
      },
      {
        name: 'SDSS J1531+3414 은하단',
        by: 'NASA, ESA/Hubble and Grant Tremblay (European Southern Observatory)',
        license: 'CC BY 4.0',
        url: hubbleImage('heic1414a'),
      },
      {
        name: '장미 은하 (Arp 273)',
        by: 'NASA, ESA and the Hubble Heritage Team (STScI/AURA)',
        license: 'CC BY 4.0',
        url: hubbleImage('heic1107a'),
      },
      {
        name: '고리 성운 (M57)',
        by: "NASA, ESA, and C. Robert O'Dell (Vanderbilt University)",
        license: 'CC BY 4.0',
        url: hubbleImage('heic1310a'),
      },
      {
        name: '루빈 은하 (UGC 2885)',
        by: 'NASA, ESA, and B. Holwerda (University of Louisville)',
        license: 'CC BY 4.0',
        url: hubbleImage('heic2002a'),
      },
      {
        name: '거품 성운 (NGC 7635)',
        by: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA)',
        url: nasaImage('bubble-nebula-ngc-7635'),
      },
      {
        name: '시가 은하 (M82)',
        by: 'NASA, ESA, A. Goobar (Stockholm University), and the Hubble Heritage Team (STScI/AURA)',
        url: nasaImage('m82-hubble-mosaic-with-2014-supernova'),
      },
      {
        name: '외뿔소자리 V838의 빛의 메아리',
        by: 'NASA, ESA and H.E. Bond (STScI)',
        url: nasaImage('light-echo-from-star-v838-monocerotis-october-28-2002'),
      },
      {
        name: '말머리 성운 (Barnard 33)',
        by: 'Ken Crawford',
        license: 'CC BY-SA 3.0',
        url: 'https://commons.wikimedia.org/wiki/File:Barnard_33.jpg',
        note: '줄이고 형식을 바꾼 이 파일도 같은 라이선스로 제공합니다',
      },
      {
        name: '물고기 머리 성운 (IC 1795)',
        by: 'Astrophoto Andy',
        license: 'CC0',
        url: 'https://commons.wikimedia.org/wiki/File:Fish_Head_Nebula_IC1795_-_Flickr_-_astrophotography_andy.jpg',
        note: '원작의 사진 대신 새로 고른 사진입니다. 성운이 가운데 오도록 잘랐습니다',
      },
    ],
  },
  {
    title: '사진',
    items: [
      {
        name: '오로라 360° 사진 (Talkeetna, Alaska)',
        by: 'Bryan Goff',
        license: 'Unsplash License',
        url: 'https://unsplash.com/photos/IuyhXAia8EA',
        note: '천문대의 360° Star View',
      },
    ],
  },
  {
    title: '글꼴',
    items: [
      {
        name: 'Pretendard',
        by: '길형진 (orioncactus)',
        license: 'SIL Open Font License 1.1',
        url: 'https://github.com/orioncactus/pretendard',
      },
    ],
  },
  {
    title: '외부 서비스',
    items: [{ name: 'Stellarium Web', url: 'https://stellarium-web.org/', note: '천문대의 플라네타리움' }],
  },
  {
    title: '만드는 데 쓴 도구',
    items: [
      { name: 'three.js', license: 'MIT', url: 'https://threejs.org/' },
      { name: 'React Three Fiber · drei · react-three-rapier', by: 'Poimandres', license: 'MIT', url: 'https://github.com/pmndrs' },
      { name: 'Rapier', by: 'Dimforge', license: 'Apache 2.0', url: 'https://rapier.rs/' },
      { name: 'React · React Router', license: 'MIT', url: 'https://react.dev/' },
      { name: 'Tailwind CSS · shadcn/ui · Radix UI', license: 'MIT', url: 'https://ui.shadcn.com/' },
      { name: 'Lucide', license: 'ISC', url: 'https://lucide.dev/' },
      { name: 'glTF Transform', by: 'Don McCurdy', license: 'MIT', url: 'https://gltf-transform.dev/' },
    ],
  },
]

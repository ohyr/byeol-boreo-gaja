// The pictures in the museum's second-floor gallery: the ten the 2022 version hung, with captions
// written anew (the originals had several wrong constellation names and distances).

export interface Picture {
  id: string
  /** Image under /images/gallery/. */
  src: string
  title: string
  /** Catalogue name or nickname. */
  subtitle: string
  kind: string
  constellation: string
  distance: string
  note: string
  /** Attribution for the photograph, as its source asks for it. Missing where the picture is to be replaced. */
  credit?: string
  /** A place this picture leads to, for the one frame that is also a door. */
  portal?: { route: string; label: string }
}

const image = (file: string) => `/images/gallery/${file}`

export const PICTURES: readonly Picture[] = [
  {
    id: 'eagle-nebula',
    src: image('eagle-nebula.webp'),
    title: '창조의 기둥',
    subtitle: '독수리 성운 (M16)',
    kind: '성운',
    constellation: '뱀자리',
    distance: '약 6,500광년',
    note: '새로운 별이 태어나고 있는 차가운 가스와 먼지 기둥이에요. 가장 긴 기둥은 길이가 약 4광년이나 돼요.',
    credit: '사진: NASA, ESA/Hubble and the Hubble Heritage Team (CC BY 4.0)',
  },
  {
    id: 'sdss-j1531',
    src: image('sdss-j1531.webp'),
    title: 'SDSS J1531+3414 은하단',
    subtitle: '합쳐지는 두 은하',
    kind: '은하단',
    constellation: '북쪽왕관자리',
    distance: '수십억 광년',
    note: '한가운데에서 거대한 타원 은하 두 개가 합쳐지고 있어요. 그 사이로 갓 태어난 별 무리가 구슬 목걸이처럼 늘어서 있어요.',
    credit: '사진: NASA, ESA/Hubble and Grant Tremblay (European Southern Observatory) (CC BY 4.0)',
  },
  {
    id: 'fishhead-nebula',
    src: image('fishhead-nebula.webp'),
    title: '물고기 머리 성운',
    subtitle: 'IC 1795',
    kind: '성운',
    constellation: '카시오페이아자리',
    distance: '약 6,000광년',
    note: '이웃한 하트 성운과 이어진 별 탄생 지역이에요. 빛나는 가스 사이로 지나가는 어두운 먼지 띠가 물고기 머리 모양을 만들어요.',
    credit: '사진: Astrophoto Andy (CC0)',
  },
  {
    id: 'horsehead-nebula',
    src: image('horsehead-nebula.webp'),
    title: '말머리 성운',
    subtitle: '바너드 33',
    kind: '암흑 성운',
    constellation: '오리온자리',
    distance: '약 1,500광년',
    note: '짙은 먼지 구름이 뒤에서 빛나는 붉은 성운을 가려서 말의 머리처럼 보여요. 오리온의 허리띠 바로 아래에 있어요.',
    credit: '사진: Ken Crawford (CC BY-SA 3.0)',
  },
  {
    id: 'bubble-nebula',
    src: image('bubble-nebula.webp'),
    title: '거품 성운',
    subtitle: 'NGC 7635',
    kind: '발광 성운',
    constellation: '카시오페이아자리',
    distance: '약 7,100광년',
    note: '한가운데의 뜨겁고 무거운 별이 내뿜는 바람이 주변 가스를 밀어내서 지름 약 7광년의 거품을 만들었어요.',
    credit: '사진: NASA, ESA, and the Hubble Heritage Team (STScI/AURA)',
  },
  {
    id: 'm82',
    src: image('m82.webp'),
    title: '시가 은하',
    subtitle: 'M82',
    kind: '폭발적 항성 생성 은하',
    constellation: '큰곰자리',
    distance: '약 1,200만 광년',
    note: '이웃 은하 M81과 중력으로 부딪치면서 별이 폭발적으로 태어나고 있어요. 붉은 가스 기둥이 은하 위아래로 뿜어져 나와요.',
    credit: '사진: NASA, ESA, A. Goobar (Stockholm University), and the Hubble Heritage Team (STScI/AURA)',
  },
  {
    id: 'arp-273',
    src: image('arp-273.webp'),
    title: '장미 은하',
    subtitle: 'Arp 273',
    kind: '상호작용 은하',
    constellation: '안드로메다자리',
    distance: '약 3억 광년',
    note: '큰 나선 은하가 아래쪽 작은 은하의 중력에 끌려 장미꽃처럼 휘었어요. 허블 우주망원경 발사 21주년을 기념해 공개된 사진이에요.',
    credit: '사진: NASA, ESA and the Hubble Heritage Team (STScI/AURA) (CC BY 4.0)',
  },
  {
    id: 'ring-nebula',
    src: image('ring-nebula.webp'),
    title: '고리 성운',
    subtitle: 'M57',
    kind: '행성상 성운',
    constellation: '거문고자리',
    distance: '약 2,300광년',
    note: '태양 같은 별이 생의 마지막에 바깥층을 우주로 날려 보낸 모습이에요. 가운데에 남은 별은 백색왜성이 되어 가고 있어요.',
    credit: "사진: NASA, ESA, and C. Robert O'Dell (Vanderbilt University) (CC BY 4.0)",
  },
  {
    id: 'rubin-galaxy',
    src: image('rubin-galaxy.webp'),
    title: '루빈 은하',
    subtitle: 'UGC 2885',
    kind: '거대 나선 은하',
    constellation: '페르세우스자리',
    distance: '약 2억 3,200만 광년',
    note: '우리은하보다 약 2.5배 넓은 거대한 나선 은하예요. 암흑물질의 증거를 찾은 천문학자 베라 루빈의 이름을 따서 불러요.',
    credit: '사진: NASA, ESA, and B. Holwerda (University of Louisville) (CC BY 4.0)',
    portal: { route: '/museum/space', label: '액자 속 우주로 들어가기' },
  },
  {
    id: 'v838-mon',
    src: image('v838-mon.webp'),
    title: '외뿔소자리 V838',
    subtitle: '빛의 메아리',
    kind: '변광성',
    constellation: '외뿔소자리',
    distance: '약 20,000광년',
    note: '2002년에 갑자기 밝아진 별이에요. 그때 나온 빛이 주변 먼지에 차례로 반사되어 퍼져 나가는 "빛의 메아리"가 찍혔어요.',
    credit: '사진: NASA, ESA and H.E. Bond (STScI)',
  },
]

export const PICTURE_BY_ID: ReadonlyMap<string, Picture> = new Map(PICTURES.map((picture) => [picture.id, picture]))

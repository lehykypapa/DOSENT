import { ArtifactTemplate, EraType, ExhibitData, TtsVoiceName } from '../types/museum';

export const ERAS: EraType[] = ['선사시대', '청동기·고조선', '삼국시대', '통일신라·고려'];

export const TTS_VOICES: { id: TtsVoiceName; label: string; description: string }[] = [
  { id: 'Kore', label: '코레 · 차분한 도슨트', description: '또렷하고 따뜻한 해설가 목소리' },
  { id: 'Puck', label: '퍽 · 명랑한 이야기꾼', description: '생기 있고 친근한 말투' },
  { id: 'Zephyr', label: '제퍼 · 맑고 고운 음색', description: '부드럽고 섬세한 전달력' },
  { id: 'Charon', label: '카론 · 묵직한 장인', description: '깊이 있고 차분한 저음' },
  { id: 'Fenrir', label: '펜리르 · 힘찬 수호자', description: '당당하고 웅장한 목소리' },
];

export const ARTIFACT_CATALOG: ArtifactTemplate[] = [
  {
    key: 'hand_axe',
    accessionNo: 'ARC.01',
    era: '선사시대',
    name: '연천 전곡리 주먹도끼',
    englishName: 'Jeongok-ri Hand Axe',
    periodLabel: '구석기 시대 · 약 30만 년 전',
    discoverySite: '경기도 연천군 전곡리',
    material: '석영암 · 뗀석기',
    designation: '사적 제268호 출토 대표 유물',
    imageUrl: '/src/assets/images/artifact_hand_axe_1794806515428.jpg',
    defaultArtifactScript:
      '안녕! 나는 약 30만 년 전 구석기 시대에 만들어진 연천 전곡리 주먹도끼야. 돌의 양면을 정교하게 깨뜨려 날을 세웠기 때문에 사냥감을 손질하거나 나무를 자르고 땅을 파는 만능 도구로 쓰였지. 나 덕분에 동아시아의 구석기 문화도 놀라울 만큼 발전했다는 사실이 세상에 알려졌단다.',
    defaultCuratorScript:
      '지금 보시는 유물은 구석기 시대의 대표 뗀석기인 연천 전곡리 주먹도끼입니다. 한 손에 쥐기 알맞은 물방울 모양과 양면 가공 기법이 특징이며, 사냥과 채집, 나무 손질까지 다양한 용도로 쓰인 만능 도구였습니다.',
    defaultTtsVoice: 'Charon',
    defaultTtsStyle: 'Warm, grounded ancient storyteller speaking to Korean students',
    studyFacts: [
      '돌을 깨뜨려 만든 뗀석기 중 가장 대표적인 다용도 도구입니다.',
      '양쪽 면을 모두 다듬은 아슐리안형 주먹도끼로, 세계 구석기 연구 역사를 바꿨습니다.',
      '구석기인들은 사냥과 채집을 하며 무리를 지어 동굴이나 막집에서 이동 생활을 했습니다.',
    ],
    quiz: {
      question: '연천 전곡리 주먹도끼가 구석기 시대에 주로 쓰인 방식은 무엇일까요?',
      options: [
        '곡식을 저장하는 항아리 뚜껑',
        '사냥감 손질, 나무 다듬기, 땅 파기 등 만능 도구',
        '제사장이 하늘에 제사를 지내는 거울',
      ],
      correctIndex: 1,
      explanation: '주먹도끼는 자르기, 찍기, 파기 등 여러 쓰임새를 가진 구석기 시대의 만능 뗀석기였습니다.',
    },
  },
  {
    key: 'comb_pottery',
    accessionNo: 'ARC.02',
    era: '선사시대',
    name: '암사동 빗살무늬 토기',
    englishName: 'Comb-Pattern Pottery',
    periodLabel: '신석기 시대 · 기원전 4000년경',
    discoverySite: '서울특별시 강동구 암사동',
    material: '진흙 · 간석기와 토기 문화',
    designation: '신석기 정착 생활의 상징',
    imageUrl: '/src/assets/images/artifact_comb_pottery_1794806515851.jpg',
    defaultArtifactScript:
      '나는 신석기 시대 한강 가에 살던 사람들이 정성껏 빚은 빗살무늬 토기야. 내 아래쪽이 뾰족한 이유를 알고 있니? 강가의 부드러운 모래나 땅에 쏙 꽂아 안정적으로 세워두고 음식을 끓이기 위해서지. 겉면에 빗살 같은 무늬를 새겨 불에 구웠기 때문에 열을 받아도 쉽게 갈라지지 않고 도토리와 곡식을 오래 보관할 수 있었어.',
    defaultCuratorScript:
      '신석기 시대의 생활 변화를 보여주는 암사동 빗살무늬 토기입니다. 농경과 정착 생활이 시작되면서 식량을 저장하고 조리하기 위해 토기를 만들었으며, 뾰족한 바닥은 모래 땅에 꽂아 쓰기에 알맞았습니다.',
    defaultTtsVoice: 'Kore',
    defaultTtsStyle: 'Friendly, clear Korean museum narrator',
    studyFacts: [
      '신석기 시대에는 농경과 목축이 시작되며 강가나 바닷가에 움집을 짓고 정착 생활을 했습니다.',
      '뾰족한 바닥은 강변의 모래나 흙바닥에 꽂아 고정하는 데 유리했습니다.',
      '표면의 기하학적 선 무늬는 아름다움뿐만 아니라 가마에서 구울 때 터짐을 줄여주는 역할도 했습니다.',
    ],
    quiz: {
      question: '빗살무늬 토기의 바닥이 뾰족하게 만들어진 가장 큰 이유는 무엇인가요?',
      options: [
        '강가의 모래나 흙에 꽂아 세워두기 편하도록',
        '바퀴를 달아 굴려 이동하기 편하도록',
        '화살촉으로 사용하기 위해서',
      ],
      correctIndex: 0,
      explanation: '신석기 사람들은 주로 강가나 바닷가에 살았기 때문에 모래 바닥에 토기를 깊숙이 꽂아 고정했습니다.',
    },
  },
  {
    key: 'bronze_mirror',
    accessionNo: 'ARC.03',
    era: '청동기·고조선',
    name: '다뉴세문경 (상서로운 거울)',
    englishName: 'Fine-Lined Bronze Mirror',
    periodLabel: '청동기 시대 · 기원전 4~3세기경',
    discoverySite: '충남 논산 등 한반도 출토',
    material: '청동 · 정밀 기하학 문양',
    designation: '국보 제141호',
    imageUrl: '/src/assets/images/artifact_bronze_mirror_1794806517121.jpg',
    defaultArtifactScript:
      '나는 청동으로 만들어진 상서로운 거울, 다뉴세문경이야. 내 뒷면을 자세히 들여다보면 지름 21센티미터 원 안에 1만 3천 개가 넘는 머리카락보다 가는 선과 작은 삼각형 무늬가 빈틈없이 새겨져 있지. 앞면은 거울처럼 매끈하게 갈아 햇빛을 반사했어. 제사장이 가슴에 나를 걸고 빛을 비추면 사람들은 하늘의 뜻이 내려온다고 믿었단다.',
    defaultCuratorScript:
      '국보로 지정된 청동기 시대의 정밀 주조 기술의 결정체, 다뉴세문경입니다. 오늘날의 정밀 기계로도 재현하기 어려울 만큼 가는 선들이 동심원을 이루고 있으며, 제사장이나 지배자의 권위를 상징하는 의기였습니다.',
    defaultTtsVoice: 'Zephyr',
    defaultTtsStyle: 'Mysterious, poetic ancient sacred voice in Korean',
    studyFacts: [
      '0.3mm 간격의 초정밀 선 무늬와 동심원이 13,000여 개 이상 새겨져 있습니다.',
      '거울 뒷면의 고리 두 개에 끈을 꿰어 의식을 치르는 제사장의 가슴에 매달아 사용했습니다.',
      '청동기는 제작이 어렵고 귀해 일상 도구보다 지배자의 권위와 제사 의식에 주로 쓰였습니다.',
    ],
    quiz: {
      question: '청동기 시대의 다뉴세문경(잔무늬 거울)은 주로 누가 어떤 용도로 사용했을까요?',
      options: [
        '농부들이 밭을 갈 때 쓰는 농기구',
        '제사장이나 지배자가 빛을 반사해 권위와 제사 의식을 보일 때',
        '음식을 담아 끓이는 냄비',
      ],
      correctIndex: 1,
      explanation: '청동 거울은 햇빛을 반사하는 신성한 도구로, 제사장이 하늘과 소통하는 제사 의식에 사용되었습니다.',
    },
  },
  {
    key: 'bronze_dagger',
    accessionNo: 'ARC.04',
    era: '청동기·고조선',
    name: '비파형 동검',
    englishName: 'Lute-Shaped Bronze Dagger',
    periodLabel: '청동기·고조선 · 기원전 8세기경',
    discoverySite: '만주 랴오닝 ~ 한반도 전역',
    material: '청동 · 조립식 동검',
    designation: '고조선 문화권의 대표 지표 유물',
    imageUrl: '/src/assets/images/artifact_bronze_dagger_1794806517161.jpg',
    defaultArtifactScript:
      '나는 전통 악기 비파를 닮은 아름다운 곡선을 가진 비파형 동검이야. 검신과 손잡이를 따로 주조해서 끼워 맞추는 특별한 방식으로 만들어졌지. 내가 발견되는 지역을 지도에 표시해 보면 고조선이 다스리던 넓은 세력 범위를 한눈에 알 수 있단다.',
    defaultCuratorScript:
      '우리나라 최초의 국가인 고조선의 세력 범위를 보여주는 핵심 유물, 비파형 동검입니다. 둥글게 곡선을 그리며 뻗어 나간 칼날 모양이 악기 비파를 닮아 붙은 이름이며, 지배층의 권위를 나타냈습니다.',
    defaultTtsVoice: 'Fenrir',
    defaultTtsStyle: 'Confident, heroic ancient leader voice in Korean',
    studyFacts: [
      '칼날의 가운데 부분이 비파 악기처럼 둥글게 돌출된 독특한 형태를 띠고 있습니다.',
      '고인돌, 미송리식 토기와 함께 고조선의 문화 범위를 알려주는 핵심 유물입니다.',
      '칼몸과 손잡이를 따로 제작하여 결합하는 조립식 기술이 특징입니다.',
    ],
    quiz: {
      question: '비파형 동검의 출토 지역을 통해 알 수 있는 역사적 사실은 무엇인가요?',
      options: [
        '신석기 시대 움집의 크기',
        '우리나라 최초의 국가 고조선의 문화와 세력 범위',
        '고려 청자의 수출 경로',
      ],
      correctIndex: 1,
      explanation: '비파형 동검은 고인돌과 함께 고조선의 세력 범위를 확인할 수 있는 중요한 지표 유물입니다.',
    },
  },
  {
    key: 'incense_burner',
    accessionNo: 'ARC.05',
    era: '삼국시대',
    name: '백제 금동대향로',
    englishName: 'Baekje Gilt-Bronze Incense Burner',
    periodLabel: '삼국시대 백제 · 6세기 후반',
    discoverySite: '충남 부여군 능산리 사지',
    material: '청동에 금 도금 (금동)',
    designation: '국보 제287호',
    imageUrl: '/src/assets/images/artifact_incense_burner_1794806517382.jpg',
    defaultArtifactScript:
      '나는 백제에서 만들어진 금동대향로야. 내 아래에는 역동적인 용이 입으로 연꽃 봉오리를 받치고 있고, 뚜껑에는 신선이 산다는 봉래산의 모습과 다섯 명의 악사가 연주하는 장면이 정교하게 새겨져 있지. 맨 꼭대기에서는 봉황이 날개를 활짝 펴고 백제의 평화를 노래하고 있단다.',
    defaultCuratorScript:
      '백제 금속 공예의 정수로 꼽히는 국보 제287호 백제 금동대향로입니다. 용과 연꽃, 신선 세계의 산봉우리와 다섯 악사, 그리고 정상에 선 봉황까지 불교와 도교의 사상이 하나의 예술 작품으로 조화를 이루고 있습니다.',
    defaultTtsVoice: 'Kore',
    defaultTtsStyle: 'Graceful, expressive Korean museum storyteller',
    studyFacts: [
      '용 모양 받침대, 연꽃 몸체, 산악 무늬 뚜껑, 봉황 장식의 네 부분으로 구성됩니다.',
      '뚜껑에는 피리, 비파, 북 등 다섯 가지 악기를 연주하는 5악사가 조각되어 있습니다.',
      '불교(연꽃)와 도교(신선 세계, 봉황) 사상이 어우러진 백제의 대표 문화유산입니다.',
    ],
    quiz: {
      question: '백제 금동대향로의 맨 꼭대기에서 날개를 펼치고 있는 상상의 새는 무엇인가요?',
      options: ['까치', '봉황', '부엉이'],
      correctIndex: 1,
      explanation: '향로 정상에는 평화와 상서로움을 상징하는 봉황이 여의주를 품고 날개를 펴고 있습니다.',
    },
  },
  {
    key: 'pensive_bodhisattva',
    accessionNo: 'ARC.06',
    era: '삼국시대',
    name: '금동미륵보살반가사유상',
    englishName: 'Gilt-Bronze Pensive Bodhisattva',
    periodLabel: '삼국시대 · 6~7세기',
    discoverySite: '국립중앙박물관 소장 (사유의 방)',
    material: '청동에 금 도금 (금동)',
    designation: '국보 제83호',
    imageUrl: '/src/assets/images/artifact_pensive_bodhisattva_1794806518524.jpg',
    defaultArtifactScript:
      '나는 오른쪽 다리를 왼쪽 무릎 위에 얹고 오른손 손가락을 뺨에 살짝 댄 채 깊은 생각에 잠긴 금동미륵보살반가사유상이야. 세상의 사람들이 괴로움 없이 행복하게 살 수 있는 길을 떠올리다 보니 어느새 입가에 잔잔한 미소가 번졌지. 화려한 장식보다 맑고 평온한 내 표정과 흐르는 듯한 옷 주름을 바라보며 잠시 마음을 쉬어가 보렴.',
    defaultCuratorScript:
      '삼국시대 불교 조각의 걸작인 국보 제83호 금동미륵보살반가사유상입니다. 반가부좌를 틀고 손가락을 뺨에 댄 사유의 자세와 신비로우면서도 온화한 미소가 보는 이의 마음을 사로잡습니다.',
    defaultTtsVoice: 'Zephyr',
    defaultTtsStyle: 'Serene, calm, compassionate voice in Korean',
    studyFacts: [
      '한쪽 다리를 다른 쪽 무릎에 올리고 턱이나 뺨에 손을 대고 사색하는 자세를 반가사유상이라고 합니다.',
      '단순하고 절제된 삼산관(세 개의 봉우리가 있는 관)과 유연한 옷 주름이 조화를 이룹니다.',
      '국보 제78호 반가사유상과 함께 한국을 대표하는 세계적인 조각 작품입니다.',
    ],
    quiz: {
      question: '금동미륵보살반가사유상의 이름에서 "반가사유"는 어떤 자세를 뜻할까요?',
      options: [
        '두 팔을 높이 들고 춤추는 자세',
        '한쪽 다리를 무릎 위에 올리고 손가락을 뺨에 대며 깊이 생각하는 자세',
        '칼을 들고 말을 타는 자세',
      ],
      correctIndex: 1,
      explanation: '반가부좌 자세로 앉아 중생을 구제할 방법을 깊이 사유(생각)하는 모습에서 유래한 이름입니다.',
    },
  },
  {
    key: 'dabotap_pagoda',
    accessionNo: 'ARC.07',
    era: '통일신라·고려',
    name: '불국사 다보탑',
    englishName: 'Dabotap Stone Pagoda',
    periodLabel: '통일신라 · 8세기 중엽',
    discoverySite: '경상북도 경주시 불국사',
    material: '화강암 석조 건축',
    designation: '국보 제20호',
    imageUrl: '/src/assets/images/artifact_dabotap_pagoda_1794806519903.jpg',
    defaultArtifactScript:
      '나는 경주 불국사 대웅전 앞마당에서 석가탑과 마주 서 있는 다보탑이야. 사각형 기단 위에서 팔각형과 원형으로 변신하는 내 모습을 보며 놀라는 친구들이 많지. 단단한 화강암을 마치 부드러운 나무처럼 섬세하게 깎아 네 방향의 계단과 난간을 만든 통일신라 석공들의 놀라운 기술이 내 안에 고스란히 담겨 있단다.',
    defaultCuratorScript:
      '통일신라 석조 건축 예술의 백미, 국보 제20호 불국사 다보탑입니다. 절제미가 돋보이는 석가탑과 대조를 이루며 화려한 계단, 팔각 지붕, 정교한 난간이 어우러진 독창적인 조형미를 자랑합니다.',
    defaultTtsVoice: 'Puck',
    defaultTtsStyle: 'Bright, enthusiastic Korean architecture tour guide',
    studyFacts: [
      '불국사 대웅전 앞에 석가탑(삼층석탑)과 나란히 서서 조화를 이룹니다.',
      '사각·팔각·원의 기하학적 형태가 층마다 변화하며 목조 건축의 느낌을 돌로 표현했습니다.',
      '대한민국 10원 주화 앞면의 주인공으로도 잘 알려져 있습니다.',
    ],
    quiz: {
      question: '경주 불국사 앞마당에서 다보탑과 나란히 서서 조화를 이루는 탑은 무엇인가요?',
      options: ['첨성대', '석가탑 (불국사 삼층석탑)', '미륵사지 석탑'],
      correctIndex: 1,
      explanation: '화려한 다보탑과 단아한 석가탑은 불국사 대웅전 앞에 나란히 세워져 완벽한 대비와 조화를 이룹니다.',
    },
  },
  {
    key: 'celadon_vase',
    accessionNo: 'ARC.08',
    era: '통일신라·고려',
    name: '청자 상감운학문 매병',
    englishName: 'Inlaid Celadon Maebyeong Vase',
    periodLabel: '고려시대 · 12세기 중엽',
    discoverySite: '전라북도 부안 등 고려 청자 가마터',
    material: '청자 · 상감 기법',
    designation: '국보 제68호',
    imageUrl: '/src/assets/images/artifact_celadon_vase_1794806519579.jpg',
    defaultArtifactScript:
      '나는 맑은 비취색 하늘을 날아오르는 학과 구름을 품은 고려 청자 상감운학문 매병이야. 도자기 표면을 깎아 홈을 판 뒤 하얀 흙과 붉은 흙을 메워 구워내는 고려만의 독창적인 상감 기법으로 태어났지. 풍만한 어깨에서 아래로 매끄럽게 떨어지는 내 곡선을 바라보면 고려 사람들의 우아한 미적 감각을 느낄 수 있을 거야.',
    defaultCuratorScript:
      '고려의 독창적인 도자기 장식 기법인 상감 기법이 절정에 달했던 시기의 걸작, 청자 상감운학문 매병입니다. 은은한 비색 유약 아래 흰색과 검은색으로 표현된 구름과 학의 무늬가 한 폭의 그림처럼 펼쳐집니다.',
    defaultTtsVoice: 'Kore',
    defaultTtsStyle: 'Elegant, warm Korean cultural curator',
    studyFacts: [
      '상감 기법은 표면에 무늬를 새겨 파낸 자리에 백토나 자토를 메워 넣고 유약을 발라 굽는 고려만의 독창적 기법입니다.',
      '매화 가지를 꽂기 좋은 좁은 입구와 풍만한 어깨 라인 때문에 매병이라 부릅니다.',
      '46마리의 학이 구름 사이를 자유롭게 날아가는 역동적인 구도가 돋보입니다.',
    ],
    quiz: {
      question: '청자 표면을 파낸 뒤 다른 색의 흙을 채워 넣어 무늬를 만드는 고려만의 기법은 무엇인가요?',
      options: ['상감 기법', '타제 기법', '주조 기법'],
      correctIndex: 0,
      explanation: '상감 기법은 금속 공예에서 쓰던 기술을 도자기에 응용해 발전시킨 고려 청자의 대표 기술입니다.',
    },
  },
];

export function createDefaultExhibits(museumId = 'local-draft', ownerId = 'local'): ExhibitData[] {
  return ARTIFACT_CATALOG.map((item, idx) => ({
    id: `exhibit_${item.key}`,
    museumId,
    ownerId,
    isPublished: false,
    artifactKey: item.key,
    era: item.era,
    name: item.name,
    periodLabel: item.periodLabel,
    imageUrl: item.imageUrl,
    voicePerspective: 'artifact',
    script: item.defaultArtifactScript,
    audioSource: 'tts',
    ttsVoice: item.defaultTtsVoice,
    ttsStyle: item.defaultTtsStyle,
    recordedAudioBase64: '',
    recordedMimeType: '',
    displayOrder: idx,
  }));
}

export function getArtifactTemplate(key: string): ArtifactTemplate | undefined {
  return ARTIFACT_CATALOG.find((a) => a.key === key);
}

import type { Project } from "@/types/project";
import type { Locale } from "./config";

type SkillGroup = {
  title: string;
  items: string[];
};

export type Dictionary = {
  profile: {
    name: string;
    role: string;
    email: string;
    summary: string;
    links: {
      github: string;
      blog: string;
    };
  };
  nav: {
    portfolio: string;
    overview: string;
    projects: string;
    openSource: string;
    skills: string;
    external: string;
    pagesLabel: string;
    collapsedLabel: string;
    expandSidebar: string;
    collapseSidebar: string;
  };
  home: {
    eyebrow: string;
    title: string;
    subtitle: string;
    slogan: {
      emphasis: string;
      body: string;
      action: string;
      closing: string;
      final: string;
    };
    proficiency: { text: string; projects: string[] }[];
    techFocus: {
      buildTitle: string;
      buildItems: string[];
      stackTitle: string;
      stacks: string[];
    };
    nodeTitles: {
      profile: string;
      links: string;
      techFocus: string;
    };
    canvas: {
      previousNode: string;
      nextNode: string;
      focusPreviousNode: string;
      focusNextNode: string;
      moveViewport: string;
      focusNode: string;
      zoomIn: string;
      zoomOut: string;
    };
    profileCard: {
      koreanName: string;
      englishName: string;
      experiences: Array<{
        icon: "school" | "company";
        title: string;
        detail: string;
        period: string;
      }>;
      certifications: Array<{
        title: string;
        issuer: string;
        date: string;
      }>;
      skills: string[];
    };
    projectSectionTitle: string;
    projectLinks: {
      overview: string;
      overviewTooltip: string;
      details: string;
      detailsTooltip: string;
    };
    featuredProjects: Array<{
      slug: string;
      title: string;
      description: string;
      highlights: string[];
      lead?: { headline: string; detail: string; role: string }; // 대표 카드용 핵심 성과
      stack: string[];
      iconSrc: string;
      iconAlt: string;
    }>;
    github: string;
    email: string;
    blog: string;
  };
  about: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
  };
  skills: {
    eyebrow: string;
    title: string;
    groups: SkillGroup[];
  };
  openSource: {
    eyebrow: string;
    title: string;
    description: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    description: string;
    cta: string;
  };
  projectsPage: {
    eyebrow: string;
    title: string;
    description: string;
    note: string;
  };
  projects: Project[];
};

const heogeon: Dictionary = {
  profile: {
    name: "Heo Geon",
    role: "Backend Developer",
    email: "rjs2337@naver.com",
    summary:
      "Spring Boot · Node.js 기반 백엔드 개발을 중심으로 API 설계, ERD · DB 모델링, 대규모 트래픽 처리, 비동기 · 재시도 구조를 만듭니다. 엠트리센에서 백엔드 인턴으로 API · DB 설계와 데이터 수집 · 가공 자동화를 담당했고, 구현 결과를 부하 시험과 데이터 대조로 검증해 믿을 수 있게 만드는 데 집중합니다.",
    links: {
      github: "https://github.com/HUHGEON",
      blog: "https://huhgeon.github.io",
    },
  },
  nav: {
    portfolio: "Portfolio",
    overview: "Overview",
    projects: "Projects",
    openSource: "Open Source",
    skills: "Skills",
    external: "External",
    pagesLabel: "Portfolio pages",
    collapsedLabel: "Collapsed portfolio navigation",
    expandSidebar: "사이드바 열기",
    collapseSidebar: "사이드바 닫기",
  },
  home: {
    eyebrow: "Backend · API · Database · Async · Realtime",
    title: "백엔드를 만들고, 데이터로 결과를 검증합니다.",
    subtitle: "저는 화면 뒤에서 데이터가 흐르는 구조를 설계하는 백엔드 개발자입니다.",
    slogan: {
      emphasis: "서비스의 가치는 결국 안정적인 서버와 좋은 데이터 설계에서 나옵니다.",
      body: "저는 화면 뒤에서 **데이터가 흐르는 구조**를 설계하는 일에 집중합니다.",
      action:
        "**API 설계와 ERD·DB 모델링**부터 캐싱 · 비동기 처리 · 장애 복구까지, 서버의 뒷단을 탄탄하게 만드는 것.",
      closing: "복잡한 요구사항을 **명확한 데이터 모델과 안정적인 API**로 풀어내는 것.",
      final: "그것이 제가 백엔드 개발자로서 추구하는 방향입니다.",
    },
    proficiency: [
      {
        text: "외부 시스템이 느리거나 실패해도 사용자 응답은 지켜야 할 때, 응답하는 순간과 외부에 등록이 서는 순간을 떼어 놓고 그 사이를 Transactional Outbox · SQS · 세대 재시도가 책임지게 합니다.",
        projects: ["nova"],
      },
      {
        text: "1인 1매 · 빈틈없는 순번 · 멱등 재전송처럼 경합에서 깨지기 쉬운 규칙은 앱 검사가 아니라 UNIQUE 제약과 행 잠금에 맡깁니다. 앱이 틀려도 두 번째 행은 DB가 거절합니다.",
        projects: ["nova", "coupon-yaho"],
      },
      {
        text: "교착과 경합은 고치기 전에 재현부터 합니다. 한쪽을 잠금 위에서 멈춰 세우는 시험으로 결함을 매번 같은 순서로 일으키고, 돌연변이 시험으로 그 시험이 결함을 정말 잡는지까지 봅니다.",
        projects: ["nova"],
      },
      {
        text: "수치가 이상하면 시스템보다 재는 쪽을 먼저 의심해, 잘린 지표 라벨과 CPU 수를 잘못 읽은 JVM 지표, 다른 컨테이너가 섞인 측정 환경을 걸러냈습니다.",
        projects: ["nova", "coupon-yaho"],
      },
      {
        text: "개선 효과는 평균이 아니라 포화 지점에서 봅니다. 팀이 재고 잠금을 조건부 원자 UPDATE로 바꾼 차이는 300 req/s 중앙값에선 보이지 않았고 500 req/s에서 p99 2,240 → 802ms로 드러났습니다.",
        projects: ["coupon-yaho"],
      },
      {
        text: "검증 결과 ‘0건’은 오류를 심어 두고 전부 찾았을 때만 믿습니다. 이력 534만 행을 재생하는 Spring Batch 검증기에 오류 700건을 심어 누락 0 · 오탐 0을 먼저 확인했습니다.",
        projects: ["coupon-yaho"],
      },
      {
        text: "WebFlux 이벤트 루프에서는 블로킹 호출 한 줄이 같은 루프의 연결을 전부 멈춥니다. MVC 앱과 함께 쓰는 채팅 모듈의 호출 방향을 ArchUnit 규칙으로 빌드에서 막고, Pod 간 전달은 Redis Pub/Sub 패턴 구독으로 중계합니다.",
        projects: ["live-chat"],
      },
      {
        text: "트랜잭션 경계는 애너테이션만 보고 믿지 않습니다. LLM 호출(최대 70초) 앞에서 트랜잭션을 끊어 커넥션을 먼저 돌려줬고, Spring Data가 트랜잭션을 열어 주지 않던 네이티브 INSERT에는 경계를 직접 그었습니다.",
        projects: ["haeyaji", "live-chat"],
      },
      {
        text: "LLM에는 해석만 맡기고 실행은 서버가 쥡니다. 키오스크는 한 문장에 섞인 여러 요청을 의도 배열로 받아 순서대로 실행했고, 해야지는 채점에서 가장 약했던 도메인 밖 거절을 모델 호출 전 규칙으로 옮겼습니다.",
        projects: ["voice-kiosk", "haeyaji"],
      },
      {
        text: "중복 방지와 만료 같은 규칙은 코드보다 인덱스에 둡니다. 좋아요 중복은 (user_id, post_id) 유니크 인덱스가 거절하고 스토리 만료는 TTL 인덱스가 맡으며, 컬렉션당 하나뿐인 text 인덱스는 추천에 쓰고 일반 검색은 regex로 나눴습니다.",
        projects: ["blog-platform"],
      },
    ],
    techFocus: {
      buildTitle: "What I Build",
      buildItems: [
        "대규모 트래픽 백엔드",
        "비동기 처리와 재시도",
        "ERD · DB 설계",
        "실시간 채팅 서버",
      ],
      stackTitle: "Primary Stack",
      stacks: ["Spring Boot", "MySQL", "Redis", "AWS SQS", "ECS Fargate"],
    },
    nodeTitles: {
      profile: "Profile",
      links: "Links",
      techFocus: "Expertise",
    },
    canvas: {
      previousNode: "이전 노드",
      nextNode: "다음 노드",
      focusPreviousNode: "이전 노드로 이동",
      focusNextNode: "다음 노드로 이동",
      moveViewport: "캔버스 보기 영역 이동",
      focusNode: "{node} 노드로 이동",
      zoomIn: "캔버스 확대",
      zoomOut: "캔버스 축소",
    },
    profileCard: {
      koreanName: "허건",
      englishName: "HEO GEON",
      experiences: [
        {
          icon: "school",
          title: "명지대학교",
          detail: "컴퓨터공학과",
          period: "2020 ~ 2026",
        },
        {
          icon: "company",
          title: "엠트리센",
          detail: "백엔드 개발 인턴",
          period: "2025 ~ 2026",
        },
        {
          icon: "school",
          title: "LG U+ 유레카",
          detail: "백엔드 과정 수료",
          period: "2026.04 ~ 10",
        },
      ],
      certifications: [
        { title: "정보처리기사", issuer: "한국산업인력공단", date: "2026.12" },
        { title: "SQL 개발자 (SQLD)", issuer: "한국데이터산업진흥원", date: "2025.06" },
      ],
      skills: ["Spring Boot", "MySQL", "AWS"],
    },
    projectSectionTitle: "Projects",
    projectLinks: {
      overview: "↗",
      overviewTooltip: "프로젝트 메인 페이지로 이동",
      details: "Project details",
      detailsTooltip: "{project} 상세 페이지로 이동",
    },
    featuredProjects: [
      {
        slug: "nova",
        title: "스마트폰 사전예약 (NOVA)",
        description:
          "오픈 10초에 5,000명이 몰리는 스마트폰 사전예약 서비스입니다. 예약을 확정하는 외부 예약 시스템이 평균 0.5초 걸리고 20건에 1건 실패해서, 접수 완료와 외부 등록 완료를 떼어 놓고 그 사이를 Outbox · SQS · 재시도로 책임지게 했습니다.",
        lead: {
          headline:
            "접수와 외부 등록을 떼어 놓아 10초에 5,000명이 몰려도 서버 오류 0건",
          detail:
            "10분 동안 요청 12만 8천 건 · 0.5초를 넘긴 요청 0.0102% · 접수 응답 113ms(7건 중앙값)",
          role: "담당: 회원 인증 · 상품 · 리뷰 · 장바구니 · 럭키드로우 · 공통 모듈(JWT 검증 · 읽기 캐시)",
        },
        highlights: [
          "커밋 677/1,420 최다 기여, 장바구니 교착은 재현 시험으로 진짜 원인을 가려 수정",
          "합산 지표로는 고르게 보이던 catalog 네 대 중 한 대만 스레드 상한 200에 막힌 것을 태스크별로 쪼개 찾고 ALB 분배를 처리 중 요청이 적은 쪽으로 변경. 시험 계획의 입장 속도 가정이 틀려 842명이 fail로 끊기던 판정도 실제 설정값으로 고침",
        ],
        stack: [
          "Java 25",
          "Spring Boot 4.1",
          "MySQL 8.4",
          "Valkey",
          "AWS SQS",
          "ECS Fargate",
        ],
        iconSrc: "",
        iconAlt: "스마트폰 사전예약 NOVA 아이콘",
      },
      {
        slug: "coupon-yaho",
        title: "선착순 쿠폰 발급 시스템",
        description:
          "통신사 브랜드데이 선착순 쿠폰 발급 시스템입니다. 모든 발급이 재고 행 하나의 잠금을 차례로 지나가는 것이 병목이라 팀은 잠금 구간을 줄이는 쪽으로 MySQL 락 → 조건부 원자 UPDATE → Redis Lua 선점 → 적응형 대기열 순으로 구조를 바꿨고, 저는 발급 결과를 이력 재생 배치로 검증했습니다.",
        lead: {
          headline: "‘0건’을 믿기 전에 오류 700건을 심어 전부 찾는지부터 확인",
          detail: "이력 534만 행 재생 · 기대 검출 800행 중 누락 0 · 오탐 0",
          role: "담당: 검증 배치 · 시드 생성기 · 부하 시험 결과 DB 대조",
        },
        highlights: [
          "오류 700건을 심은 데이터로 누락 0 · 오탐 0을 확인한 534만 행 이력 검증 배치. 검출 결과를 개수가 아니라 집합으로 양방향 대조해 누락과 오탐을 따로 셈",
          "팀이 바꾼 재고 잠금(FOR UPDATE → 조건부 원자 UPDATE)의 효과를 부하 시험 결과와 DB를 대조해 검증. 300 req/s 중앙값은 세 구현 모두 3.4~4.0ms로 같았고, 차이는 500 req/s에서 중앙값 1초 이상 회차 4/7 → 0/7로 드러남",
        ],
        stack: ["Java 21", "Spring Boot", "Spring Batch", "MySQL", "Redis", "Kafka"],
        iconSrc: "",
        iconAlt: "선착순 쿠폰 발급 시스템 아이콘",
      },
      {
        slug: "voice-kiosk",
        title: "음성인식 키오스크",
        description:
          "음성과 터치로 메뉴를 주문하고 추천받는 키오스크 서비스입니다. NLP 서버가 STT 텍스트의 의도(intents)를 gpt-4o-mini로 해석하고 오케스트레이터로 API 서버를 호출합니다. 한 문장에 여러 요청이 섞여도 의도 배열로 나눠 API 서버가 순서대로 실행하게 넘깁니다.",
        highlights: [
          "클라이언트는 NLP 서버만 부르고 의도 해석과 API 호출은 서버가 맡는 2단 구조 설계",
          "‘카페라떼 빼고 아메리카노 추가하고 결제’ 같은 한 문장을 의도 배열로 나눠 순차 실행으로 바꾸고, 메뉴 교체는 삭제와 추가 두 의도로 분해",
        ],
        stack: ["FastAPI", "gpt-4o-mini", "Express", "MongoDB", "Swagger"],
        iconSrc: "/logos/voice-kiosk.png",
        iconAlt: "음성인식 키오스크 로고",
      },
      {
        slug: "live-chat",
        title: "라이브 커머스 채팅 서버",
        description:
          "라이브 커머스 방송의 실시간 채팅 서버를 혼자 맡고 있습니다. WebFlux 이벤트 루프 위에서 WebSocket으로 메시지를 받고 Redis Pub/Sub으로 다른 Pod에 중계하며, 블로킹 호출 한 줄이 루프를 멈추지 않도록 MVC 앱과 함께 쓰는 모듈의 호출 방향을 ArchUnit 규칙으로 막았습니다.",
        highlights: [
          "네이티브 INSERT에 트랜잭션이 안 열려 강퇴가 전부 500이던 것을 찾아 경계를 직접 그음",
          "동시 강퇴에서 밴 만료를 마지막에 쓴 쪽이 이기던 것을 남은 TTL 비교와 SET을 한 번의 Lua EVAL로 묶어, 도착 순서와 관계없이 더 긴 만료가 남게 해결",
        ],
        stack: ["Spring", "WebFlux", "WebSocket", "Redis", "MongoDB"],
        iconSrc: "",
        iconAlt: "라이브 커머스 채팅 서버 아이콘",
      },
      {
        slug: "haeyaji",
        title: "해야지 (haeyaji)",
        description:
          "날씨와 시간대, 위치를 보고 ‘오늘 뭐 하면 좋을지’를 실제 장소와 함께 추천하는 투두 앱입니다. 추천 엔진인 NLP 서버를 혼자 개발하고 백엔드의 날씨 · 추천 · 개인화 · 알림 도메인을 맡았습니다.",
        highlights: [
          "시나리오 채점으로 가장 약한 묶음(도메인 밖 거절)을 찾아, 프롬프트로 시키던 거절을 모델 호출 전 규칙으로 옮김",
          "상세 추천은 중앙값 13초, 최대 70초. open-in-view를 꺼 둬 트랜잭션 경계가 곧 커넥션을 쥐는 시간이므로, DB 조립 트랜잭션을 호출 전에 끝내 LLM이 답하는 동안 커넥션을 돌려줌",
        ],
        stack: ["FastAPI", "Ollama · EXAONE", "Spring Boot", "MySQL", "Redis"],
        iconSrc: "/logos/haeyaji.png",
        iconAlt: "해야지 로고",
      },
      {
        slug: "media-inference",
        title: "엠트리센 인턴 · 사내 실무",
        description:
          "인턴 기간의 사내 실무 3건(백엔드 프로토타입 · 데이터 분석 자동화 · QA)을 기술 위주로 정리했습니다. (도메인·세부는 대외비)",
        highlights: [
          "외부 서버 두 곳을 Promise.all로 동시에 부르고, 목록은 커서 페이지네이션과 쓰기 시 캐시 무효화로 처리하는 백엔드 파이프라인 개발",
          "핸들러에 섞여 있던 외부 호출 · DB · 캐시를 떼어 내 mock으로 끊고 테스트 케이스 194개 작성. 반복되던 조사용 엑셀 작업은 스스로 Streamlit 대시보드 2종으로 자동화",
        ],
        stack: ["Node.js", "Express", "Python", "Streamlit", "pandas", "Jest"],
        iconSrc: "",
        iconAlt: "엠트리센 인턴 아이콘",
      },
    ],
    github: "GitHub",
    email: "Email",
    blog: "Tech Blog",
  },
  about: {
    eyebrow: "About",
    title: "안정적인 서버와 잘 설계된 데이터 구조를 만드는 백엔드 개발자입니다.",
    paragraphs: [
      "Spring Boot · Node.js 백엔드를 중심으로 API 설계, ERD · DB 모델링, 대규모 트래픽 처리, 비동기 · 재시도 구조를 만듭니다.",
      "엠트리센에서 백엔드 인턴으로 API·DB 구조 설계와 데이터 수집·가공 자동화를 맡았습니다. 팀·개인 프로젝트에서는 트래픽이 몰리고 외부가 실패하는 조건을 먼저 정해 두고 그 조건을 버티는 구조를 만들었습니다.",
      "구현 결과를 부하 시험과 데이터 대조로 검증해 믿을 수 있게 만드는 개발을 지향합니다.",
    ],
  },
  skills: {
    eyebrow: "Skills",
    title: "주요 기술 스택",
    groups: [
      {
        title: "Language",
        items: ["Java", "JavaScript", "Python"],
      },
      {
        title: "Backend",
        items: [
          "Spring Boot",
          "Spring WebFlux",
          "Spring Batch",
          "Node.js",
          "Express",
          "FastAPI",
        ],
      },
      {
        title: "Data",
        items: ["MySQL", "MongoDB", "Redis", "Valkey", "QueryDSL"],
      },
      {
        title: "Async",
        items: ["AWS SQS", "Kafka"],
      },
      {
        title: "Infra",
        items: ["ECS Fargate", "Terraform", "Atlantis", "Docker", "GitHub Actions"],
      },
      {
        title: "Monitor",
        items: ["Grafana", "OpenTelemetry", "Prometheus"],
      },
      {
        title: "Testing",
        items: ["k6", "Testcontainers", "JUnit", "Jest"],
      },
    ],
  },
  openSource: {
    eyebrow: "Open Source",
    title: "팀·개인 프로젝트로 백엔드 구조를 직접 설계합니다.",
    description:
      "스마트폰 사전예약, 선착순 쿠폰 발급, 라이브 커머스 채팅처럼 도메인이 다른 백엔드를 설계 · 구현하며 API · 데이터 모델 · 동시성 · 비동기 처리 구조를 직접 다뤄 왔습니다.",
  },
  contact: {
    eyebrow: "Contact",
    title: "백엔드·데이터 설계 중심의 협업에 관심이 있습니다.",
    description:
      "안정적인 서버와 좋은 데이터 설계로 서비스의 뒷단을 만드는 일에 관심이 있습니다. 프로젝트, 협업, 채용 관련 연락은 이메일 또는 GitHub로 확인할 수 있습니다.",
    cta: "이메일 보내기",
  },
  projectsPage: {
    eyebrow: "Projects",
    title: "저는 **안정적인 서버**와 **좋은 데이터 설계**로 서비스의 뒷단을 만듭니다.",
    description:
      "**Spring Boot · Node.js 기반의 백엔드**를 중심으로 **API 설계**, **ERD·DB 모델링**, **동시성 제어**, **비동기 처리와 재시도**를 구현하며,\n요구사항을 명확한 데이터 모델과 API로 풀어내는 개발을 지향합니다.",
    note: "이 페이지에서는 그렇게 만들어 온 주요 프로젝트를 소개합니다.\n설계 근거와 측정값은 프로젝트별 상세 페이지에서 확인할 수 있습니다.",
  },
  projects: [
    {
      slug: "nova",
      title: "스마트폰 사전예약 (NOVA)",
      type: "팀 프로젝트",
      description:
        "오픈 10초에 5,000명이 몰리는 스마트폰 사전예약 서비스입니다. 예약을 확정하는 외부 예약 시스템이 평균 0.5초 걸리고 20건에 1건 실패하기 때문에, 접수 완료와 외부 등록 완료를 분리하고 Transactional Outbox · SQS · 세대 재시도로 그 사이를 책임지게 했습니다. 서비스 8개와 배치 2개를 ECS Fargate에 올리고 Terraform · Atlantis로 운영했습니다.",
      href: "https://github.com/Nova-Grandis",
      stack: [
        "Java 25",
        "Spring Boot 4.1",
        "MySQL 8.4",
        "Valkey",
        "AWS SQS",
        "ECS Fargate",
        "Terraform",
        "k6",
      ],
      featured: true,
    },
    {
      slug: "coupon-yaho",
      title: "선착순 쿠폰 발급 시스템",
      type: "팀 프로젝트",
      description:
        "통신사 브랜드데이 선착순 쿠폰 발급 시스템(쿠폰 야호~)입니다. 팀은 재고 행 잠금을 FOR UPDATE에서 조건부 원자 UPDATE로 바꿔 500 req/s 성공 응답 p99를 2,240ms → 802ms로 줄였고, 저는 이력 534만 행을 재생하는 검증 배치를 만들어 오류 700건을 심은 데이터로 검증기부터 시험했습니다.",
      href: "https://github.com/coupon-yaho",
      stack: [
        "Java 21",
        "Spring Boot",
        "Spring Batch",
        "MySQL",
        "Redis",
        "Kafka",
        "k6",
      ],
      featured: true,
    },
    {
      slug: "voice-kiosk",
      title: "음성인식 키오스크",
      type: "팀 프로젝트",
      description:
        "음성과 터치로 메뉴를 주문하고 추천받는 키오스크 서비스입니다. NLP 서버가 gpt-4o-mini로 STT 텍스트를 의도(intents)와 필터로 해석한 뒤 오케스트레이터로 API 서버를 호출하는 2단 구조이고, 한 문장에 섞인 여러 요청은 의도 배열로 나눠 순서대로 실행합니다. NLP 서버를 설계하고 구현했습니다.",
      href: "https://github.com/Say-It-It-s-OK",
      stack: ["FastAPI", "gpt-4o-mini", "Express", "MongoDB", "Swagger"],
      featured: true,
    },
    {
      slug: "live-chat",
      title: "라이브 커머스 채팅 서버",
      type: "팀 프로젝트",
      description:
        "라이브 커머스 방송의 실시간 채팅 서버입니다. WebFlux 이벤트 루프 위에서 WebSocket으로 메시지를 받고 Redis Pub/Sub으로 다른 Pod에 중계합니다(best-effort). 권한 → 레이트리밋 → 욕설 마스킹 → 저장 → 발행을 비용이 낮은 검사부터 한 파이프라인에 세웠고, 강퇴는 요청 본문이 아니라 저장된 메시지를 근거로 판정합니다.",
      href: "https://github.com/sago-panda/sapari-be/tree/feature/SPR-16",
      stack: ["Java 21", "Spring WebFlux", "WebSocket", "Redis", "MongoDB"],
      featured: true,
    },
    {
      slug: "haeyaji",
      title: "해야지 (haeyaji)",
      type: "팀 프로젝트",
      description:
        "날씨와 시간대, 위치를 보고 ‘오늘 뭐 하면 좋을지’를 실제 장소와 함께 추천하는 투두 앱입니다. 추천 엔진(NLP)을 혼자 개발했고 백엔드에서는 날씨 중계 · 추천 게이트웨이 · 개인화 학습 · 알림 도메인을 맡았습니다. 모델을 키우는 대신 LLM이 판단하는 범위를 규칙과 RAG로 좁혔습니다.",
      href: "https://github.com/haeyaji",
      stack: [
        "FastAPI",
        "Ollama · EXAONE",
        "Spring Boot",
        "MySQL",
        "Redis",
        "QueryDSL",
      ],
      featured: true,
    },
    {
      slug: "blog-platform",
      title: "Blog Platform 백엔드",
      type: "개인 프로젝트",
      description:
        "인증, 게시글, 댓글, 좋아요, 팔로우, 쪽지, 스토리를 갖춘 블로그 플랫폼 백엔드 개인 프로젝트입니다. 인증은 엔드포인트마다 미들웨어 3종 중 하나를 골라 붙이고, 좋아요 중복과 스토리 만료는 코드 대신 유니크 · TTL 인덱스가 지키게 했습니다. 유사글은 mecab-ya로 뽑은 명사로 text 인덱스 검색을 합니다.",
      href: "https://github.com/HUHGEON/Blog-Platform",
      stack: ["Express", "MongoDB", "JWT", "mecab-ya", "Multer"],
      featured: false,
    },
    {
      slug: "zogakzip",
      title: "조각집 (ZOGAKZIP)",
      type: "팀 프로젝트",
      description:
        "그룹 > 게시글 > 이미지 계층의 추억 기록 서비스 백엔드를 2인 팀으로 개발했습니다. 게시글 API와 이미지 업로드, 한국 시간(KST) 응답 처리를 맡았고 활동 기반 배지 시스템은 팀이 함께 만들었습니다.",
      href: "https://github.com/HUHGEON/CODEIT-ZOGAKZIP",
      stack: ["Node.js", "Express", "MongoDB", "Multer", "moment-timezone"],
      featured: false,
    },
    {
      slug: "media-inference",
      title: "엠트리센 인턴 · 사내 실무",
      type: "엠트리센 인턴 · 2025.08\u00A0~\u00A02026.01",
      description:
        "인턴 기간의 사내 실무 3건(백엔드 프로토타입 · 데이터 분석 자동화 · QA)을 기술 위주로 정리했습니다. 원본 데이터 전처리 → 외부 서버 2곳 병렬 연동 → 결과 저장·캐싱 백엔드 파이프라인과 데이터 분석·시각화 대시보드 2종(Python·Streamlit·pandas)을 개발하고 백엔드는 테스트 케이스 194개로 검증했습니다. 사내에서 타사 앱을 직접 테스트하고 테스트 보고서로 정리·보고하는 QA 업무도 자주 맡았습니다. (도메인·세부 기능·정량 성과는 대외비)",
      href: "",
      stack: [
        "Node.js",
        "Express",
        "Python",
        "Streamlit",
        "pandas",
        "MongoDB",
        "Redis",
        "Jest",
      ],
      featured: true,
    },
  ],
};

export const dictionaries: Record<Locale, Dictionary> = {
  ko: heogeon,
  en: heogeon,
};

export function getDictionary(locale: Locale = "ko") {
  return dictionaries[locale];
}

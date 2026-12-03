import type {
  CanvasEdge,
  CanvasNode,
  CanvasNodeSide,
} from "@/components/canvas/workflow-canvas";
import { archFrameHeightForKey } from "@/components/pages/project-detail/arch-dimensions";
import type { Project } from "@/types/project";
import type { ProjectDetailCanvasDefinition } from "./types";

type ArchNode = {
  id: string;
  label: string;
  sub?: string;
  icon?: string; // filename under /icons/tech, without path
  emphasis?: boolean; // key node -> accent-tinted (mention) card
  col: number; // grid column (0..)
  row: number; // grid row (0..)
};

type ArchEdge = {
  from: string;
  to: string;
  bi?: boolean; // bidirectional
};

type Architecture = {
  nodes: ArchNode[];
  edges: ArchEdge[];
  steps: string[]; // friendly numbered walk-through
};

type TechChoice = {
  name: string;
  reason: string;
};

export type HeoProjectDetail = {
  logo?: string;
  hook: string;
  description: string;
  role: string;
  period?: string; // 본인 커밋 기준 기간 (진행 중 포함)
  evidence?: { label: string; href: string }[]; // 주장 옆 공개 근거 링크
  demo?: {
    title: string;
    video: string; // 자동재생 반복 mp4
    poster: string;
    fullLength?: boolean; // 전체 시연본 — 자동재생 · 무음 · 반복을 끄고 소리를 살린다
    width: number;
    height: number;
    youtubeId?: string; // 없으면 원본 링크 대신 videoUrl 사용
    videoUrl?: string;
    caption?: string; // 무엇을 봐야 하는지
    steps?: { say: string; result: string }[]; // GIF 속 발화 → 처리 결과
  }; // 시연 GIF + 원본 영상
  award?: string;
  repoNote?: string;
  diagramKey?: string; // when set, render the rich ArchitectureDiagram instead of the grid
  benchmarkTitle?: string; // 측정 결과 표 제목 (PDF)
  benchmarkUnit?: string; // 측정 표 단위 꼬리표 (PDF). 기본 "ms", 단위가 섞이면 "" 로 끈다
  infraDiagramKey?: string; // 두 번째 다이어그램 — 서비스 구조와 따로 보여 줄 인프라 구성
  infraSteps?: string[]; // 인프라 다이어그램 아래에 붙는 설명
  works?: { title: string; desc: string; stack: string[] }[]; // résumé-style experience page
  qa?: string;
  goals?: string[]; // 프로젝트 목표
  features?: { emoji?: string; title: string; desc: string }[]; // 주요 기능 카드 그리드
  metrics?: { value: string; label: string; note?: string }[]; // 핵심 수치 (hero)
  cases?: {
    title: string; // 이력서에 옮길 한 줄
    causes: string[]; // 문제 원인
    solutions: string[]; // 해결 과정
    checks?: string[]; // 검증
    links?: { label: string; href: string }[]; // 이 사례의 근거
    results: string[]; // 결과
  }[]; // 문제 해결 사례
  versions?: {
    version: string;
    title: string;
    status: string; // 구현 · 실험 · 설계
    problem: string;
    choice: string; // 이 방식을 고른 이유
    tradeoff: string;
    metric?: string;
    next?: string; // 다음 버전으로 넘어간 이유
  }[]; // 버전별 발전 과정
  benchmark?: {
    caption: string;
    headers: string[];
    rows: { cells: string[]; highlight?: boolean }[];
    bar?: { column: number; max: number; label: string }; // inline magnitude bar
    footnote?: string;
  }; // 측정 결과 표
  shots?: {
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
  }[]; // 자체 섹션으로 보여 줄 화면 캡처
  shotsTitle?: string;
  shotsLead?: string;
  benchmarkShots?: {
    src: string;
    alt: string;
    caption: string;
    width: number;
    height: number;
  }[]; // 측정 결과 표 아래 근거 화면
  architecture: Architecture;
  problemTitle: string;
  problems: string[];
  solutions: string[];
  progressTitle?: string;
  progress?: string[];
  results: string[];
  lessons: string;
  techChoices: TechChoice[];
};

const TECH_ICON: Record<string, string> = {
  fastapi: "fastapi",
  nodejs: "nodejs",
  openai: "openai",
  ollama: "ollama",
  mongodb: "mongodb",
  redis: "redis",
  database: "database",
};

const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];

// architecture grid geometry (percent of the 2000x1400 base canvas)
const ARCH_X0 = 13;
const ARCH_Y0 = 36;
const ARCH_COL = 14.5;
const ARCH_ROW = 13;
const ARCH_W = 12.5;

// ---- unified layout widths / columns (percent of the 2000-wide base) ----
// Common, repeated components share one size so the page reads as a system.
const W_PROSE = 84; // intro summary (kept wide for a paragraph)
const W_LIST = 78; // bulleted lists (동작 흐름 / 목표)
const W_INFO = 44; // compact meta card (역할 · 스택 · 링크)
const HALF_W = 41; // any 2-column body block
const COL_L = 13; // left column x
const COL_R = 56; // right column x

function chips(items: string[]) {
  return items.map((item) => `\`${item}\``).join(" ");
}

// Estimate a 2-column (HALF_W) body's rendered height as a % of the 1400 base,
// from its bullet text. Korean glyphs render wider than Latin/digits/symbols,
// so a Korean-heavy column (해결 과정 6개 등) is taller than its raw char count
// suggests — weight accordingly so it never collides with the next section.
function colHeightPct(items: string[]): number {
  const units = items.reduce((sum, item) => {
    let w = 0;
    for (const ch of item) w += /[가-힣]/.test(ch) ? 1 : 0.45;
    return sum + w;
  }, 0);
  return units * 0.056;
}

function archSides(a: ArchNode, b: ArchNode): [CanvasNodeSide, CanvasNodeSide] {
  if (a.row === b.row) return a.col <= b.col ? ["right", "left"] : ["left", "right"];
  return b.row > a.row ? ["bottom", "top"] : ["top", "bottom"];
}

export function buildHeoProjectDetail(
  project: Project,
  detail: HeoProjectDetail,
): ProjectDetailCanvasDefinition {
  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];

  // --- summary (boxed) then info (boxed) stacked below ---
  nodes.push({
    id: "summary",
    kind: "note",
    appearance: "default",
    order: 1,
    x: COL_L,
    y: 6,
    width: W_PROSE,
    markdown: [
      `# ${project.title}`,
      "",
      `**${detail.hook}**`,
      "",
      detail.description,
    ].join("\n"),
  });

  // --- info card ---
  const infoLines: string[] = [`- :company: ${detail.role}`];
  if (detail.award) infoLines.push(`- :package: ${detail.award}`);
  infoLines.push(`- :stack: ${chips(project.stack)}`);
  if (project.href) {
    infoLines.push(
      `- :github: [GitHub|${project.title} 저장소로 이동](${project.href})`,
    );
  } else if (detail.repoNote) {
    infoLines.push(`- :github: ${detail.repoNote}`);
  }
  nodes.push({
    id: "info",
    kind: "note",
    order: 2,
    x: COL_L,
    y: 18.5,
    width: W_INFO,
    markdown: infoLines.join("\n"),
  });

  // --- résumé-style experience page (optional arch diagram + work cards + QA) ---
  if (detail.works) {
    let worksY = 35;
    if (detail.diagramKey) {
      nodes.push({
        id: "arch-title",
        kind: "note",
        appearance: "transparent",
        order: 3,
        x: 13,
        y: 30,
        width: 60,
        markdown: "# 인턴 아키텍처 · 서버 통신",
      });
      nodes.push({
        id: "arch-diagram",
        kind: "note",
        appearance: "transparent",
        excludeFromSequence: true,
        order: 4,
        x: 13,
        y: 35,
        width: 67,
        diagramKey: detail.diagramKey,
        markdown: "",
      });
      nodes.push({
        id: "exp-title",
        kind: "note",
        appearance: "transparent",
        order: 5,
        x: 13,
        y: 93,
        width: 60,
        markdown: "# 사내 실무 · 기술 중심",
      });
      worksY = 98;
    } else {
      nodes.push({
        id: "exp-title",
        kind: "note",
        appearance: "transparent",
        order: 3,
        x: 13,
        y: 30,
        width: 60,
        markdown: "# 사내 실무 · 기술 중심",
      });
    }
    // 2-column grid: work cards + QA card flow as 2 per row (2 + 2)
    const cw = HALF_W;
    const colX = [COL_L, COL_R];
    const rowH = 21;
    detail.works.forEach((w, i) => {
      nodes.push({
        id: `work-${i}`,
        kind: "note",
        appearance: "default",
        order: 6 + i,
        x: colX[i % 2],
        y: worksY + Math.floor(i / 2) * rowH,
        width: cw,
        markdown: `## ${w.title}\n\n${w.desc}\n\n${chips(w.stack)}`,
      });
    });
    if (detail.qa) {
      const i = detail.works.length;
      nodes.push({
        id: "qa",
        kind: "mention",
        order: 6 + detail.works.length,
        x: colX[i % 2],
        y: worksY + Math.floor(i / 2) * rowH,
        width: cw,
        markdown: `## QA · 테스트\n\n${detail.qa}`,
      });
    }
    return { nodes, edges };
  }

  // --- architecture: title + 2D topology + edges ---
  nodes.push({
    id: "architecture-title",
    kind: "note",
    appearance: "transparent",
    order: 3,
    x: 13,
    y: 30,
    width: 40,
    markdown: "# Architecture",
  });

  let afterFlowY: number;

  if (detail.diagramKey) {
    // rich zone-grouped diagram — frame hugs the content, so place the flow
    // node right below the (per-diagram) frame height.
    const archFrameH = archFrameHeightForKey(detail.diagramKey);
    const archHeightPct = (archFrameH / 1400) * 100;
    nodes.push({
      id: "arch-diagram",
      kind: "note",
      appearance: "transparent",
      excludeFromSequence: true,
      order: 4,
      x: 13,
      y: 35,
      width: 67,
      height: archFrameH,
      diagramKey: detail.diagramKey,
      markdown: "",
    });
    const flowY = 35 + archHeightPct + 3;
    nodes.push({
      id: "flow",
      kind: "note",
      excludeFromSequence: true,
      order: 5,
      x: COL_L,
      y: flowY,
      width: W_LIST,
      markdown: [
        "## 동작 흐름",
        ...detail.architecture.steps.map((step, i) => `- ${CIRCLED[i] ?? "-"} ${step}`),
      ].join("\n"),
    });
    afterFlowY = flowY + 11 + detail.architecture.steps.length * 2.3;
  } else {
    const archById = new Map(detail.architecture.nodes.map((n) => [n.id, n]));
    let maxRow = 0;
    detail.architecture.nodes.forEach((node) => {
      maxRow = Math.max(maxRow, node.row);
      const iconName = node.icon ? (TECH_ICON[node.icon] ?? node.icon) : undefined;
      nodes.push({
        id: `arch-${node.id}`,
        kind: node.emphasis ? "mention" : "note",
        appearance: "default",
        excludeFromSequence: true,
        ...(iconName
          ? { icon: { src: `/icons/tech/${iconName}.svg`, alt: node.label } }
          : {}),
        x: ARCH_X0 + node.col * ARCH_COL,
        y: ARCH_Y0 + node.row * ARCH_ROW,
        width: ARCH_W,
        height: 78,
        markdown: node.sub ? `**${node.label}**\n\n${node.sub}` : `**${node.label}**`,
      });
    });
    detail.architecture.edges.forEach((edge, i) => {
      const a = archById.get(edge.from);
      const b = archById.get(edge.to);
      if (!a || !b) return;
      const [fromSide, toSide] = archSides(a, b);
      edges.push({
        id: `arch-edge-${i}`,
        from: { nodeId: `arch-${edge.from}`, side: fromSide },
        to: { nodeId: `arch-${edge.to}`, side: toSide },
        directed: !edge.bi,
        bidirectional: edge.bi,
      });
    });

    const flowY = ARCH_Y0 + (maxRow + 1) * ARCH_ROW + 3;
    nodes.push({
      id: "flow",
      kind: "note",
      excludeFromSequence: true,
      order: 4,
      x: COL_L,
      y: flowY,
      width: W_LIST,
      markdown: [
        "## 동작 흐름",
        ...detail.architecture.steps.map((step, i) => `- ${CIRCLED[i] ?? "-"} ${step}`),
      ].join("\n"),
    });
    afterFlowY = flowY + 6 + detail.architecture.steps.length * 2.3;
  }

  // running order + vertical cursor for every section below the architecture
  let ord = 5;
  let sectionY = afterFlowY;

  // --- goals (optional) ---
  if (detail.goals && detail.goals.length > 0) {
    nodes.push({
      id: "goals-title",
      kind: "note",
      appearance: "transparent",
      order: ord++,
      x: 13,
      y: sectionY,
      width: 40,
      markdown: "# 프로젝트 목표",
    });
    nodes.push({
      id: "goals",
      kind: "mention",
      order: ord++,
      x: COL_L,
      y: sectionY + 4,
      width: W_LIST,
      markdown: detail.goals.map((item) => `- ${item}`).join("\n"),
    });
    sectionY += 5 + detail.goals.length * 2.4 + 2;
  }

  // --- key features grid (optional) — 3-up cards, replaces screenshot gallery ---
  if (detail.features && detail.features.length > 0) {
    nodes.push({
      id: "features-title",
      kind: "note",
      appearance: "transparent",
      order: ord++,
      x: 13,
      y: sectionY,
      width: 40,
      markdown: "# 주요 기능",
    });
    const perRow = 3;
    const fw = 27;
    const fstep = fw + 2.5;
    const rowH = 9;
    detail.features.forEach((feature, index) => {
      const col = index % perRow;
      const row = Math.floor(index / perRow);
      const glyph = feature.emoji ? `${feature.emoji} ` : "";
      nodes.push({
        id: `feature-${index}`,
        kind: "note",
        appearance: "feature",
        excludeFromSequence: true,
        x: 13 + col * fstep,
        y: sectionY + 5 + row * rowH,
        width: fw,
        markdown: `## ${glyph}${feature.title}\n\n${feature.desc}`,
      });
    });
    sectionY += 4 + Math.ceil(detail.features.length / perRow) * rowH + 2;
  }

  const problemY = sectionY;

  // --- problem / solution (2 columns) ---
  nodes.push({
    id: "problem-title",
    kind: "note",
    appearance: "transparent",
    order: ord++,
    x: 13,
    y: problemY,
    width: 40,
    markdown: `# ${detail.problemTitle}`,
  });
  nodes.push({
    id: "problem",
    kind: "note",
    order: ord++,
    x: COL_L,
    y: problemY + 4,
    width: HALF_W,
    markdown: detail.problems.map((item) => `- ${item}`).join("\n"),
  });

  nodes.push({
    id: "solution-title",
    kind: "note",
    appearance: "transparent",
    order: ord++,
    x: COL_R,
    y: problemY,
    width: 40,
    markdown: "# 해결 과정",
  });
  const solutionMarkdown = detail.solutions.map((item) => `- ${item}`);
  if (detail.progress && detail.progress.length > 0) {
    solutionMarkdown.push("");
    solutionMarkdown.push(`### ${detail.progressTitle ?? "현재 진행"}`);
    solutionMarkdown.push(...detail.progress.map((item) => `- ${item}`));
  }
  nodes.push({
    id: "solution",
    kind: "note",
    order: ord++,
    x: COL_R,
    y: problemY + 4,
    width: HALF_W,
    markdown: solutionMarkdown.join("\n"),
  });

  // Place the result/lessons row below the taller of the two columns, using a
  // content-aware height estimate + a comfortable gap (never cramped).
  const solutionEst =
    colHeightPct(detail.solutions) +
    (detail.progress && detail.progress.length > 0
      ? colHeightPct(detail.progress) + 3
      : 0);
  const resultY =
    problemY + 4 + Math.max(colHeightPct(detail.problems), solutionEst) + 5.5;

  // --- result / lessons (2 columns) ---
  nodes.push({
    id: "result-title",
    kind: "note",
    appearance: "transparent",
    order: ord++,
    x: 13,
    y: resultY,
    width: 40,
    markdown: "# 결과",
  });
  nodes.push({
    id: "result",
    kind: "mention",
    order: ord++,
    x: COL_L,
    y: resultY + 4,
    width: HALF_W,
    markdown: detail.results.map((item) => `- ${item}`).join("\n"),
  });

  nodes.push({
    id: "lessons-title",
    kind: "note",
    appearance: "transparent",
    order: ord++,
    x: COL_R,
    y: resultY,
    width: 40,
    markdown: "# 배운 점",
  });
  nodes.push({
    id: "lessons",
    kind: "note",
    order: ord++,
    x: COL_R,
    y: resultY + 4,
    width: HALF_W,
    markdown: detail.lessons,
  });

  const techY = resultY + 15;

  // --- tech choices ---
  nodes.push({
    id: "tech-title",
    kind: "note",
    appearance: "transparent",
    order: ord++,
    x: 13,
    y: techY,
    width: 40,
    markdown: "# 기술 선택 이유",
  });
  detail.techChoices.forEach((choice, index) => {
    nodes.push({
      id: `tech-${index}`,
      kind: "note",
      appearance: "feature",
      order: ord++,
      x: index % 2 === 0 ? COL_L : COL_R,
      y: techY + 4 + Math.floor(index / 2) * 12,
      width: HALF_W,
      markdown: `## ${choice.name}\n\n${choice.reason}`,
    });
  });

  return { nodes, edges };
}

// ------------------------------------------------------------------
// Per-project content — 실제 GitHub 저장소 코드를 근거로 작성 (허위 없음)
// ------------------------------------------------------------------

export const HEO_PROJECT_DETAILS: Record<string, HeoProjectDetail> = {
  nova: {
    diagramKey: "nova",
    infraDiagramKey: "nova-infra",
    infraSteps: [
      "서비스 하나의 요구를 service.yml 한 장에 적으면 Terraform 이 보안 그룹 · IAM 역할 · DB 계정 · ALB 경로를 함께 만든다. 적지 않은 호출 대상과 큐는 보안 그룹과 IAM 에서 막힌다",
      "최대 대수 × 커넥션 풀이 RDS 연결 한도를 넘으면 plan 단계에서 적용이 멈춘다. 서비스를 늘리다 DB 연결이 넘치는 설정은 적용되지 않는다",
      "dev 에 머지되면 검사를 다시 돌고, 통과하면 GitHub App 이 main 으로 승격한다. main push 가 Flyway 마이그레이션을 먼저 실행한 뒤 바뀐 서비스만 배포한다",
      "앱은 전부 Fargate Spot 이다. 관측 스택만 EC2 인데, WAL 과 TSDB 가 재시작에도 남는 디스크에 있어야 하고 Fargate 디스크는 태스크와 함께 사라지기 때문이다",
      "단일 AZ · NAT 인스턴스 · 인터페이스 엔드포인트 끔은 모두 비용 결정이고, 되돌리는 변수를 코드에 남겨 두었다",
    ],
    hook: "접수 완료와 외부 등록 완료를 떼어 놓아 오픈 10초에 5,000명이 몰려도 접수는 바로 끝내고, 느리거나 실패하는 외부 등록은 끝까지 책임지는 사전예약 시스템입니다.",
    description:
      "LG유플러스 유레카 최종 융합 프로젝트에서 7인 팀이 만든 스마트폰 사전예약 서비스입니다. 예약을 최종 확정하는 외부 예약 시스템은 평균 0.5초가 걸리고 20건에 1건은 실패합니다. 두 일을 한 트랜잭션에 묶으면 둘 다 무너지므로, 사용자에게 응답을 돌려주는 순간과 외부에 등록이 서는 순간을 떼어 놓고 그 사이를 Transactional Outbox · SQS · 세대 재시도가 책임지게 했습니다. 서비스 8개와 배치 2개를 ECS Fargate 에 올리고 Terraform · Atlantis 로 운영했습니다. 저는 백엔드 저장소 커밋 677/1,420 으로 최다 기여했고 회원 인증 · 상품 · 리뷰 · 장바구니 · 럭키드로우와 공통 모듈(JWT 검증 · 읽기 캐시)을 맡았습니다.",
    role: "백엔드 · 인증 · 상품 · 장바구니 · 드로우 · 공통 모듈 (7인 팀)",
    period: "2026.09 ~ 10",
    evidence: [
      {
        label: "Nova-Grandis 조직 (저장소 8개 공개)",
        href: "https://github.com/Nova-Grandis",
      },
      {
        label: "백엔드 모노레포 · 설계 문서",
        href: "https://github.com/Nova-Grandis/be",
      },
      {
        label: "부하 시험 도구 (Go · k6)",
        href: "https://github.com/Nova-Grandis/nova-loadtest",
      },
      {
        label: "인프라 (Terraform · Atlantis)",
        href: "https://github.com/Nova-Grandis/nova-infra",
      },
    ],
    demo: {
      title: "운영 환경 시연 · 6분 03초",
      video: "/demos/nova-full.mp4",
      poster: "/demos/nova.jpg",
      fullLength: true,
      width: 1920,
      height: 1080,
      caption:
        "자막과 음성이 있는 전체 시연본입니다. 운영 환경을 그대로 썼고, 구매자 화면과 관리자 화면을 나란히 띄워 같은 사건을 양쪽에서 봅니다. 접수가 끝난 순간에도 외부 등록은 아직 대기 중이라는 것이 이 시스템의 핵심입니다.",
      steps: [
        {
          say: "0:22 시연 조건",
          result:
            "외부 예약 시스템 Mock 을 과제 조건인 평균 0.5초 · 실패 5% 로 걸고 시작한다",
        },
        {
          say: "0:30 오픈 몰림",
          result:
            "부하 도구가 사람을 밀어 넣는 동안 관리자 화면의 대기 인원이 2,619명에서 4,822명으로 늘고, 구매자는 자기 순번을 본다",
        },
        {
          say: "2:00 처리 서버 장애",
          result:
            "외부 등록을 맡는 워커를 모두 내려도 접수는 계속된다. 첫 시도는 응답을 받지 못한 채 끝난다",
        },
        {
          say: "2:56 두 번 등록됐을까",
          result:
            "같은 멱등키로 외부 원장을 조회해 등록이 한 건뿐임을 확인한다. 응답을 못 받은 것과 등록이 안 된 것은 다르다",
        },
        {
          say: "3:52 운영 현황",
          result:
            "10분 구간 요청 12만 8천 건, 서버 오류 0건, 0.5초를 넘긴 요청 0.0102%",
        },
        {
          say: "4:08 DLQ 와 재처리",
          result:
            "재시도로도 넘기지 못한 메시지를 따로 모아 두고, 외부를 정상으로 돌린 뒤 관리자가 다시 보낸다",
        },
      ],
    },
    metrics: [
      {
        value: "113ms",
        label: "몰릴 때 접수 응답",
        note: "7건 중앙값(64~319ms) · 5,000명이 들어오는 중 · 클라이언트 왕복 측정",
      },
      {
        value: "0건",
        label: "10초에 5,000명, 서버 오류",
        note: "10분 동안 요청 12만 8천 건 · 0.5초를 넘긴 요청 0.0102%",
      },
      {
        value: "4/4 → 0/4",
        label: "동시 접수 데드락",
        note: "REPEATABLE READ 4회 전부 교착 · READ COMMITTED 4회 전부 통과",
      },
      {
        value: "677 / 1,420",
        label: "백엔드 저장소 커밋",
        note: "최다 기여 · 시험 4,088개 · 마이그레이션 80개",
      },
    ],
    cases: [
      {
        title:
          "장바구니 주문과 결제 반영이 재고 행을 반대 순서로 잠그던 교착을 재현 시험으로 찾아 수정, 처음 의심한 원인은 범인이 아니었음을 시험으로 가려냄",
        links: [
          {
            label: "재고 잠금 순서 통합 (PR #161)",
            href: "https://github.com/Nova-Grandis/be/pull/161",
          },
        ],
        causes: [
          "앞 주문의 재고 반환과 새 주문의 재고 확보를 각각 따로 정렬해 두 번 잠가, 두 경로가 같은 옵션 두 개를 반대 순서로 집을 수 있었음",
          "잠금 정렬에 쓰던 UUID.compareTo 가 부호 있는 비교라 DB 의 BINARY(16) 바이트 순서와 어긋날 수 있었음",
        ],
        solutions: [
          "반환과 확보를 옵션별 순증감 하나로 합쳐 바이트 오름차순으로 한 번만 잠그게 변경",
          "비교기를 부호 없는 비교로 바꿔 DB 의 ORDER BY option_id 와 같은 순서를 보장",
        ],
        checks: [
          "한쪽이 첫 행을 쥔 채 상대가 그 잠금에서 기다리는 것을 PROCESSLIST 로 확인한 뒤 놓아 주는 결정적 재현 시험 작성",
          "지금 시각의 UUID v7 에서는 compareTo 와 바이트 순서가 같아 통합 시험으로 두 원인을 가를 수 없다는 사실을 코드 주석과 시험에 남김",
        ],
        results: [
          "교착을 실제로 만든 원인은 '따로 두 번 정렬' 쪽이었고, compareTo 는 상위 비트가 1인 id 에서만 드러나는 아직 터지지 않은 결함이었음",
          "개인 기술 정리 문서에 compareTo 를 재현된 원인으로 적어 둔 것을 코드 기준으로 정정",
        ],
      },
      {
        title:
          "빈 장바구니에 동시에 담으면 상한 50줄을 넘기던 결함을 멈춤 주입 시험으로 재현해 수정",
        links: [
          {
            label: "동시 수정 결함 수정 (PR #172)",
            href: "https://github.com/Nova-Grandis/be/pull/172",
          },
        ],
        causes: [
          "같은 회원의 장바구니 쓰기는 그 회원의 줄 전부를 FOR UPDATE 로 잠가 직렬화하는데, 빈 장바구니에는 잠글 줄이 없어 아무것도 잠기지 않음",
          "빈 장바구니를 읽고 멈춘 담기와 그사이 50줄을 담은 요청이 겹치면 51줄이 됨",
        ],
        solutions: [
          "넣은 뒤 같은 트랜잭션에서 다시 잠가 세고 50을 넘으면 롤백",
          "같은 옵션·보증 조합은 UNIQUE, 수량은 CHECK 1~99 로 DB 가 최종 보장",
        ],
        checks: [
          "고치기 전에는 실패하고 고친 뒤에는 통과하는 멈춤 주입 재현 시험을 먼저 작성",
        ],
        results: ["동시 담기에서 400 응답과 50줄로 끝남"],
      },
      {
        title:
          "읽기 캐시 세대 키가 사라지면 지운 줄 알았던 옛 값이 되살아나던 것을 Valkey 재현으로 찾아 수정",
        links: [
          {
            label: "캐시 세대 소실·복원 대응 (PR #332)",
            href: "https://github.com/Nova-Grandis/be/pull/332",
          },
          {
            label: "목록·카테고리 캐시를 메모리로 (PR #253)",
            href: "https://github.com/Nova-Grandis/be/pull/253",
          },
        ],
        causes: [
          "목록·검색은 조건마다 키가 달라 쓰기 한 번에 키를 전부 찾아 지울 수 없어, 값 키에 세대 번호를 넣고 커밋 뒤에만 번호를 올리는 방식을 씀",
          "세대 키가 제거 정책이나 노드 재시작으로 사라지면 0 부터 다시 시작해, 이미 저장돼 있던 옛 세대의 값이 다시 유효해짐",
          "스냅샷에서 DUMP·RESTORE 로 되돌린 경우에도 같은 문제가 발생",
        ],
        solutions: [
          "없는 세대는 0 이 아니라 현재 시각에서 시작하게 하고, 본 번호보다 작아진 세대는 본 번호 + 1 로 올림",
          "세대 올리기가 실패하면 메모리에 미뤄 두고 재시도",
        ],
        checks: [
          "Valkey 9 에서 세대 키 삭제와 DUMP·RESTORE 복원을 모두 재현",
          "돌연변이 시험으로 보정 로직을 빼면 시험이 떨어지는지 확인",
        ],
        results: [
          "세대 소실과 스냅샷 복원 뒤에도 옛 값이 나오지 않음",
          "같은 계열 작업에서 목록·카테고리 캐시를 Redis 에서 인스턴스 메모리로 옮김 (같은 조건 측정 목록 1.05ms → 0.005ms, 카테고리 0.40ms → 0.001ms)",
        ],
      },
      {
        title:
          "부하 시험에서 catalog 네 대 중 한 대만 막히는 것을 태스크별 지표로 확인해 ALB 분배를 바꾸고, 대시보드 CPU 50%가 실제로는 포화였다는 것을 팀이 함께 찾아냄",
        links: [
          {
            label: "ALB 를 처리 중 요청이 적은 태스크로 (PR #194)",
            href: "https://github.com/Nova-Grandis/nova-infra/pull/194",
          },
          {
            label: "팀의 후속 hotfix · JVM CPU 인식과 용량 (PR #195)",
            href: "https://github.com/Nova-Grandis/nova-infra/pull/195",
          },
        ],
        causes: [
          "증설 뒤에도 느린 응답이 남아 처음에는 증설이 늦은 것으로 판단",
          "태스크별로 보니 네 대 중 한 대만 톰캣 처리 중 요청 200(스레드 상한)에 걸려 막혔고 나머지 세 대는 0.5초 초과 0%",
          "팀이 같이 확인한 결과 Fargate 가 1 vCPU 태스크에 CPU 2개를 보여 줘서 JVM CPU 지표가 포화에서도 0.50 에 멈춰 있었음",
        ],
        solutions: [
          "ALB 분배를 라운드로빈에서 처리 중 요청이 적은 태스크로 보내는 방식으로 변경",
          "팀이 이어서 catalog 를 2 vCPU 로 올리고 -XX:ActiveProcessorCount 를 고정, 공개 GET 을 CloudFront 가 캐시하게 함",
        ],
        checks: [
          "가용 영역 차이는 host.name IP 로 확인해 배제",
          "대상별 요청 수를 세어 새로 뜬 태스크에 몰린 것이 아님을 확인 (원래 태스크 12.7만·10.3만 대 새 태스크 3.4만·4.8만)",
          "처음엔 'Redis 시간 초과로 목록이 DB 로 몰린다'로 설명했으나, 코드를 보니 목록·카테고리는 Redis 가 아니라 인스턴스 메모리 캐시였음",
        ],
        results: [
          "변경 뒤 실행에서 분 단위 p95 9~29ms. 같은 PR 에 CDN 캐시도 함께 들어가 ALB 분배 단독 효과는 따로 떼어 적지 않았다",
          "합산 지표만 봤으면 네 대가 고르게 일하는 것으로 보였다. 태스크 단위로 쪼개 본 것이 원인을 찾은 지점이다",
        ],
      },
      {
        title:
          "5,000명 시험에서 842명이 처리 기한에 끊긴 원인이 시스템이 아니라 시험 계획의 가정이었음을 찾아 판정 기준을 실제 설정값 기반으로 수정",
        links: [
          {
            label: "처리 기한을 실제 입장 속도로 계산 (PR #19)",
            href: "https://github.com/Nova-Grandis/nova-loadtest/pull/19",
          },
        ],
        causes: [
          "시험 계획이 대기열 입장 속도를 초당 150명으로 가정하고 처리 기한을 3분 40초로 잡음",
          "운영 관리자 설정은 초당 20명이었고, 5,000명이 입장만 하는 데 250초가 필요",
          "줄에 남은 842명이 기한에 끊겨 시스템 문제가 아닌데도 fail 로 판정",
        ],
        solutions: [
          "워크플로가 입장 속도를 입력으로 받아 최소 처리 시간·기한·판정 구간을 그 값으로 계산하게 변경",
        ],
        checks: ["입장 속도 20 으로 기한 7분 16초를 계산해 같은 5,000명 시험 재실행"],
        results: [
          "분 단위 p95 29~61ms, p99 177~211ms, 5xx 0.00% 로 통과",
          "시험 도구가 시스템을 잘못 판정하던 것을 잡았다. 이후 실행부터 판정 기준이 운영 설정을 따라간다",
        ],
      },
    ],
    versions: [
      {
        version: "v1",
        title: "오토스케일링에 맡김",
        status: "구현",
        problem: "오픈 순간의 유입을 지표 기반 자동 증설이 받아 주기를 기대",
        choice:
          "CPU·요청 수 지표로 ECS 서비스를 자동 증설. 운영 비용이 들지 않고 평상시에는 충분",
        tradeoff: "증설 판단이 1분 지표 기준이라 10초짜리 몰림에는 반응 자체가 늦음",
        metric: "60초 몰림이 끝난 뒤에야 새 태스크가 뜸 (10-22 시험)",
        next: "몰림이 끝난 뒤 증설되는 구조로는 오픈 순간을 받을 수 없음",
      },
      {
        version: "v2",
        title: "회차 일정에 맞춘 사전 증설",
        status: "구현",
        problem: "지표를 보고 늘리는 방식은 10초 몰림보다 항상 늦음",
        choice:
          "회차 오픈 15분 전부터 예상 방문자 수를 기준으로 대기열·접수 서비스 대수를 미리 올림. 몰림이 오기 전에 용량이 서 있게 하는 것이 유일한 대책이라고 판단",
        tradeoff:
          "예상 방문자 수가 비어 있는 회차는 1대로 계산돼 아무것도 늘지 않음. 실제로 그 상태에서 대기열 1대가 포화해 503 이 210건 발생",
        metric: "대기열 2 vCPU 1대가 초당 약 500건 진입에 CPU 87~98%",
        next: "앞단 대수만 늘려서는 뒤쪽 접수 서버가 받을 수 있는 양을 모름",
      },
      {
        version: "v3",
        title: "접수 가용량 기반 입장 속도",
        status: "구현",
        problem: "대기열이 뒤쪽 접수 서버 용량을 모른 채 사람을 들여보냄",
        choice:
          "접수 서버 태스크가 공유 저장소에 초당 처리 가능 수를 적고, 대기열 리더가 그 합으로 전체 입장 속도 상한을 1초마다 다시 계산",
        tradeoff:
          "입장 속도가 접수 서버의 자기 보고에 기대므로, 보고값이 실제 처리량과 어긋나면 입장 속도도 같이 어긋난다",
        metric:
          "입장 속도 20 으로 10초에 5,000명을 넣어 서버 오류 0건 · 분 단위 p95 29~61ms (1회)",
      },
    ],
    goals: [
      "오픈 10초에 5,000명이 몰려도 접수를 받아내고, 외부 등록이 느리거나 실패해도 예약을 최종 상태까지 보낸다",
      "같은 요청이 여러 번 와도, 서버가 중간에 죽어도 예약이 두 번 생기거나 사라지지 않는다",
      "운영 중 생긴 어긋남을 사람이 발견하기 전에 정합성 검사가 먼저 찾아낸다",
    ],
    features: [
      {
        title: "입장 대기열",
        desc: "Redis ZSET 과 Lua 로 순서를 원자적으로 매기고, 리더 한 대가 1초마다 상품별 입장 속도를 나눈다. 입장권은 HMAC 서명이라 접수 서버가 저장소를 보지 않고 검증한다",
      },
      {
        title: "사전예약 접수",
        desc: "회원당 진행 중 예약 1건은 생성 칼럼 UNIQUE, 모델별 빈틈없는 순번은 회차 행 잠금, 재전송은 멱등키 UNIQUE 가 막는다. 앱이 틀려도 두 번째 행은 DB 가 거절한다",
      },
      {
        title: "비동기 확정 처리",
        desc: "예약 · 작업 · 이벤트를 한 트랜잭션에 커밋하고 커밋 뒤 발행한다. 워커는 DB 를 쓰지 않고 시도 횟수를 메시지에 싣고 다니며, 응답을 모른 차례 다음에는 다시 등록하지 않고 같은 키로 먼저 조회한다",
      },
      {
        title: "정합성 검사",
        desc: "한 스냅샷 트랜잭션에서 예약을 읽고 외부 원장 목록과 맞대어 19종을 대조한다. 외부 쪽 최근 변경은 판정을 미뤄 진행 중인 정상 건을 어긋남으로 잡지 않는다",
      },
      {
        title: "주문 · 결제",
        desc: "재고는 조건부 UPDATE 와 DB CHECK 로 초과 판매를 막고, 결제는 외부 결제사를 부르기 전에 UNIQUE 로 두 번째 승인 시작 자체를 차단한다",
      },
      {
        title: "인프라와 배포",
        desc: "서비스 하나의 요구를 service.yml 한 장에 적으면 Terraform 이 보안 그룹 · IAM 역할 · DB 계정 · ALB 경로를 함께 만든다. 적지 않은 호출 대상과 큐는 보안 그룹과 IAM 에서 막히고, 최대 대수 × 커넥션 풀이 DB 연결 한도를 넘으면 plan 단계에서 적용이 멈춘다. dev 에 머지되면 검사를 다시 돌고 통과할 때만 main 으로 승격해 마이그레이션을 먼저 실행한 뒤 바뀐 서비스만 배포한다",
      },
      {
        title: "관측",
        desc: "앱은 관측 저장소로 바로 보내지 않고 별도 게이트웨이를 거친다. 게이트웨이가 개인정보를 가리고, 샘플링하기 전에 요청 수와 오류율을 먼저 집계해 버려진 트레이스까지 세고, 그다음 꼬리 샘플링을 한다. 관측 서버를 다시 배포하는 동안에는 메모리 큐에 들고 최대 15분까지 재시도해 배포 한 번으로 데이터가 사라지지 않는다",
      },
      {
        title: "동시성 검증",
        desc: "경합을 결정적으로 재현한다. 한쪽을 잠금 위에서 멈춰 세우고 PROCESSLIST 로 상대가 그 잠금을 기다리는 것을 확인한 뒤 놓아 주는 시험을 먼저 쓰고, 그다음 고친다. 재고 교착 · 빈 장바구니 51줄 · 리프레시 토큰 8중 회전이 모두 이 방식으로 운영 전에 잡혔다",
      },
      {
        title: "시험 환경",
        desc: "모듈 13곳에 시험 4,088개와 마이그레이션 80개가 CI 필수 검사로 돈다. Testcontainers 로 실제 MySQL 8.4 에 붙어 격리 수준과 갭 락까지 그대로 겪고, ArchUnit 이 모듈 경계와 잠금 순서를 코드로 강제하며, 돌연변이 시험이 시험 자체가 결함을 잡아내는지 확인한다",
      },
      {
        title: "럭키드로우",
        desc: "추첨 전에 외부가 받은 응모 수와 결제 완료 수를 대조해 같을 때만 추첨을 요청하고, 결과 반영은 조건부 UPDATE 하나라 한 번만 반영된다",
      },
    ],
    architecture: {
      nodes: [],
      edges: [],
      steps: [
        "오픈 순간 몰린 요청은 대기열이 Redis ZSET 에 줄로 세우고, 리더 한 대가 1초마다 상품별 입장 속도를 나눠 차례가 된 사람에게 120초짜리 HMAC 입장권을 준다",
        "접수 서버는 입장권을 저장소 조회 없이 서명만으로 확인하고, 회차 행을 잠가 순번을 매긴 뒤 예약 · 등록 작업 · Outbox 이벤트를 한 트랜잭션에 커밋한다. 여기까지가 사용자가 기다리는 구간이다",
        "커밋 직후 Outbox 가 SQS 로 발행하고, 놓친 행은 릴레이가 주워 보낸다. 큐는 11개이고 전부 DLQ 를 달고 있다",
        "워커가 외부 예약 시스템에 등록한다. DB 를 쓰지 않고 시도 횟수를 메시지에 싣고 다니며, 응답을 모르면 다음 차례에 같은 키로 먼저 조회해 두 번 등록되지 않게 한다. 세대를 다 쓰면 DLQ 로 가고 관리자가 재처리한다",
        "주문 · 상품 · 회원 서비스는 같은 엣지를 거쳐 들어오고, 결제 결과와 드로우 결과도 SQS 로 흐른다",
        "배치가 매일 예약과 외부 원장을 대조하고 재고 장부를 맞춰, 운영 중 생긴 어긋남을 사람보다 먼저 찾는다",
        "서비스는 모두 service.yml 한 장으로 선언하고 Terraform 과 Atlantis 가 적용한다. 지표 · 로그 · 트레이스는 앱에서 바로 보내지 않고 게이트웨이를 한 번 거쳐 자체 운영 LGTM 으로 들어간다",
      ],
    },
    problemTitle: "",
    problems: [],
    solutions: [],
    benchmarkTitle: "오픈 몰림 부하 측정",
    benchmark: {
      caption:
        "5,000명을 10초에 밀어 넣은 시험(k6, 도착률 고정 초당 500명)의 1분 단위 진행 값입니다. 대기열 입장 속도를 운영 설정과 같은 초당 20명으로 두고 처리 기한을 7분 16초로 계산했습니다.",
      headers: ["경과", "초당 처리", "p95", "p99", "5xx", "남은 VU"],
      rows: [
        { cells: ["1:00", "746.3", "39ms", "177ms", "0.00%", "4,082"] },
        { cells: ["2:00", "505.8", "29ms", "181ms", "0.00%", "2,887"] },
        { cells: ["3:00", "452.4", "30ms", "181ms", "0.00%", "1,687"] },
        { cells: ["4:01", "316.5", "61ms", "211ms", "0.00%", "286"], highlight: true },
      ],
      footnote:
        "부하 발생기 k6 태스크 6대(4 vCPU) · 대기열 8대 · 접수 5대(촬영 전 수동 상향) · RDS db.t4g.large 단일 AZ · Valkey cache.t4g.small 1노드. 같은 10분 구간을 Grafana 로 보면 요청 12만 8천 건, 5xx 0건, 0.5초 초과 0.0102% 입니다. 이 회차의 외부 Mock 은 정상 조건(지연 200ms · 실패 0)이었고, 외부 지연과 실패는 따로 걸어 재처리를 확인했습니다.",
    },
    shotsTitle: "장애를 걸어 보면",
    shotsLead:
      "이 시스템이 풀려고 한 문제는 몰림이 아니라 외부가 느리거나 실패할 때 예약을 어떻게 끝까지 보내느냐다. 그래서 운영 환경에서 외부 예약 시스템의 실패율을 100% 로 올려 놓고, 접수가 계속되는지 · 사용자가 무엇을 보는지 · 끝내 실패한 건을 어떻게 되살리는지를 확인했다.",
    shots: [
      {
        src: "/shots/nova-fault-1.jpg",
        alt: "관리자 Mock 설정 화면에서 실패율을 100% 로 올린 모습",
        caption:
          "외부 예약 시스템의 실패율을 100% 로 올린다. 지연과 실패율은 관리자 화면에서 바로 바꾸고, 바뀐 설정은 설정 버전으로 남는다. 운영 중인 서비스에 고장을 일부러 거는 것이다.",
        width: 1600,
        height: 1000,
      },
      {
        src: "/shots/nova-fault-2.jpg",
        alt: "100% 실패 중에 접수한 구매자의 예약 처리 중 화면",
        caption:
          '같은 시각 구매자 화면. 외부 등록이 한 건도 성공하지 못하는 중인데 예약 접수는 이미 완료이고, 다음 단계만 진행 중이다. 화면은 "실패하면 자동으로 다시 시도하는 중이니 화면을 닫아도 돼요" 라고 말한다. 접수와 외부 등록을 떼어 놓았기 때문에 외부 장애가 사용자 응답으로 번지지 않는다.',
        width: 1600,
        height: 1000,
      },
      {
        src: "/shots/nova-fault-3.jpg",
        alt: "DEAD_LETTER 로 넘어간 건을 관리자가 재처리하는 화면",
        caption:
          "재시도를 다 쓰면 그냥 버리지 않고 사람에게 넘긴다. 12번 시도 · 30분 6초 뒤 DEAD_LETTER 로 넘어간 1건이 운영 대시보드 맨 위에 뜨고, 외부를 정상으로 돌린 뒤 재처리하기 한 번으로 등록이 끝났다. 실패를 잃지 않는 것이 이 구조의 목적이다.",
        width: 1600,
        height: 1000,
      },
    ],
    benchmarkShots: [
      {
        src: "/shots/nova-grafana-summary.png",
        alt: "Grafana nova 개요의 몰림 10분 구간 요약 수치",
        caption:
          "위 표의 근거. 몰림이 지난 10분(11:02~11:12)을 Grafana 에서 다시 본 것이다. 요청 128K, 5xx 건수 0 · 비율 0%, 0.5초를 넘긴 요청 0.0102%, 지금 5xx 를 내는 서비스 0.",
        width: 1800,
        height: 241,
      },
      {
        src: "/shots/nova-grafana-5xx-p95.png",
        alt: "서비스별 5xx 와 p95 응답 시간",
        caption:
          "같은 구간을 서비스별로 쪼갠 것. 5xx 는 전 구간 0 이고, 응답 시간이 가장 높은 선은 외부 예약 시스템이다. 외부가 얼마나 걸리든 사용자가 기다리는 접수(preorder)는 200ms 아래로 유지된다. 두 선의 간격이 접수와 외부 등록을 떼어 놓은 결과다. 대기열은 입장이 끝나는 11:09 에 한 번 솟았다가 내려온다. 점선은 0.5초 기준선.",
        width: 1800,
        height: 552,
      },
    ],
    results: [],
    lessons:
      "가장 많이 배운 것은 계기를 먼저 의심해야 한다는 것입니다. 대기열이 느릴 때 공용 저장소를 두 번 의심했지만 두 번 다 측정으로 배제됐고 원인은 앱의 CPU 포화였습니다. 대시보드가 CPU 50% 라고 하던 태스크는 실제로는 포화 상태였고, '1만 명 중 0명 처리'라는 결과는 시스템이 아니라 수집 설정이 라벨을 잘라낸 탓이었습니다. 숫자가 이상하면 시스템보다 재는 쪽을 먼저 보는 습관이 생겼고, 그래서 이 페이지의 수치에도 측정 조건을 같이 적었습니다. 반대로 동시성 결함은 운영에서 터지기 전에 재현 시험으로 먼저 잡을 수 있었는데, 멈춤을 주입해 경합을 결정적으로 재현하는 시험을 먼저 쓰고 고치는 순서가 효과적이었습니다.",
    techChoices: [
      {
        name: "AWS SQS · Transactional Outbox",
        reason:
          "접수 트랜잭션 안에서 외부를 부르지 않으려고 이벤트를 같은 트랜잭션에 적고 커밋 뒤 발행. 큐마다 DLQ 를 달아 실패를 잃지 않게 함",
      },
      {
        name: "MySQL 8.4 · 생성 칼럼",
        reason:
          "1인 1매 · 순번 · 멱등키의 최종 보장을 앱이 아니라 DB 제약에 둠. 부분 인덱스가 없어 조건부 유일은 생성 칼럼 + UNIQUE 로 표현",
      },
      {
        name: "READ COMMITTED",
        reason:
          "없는 행을 잠금 읽기로 확인한 뒤 INSERT 하는 절차가 REPEATABLE READ 에서 갭 락으로 교착. 실측 4회 전부 교착, READ COMMITTED 4회 전부 통과",
      },
      {
        name: "Valkey · Lua",
        reason:
          "대기열 순서 매기기와 입장 커서를 한 스크립트 안에서 원자적으로 처리. Redis 호환이면서 같은 노드 타입 기준 20% 저렴",
      },
      {
        name: "RS256 · JWKS",
        reason:
          "공유 비밀이면 검증하는 모든 서비스가 발급도 할 수 있고, 공개키를 설정에 고정하면 키 교체 때 전부 재배포해야 함",
      },
      {
        name: "ECS Fargate · Terraform · Atlantis",
        reason:
          "서비스 하나의 요구를 파일 하나에 적으면 보안 그룹 · IAM · DB 계정 · 경로가 함께 생성되게 하고, 최대 대수 × 풀 이 DB 연결 한도를 넘으면 plan 단계에서 막히게 함",
      },
      {
        name: "Testcontainers · ArchUnit",
        reason:
          "격리 수준과 갭 락은 DB 가 정하는 동작이라 실제 MySQL 에서만 드러난다. 잠금 순서처럼 사람이 지켜야 하는 규칙은 관례 대신 시험으로 강제한다",
      },
      {
        name: "k6 · OpenTelemetry · LGTM",
        reason:
          "운영 환경을 실제로 때려 보고 그 순간의 트레이스 · 지표 · 프로파일을 같이 보려고 자체 운영. 판정은 태스크별 요약이 아니라 전체 히스토그램으로 계산",
      },
    ],
  },

  "voice-kiosk": {
    logo: "/logos/voice-kiosk.png",
    diagramKey: "voice-kiosk",
    hook: "자유발화 한 문장에 담긴 여러 요청을 순서대로 처리하는 음성 주문 백엔드입니다.",
    description:
      "음성과 터치로 메뉴를 주문하고 추천받는 키오스크 서비스입니다. NLP 서버가 STT 텍스트를 LLM으로 의도(intents)와 필터로 해석하고 오케스트레이터로서 API 서버를 호출해 받은 응답을 클라이언트에 돌려주는 2단 백엔드 구조입니다. 저는 NLP 서버를 맡았고 API 서버(추천·주문·장바구니·Swagger)는 팀원이 구현했습니다.",
    role: "NLP 서버 설계·주도 · API 연동",
    period: "2025.03 ~ 2025.06",
    demo: {
      title: "음성 대화로 추천부터 결제까지 (2.5배속)",
      video: "/demos/voice-kiosk.mp4",
      poster: "/demos/voice-kiosk.jpg",
      width: 360,
      height: 642,
      youtubeId: "QMuGDGB1Jsw",
      caption:
        "한 번의 주문 대화를 이어서 진행한 장면입니다. NLP 서버가 발화마다 의도를 해석해 추천 · 옵션 선택 · 장바구니 · 결제로 연결합니다.",
      steps: [
        { say: "“인기 메뉴 보여 줘”", result: "추천 의도 → 인기 메뉴 목록 표시" },
        {
          say: "“아이스 아메리카노 미디움 사이즈로 주문해 줘”",
          result: "주문 의도 + 온도·크기 옵션 추출 → 장바구니 담기",
        },
        {
          say: "“미디움으로 해 줘”",
          result:
            "이어서 담은 카페라떼의 사이즈를 묻는 안내에 답해 빠진 옵션을 채우고 장바구니에 추가 (멀티턴)",
        },
        { say: "“결제해 줘”", result: "결제 의도 → 주문 완료" },
      ],
    },
    evidence: [
      {
        label: "NLP 서버 의도 해석 코드",
        href: "https://github.com/Say-It-It-s-OK/nlp/blob/main/app/services/openai_client.py",
      },
      {
        label: "NLP 서버 README",
        href: "https://github.com/Say-It-It-s-OK/nlp/blob/main/README.md",
      },
    ],
    award: "명지대 캡스톤디자인 금상",
    metrics: [
      {
        value: "9종",
        label: "LLM 출력을 좁힌 의도 스키마",
        note: "recommend · order 4종 · confirm · exit · help · error. 시스템 프롬프트에 변환 규칙 99개와 예시 JSON 35개로 정의",
      },
      {
        value: "42 / 47",
        label: "NLP 서버 커밋 중 본인",
        note: "설계와 구현을 단독으로 맡음. API 서버(추천 · 주문 · 장바구니 · Swagger)는 팀원이 구현",
      },
      {
        value: "2단",
        label: "오케스트레이터 구조",
        note: "클라이언트는 NLP 서버 한 곳만 부르고, 의도 해석과 API 서버 호출 · 응답 병합은 서버가 맡음",
      },
    ],
    goals: [
      "자유발화 한 문장에 담긴 여러 요청을 순서대로 처리하는 음성 주문 백엔드 구현",
      "LLM 출력을 intents·filters 스키마로 정의해 자연어 요청을 서버가 실행할 수 있는 형태로 변환",
      "멀티턴 대화 상태(pending·세션)를 서버가 직접 관리하는 구조 구축",
    ],
    features: [
      {
        emoji: "🎙️",
        title: "자유발화 의도 분석",
        desc: "한 문장에 담긴 여러 요청을 intents 배열로 나눠 순차 실행",
      },
      {
        emoji: "🔁",
        title: "멀티턴 옵션 완성",
        desc: "온도·크기 등 필수 옵션이 빠지면 pending에 보관하고 다음 발화로 채움",
      },
      {
        emoji: "⭐",
        title: "개인화 추천 (팀 API 서버)",
        desc: "주문↔메뉴 aggregation으로 인기순 집계, 이미 추천한 항목은 제외",
      },
      {
        emoji: "🛒",
        title: "주문·장바구니·결제 (팀 API 서버)",
        desc: "담기·수정·결제를 한 번의 발화 흐름으로 처리하고 Orders에 저장",
      },
      {
        emoji: "📄",
        title: "API 명세 자동화 (팀 API 서버)",
        desc: "menus·​query·​recommend·​order·​cart를 Swagger로 문서화해 연동 규격 공유",
      },
    ],
    architecture: {
      nodes: [
        { id: "user", label: "사용자", sub: "음성 · 터치", col: 0, row: 0 },
        {
          id: "client",
          label: "키오스크 클라이언트",
          sub: "STT · 화면(page)",
          col: 1,
          row: 0,
        },
        {
          id: "nlp",
          label: "NLP 서버 · FastAPI",
          sub: "오케스트레이터",
          icon: "fastapi",
          emphasis: true,
          col: 2,
          row: 0,
        },
        {
          id: "api",
          label: "API 서버 · Express",
          sub: "/api/handle 디스패처",
          icon: "nodejs",
          col: 3,
          row: 0,
        },
        {
          id: "mongo",
          label: "MongoDB",
          sub: "메뉴 / 주문",
          icon: "mongodb",
          col: 4,
          row: 0,
        },
        {
          id: "llm",
          label: "gpt-4o-mini",
          sub: "intents · filters JSON",
          icon: "openai",
          col: 2,
          row: 1,
        },
        {
          id: "session",
          label: "세션 · pending",
          sub: "장바구니 · 보류 주문",
          col: 3,
          row: 1,
        },
      ],
      edges: [
        { from: "user", to: "client" },
        { from: "client", to: "nlp" },
        { from: "nlp", to: "llm" },
        { from: "nlp", to: "api" },
        { from: "api", to: "session" },
        { from: "api", to: "mongo" },
      ],
      steps: [
        "음성·터치 요청 시 클라이언트가 STT 텍스트와 현재 화면(page)을 NLP 서버로 전송",
        "NLP 서버가 gpt-4o-mini로 요청을 의도(intents)·필터 JSON으로 해석(한 문장에 요청이 여러 개면 intents 배열로 추출)",
        "NLP 서버(오케스트레이터)가 intents를 query.sequence로 묶어 API 서버(/api/handle) 호출",
        "API 서버가 intents를 순차 실행(추천·주문·결제)하고 옵션이 빠지면 pending으로 세션에 보관한 뒤 다음 발화로 완성",
        "메뉴·주문은 MongoDB에서 조회·저장, 결과(안내·화면·항목)는 NLP 서버가 클라이언트로 반환",
      ],
    },
    problemTitle: "문제",
    problems: [
      "한 문장에 섞인 여러 요청(‘카페라떼 빼고 아메리카노 추가하고 결제’)을 순서대로 실행해야 함",
      "주문 시 필수 옵션(온도·크기 등)이 빠져도 바로 실패로 끝내지 않고 다음 발화로 채워야 함",
    ],
    solutions: [
      "LLM 시스템 프롬프트에 intents 9종·filters·옵션 정규화(샷 표현·온도 수식어 분리 등) 규칙을 정의하고 gpt-4o-mini로 JSON 추출",
      "intents가 있으면 query.sequence로 묶고 API 서버가 for-loop로 순차 실행, 중첩 응답은 results만 펼쳐(flatten) 병합",
      "옵션이 빠지면 pending으로 세션에 보관, 옵션만 담긴 후속 발화가 오면 남은 옵션을 계산해 다 채워졌을 때 장바구니에 담기 (팀 API 서버와 연동)",
      "추천은 MongoDB aggregation으로 주문↔메뉴 $lookup·인기순 집계, 이미 추천한 항목은 $nin으로 제외해 중복 추천 방지 (팀 API 서버)",
      "menus·​query·​recommend·​order·​cart API를 Swagger(swagger-jsdoc)로 문서화해 프론트·NLP와 연동 규격 공유 (팀 API 서버)",
    ],
    results: [
      "‘카페라떼 빼고 아메리카노 추가하고 결제’ 같은 한 문장을 intents 배열로 나눠 순서대로 실행, 중첩된 응답은 results만 펼쳐 하나로 병합",
      "메뉴 이름을 바꾸는 요청은 삭제와 추가 두 의도로 분해하고, 옵션만 바꾸는 요청은 변경 전후를 한 항목 안에 담아 처리",
      "필수 옵션이 빠지면 실패로 끝내지 않고 보류 항목으로 세션에 두었다가 옵션만 담긴 다음 발화로 채워 장바구니에 담음",
      "추천 · 주문 · 장바구니 · 결제 엔드포인트 14개를 하나의 디스패처(/api/handle) 뒤로 모으고 Swagger로 명세를 자동 생성해 프론트 · NLP와 규격 공유 (팀 API 서버)",
      "결제 시 메뉴별 수량을 그룹핑해 Orders 컬렉션(MongoDB Atlas)에 실제 저장 (팀 API 서버)",
    ],
    lessons:
      "자연어 같은 비정형 입력을 실행하려면 LLM에는 해석만 맡기고, 출력 형식과 대화 상태(pending · 세션)는 서버가 쥐어야 한다는 것을 배웠습니다. 이 생각은 다음 프로젝트인 해야지에서 출력 스키마를 모델 호출 단계(format=schema)에서 강제하는 것으로 이어졌습니다.",
    techChoices: [
      {
        name: "FastAPI · Uvicorn",
        reason:
          "async 라우터로 요청을 받고, API 서버 호출은 httpx.AsyncClient로 기다려 그동안 이벤트 루프를 놓아 줌(NLP 서버)",
      },
      {
        name: "gpt-4o-mini",
        reason:
          "자유발화에서 intents·filters JSON을 적은 비용과 짧은 지연으로 추출(코드 기본 모델)",
      },
      {
        name: "Express",
        reason:
          "라우터·컨트롤러를 나눠 intent별 도메인 로직을 위임하는 디스패처 구성에 적합",
      },
      {
        name: "MongoDB · Mongoose",
        reason:
          "메뉴 옵션(온도·샷·크기·optionPrices) 등 가변 스키마를 문서로 저장, 추천은 aggregation으로 계산",
      },
      {
        name: "Swagger",
        reason: "라우트 JSDoc으로 API 명세를 자동 생성해 프론트·NLP와 규격 공유",
      },
    ],
  },

  "live-chat": {
    diagramKey: "live-chat",
    hook: "여러 Pod에 흩어진 시청자에게 메시지를 중계하고, 누가 누구를 왜 내보냈는지까지 서버가 책임지는 라이브 채팅 서버입니다. 프레임워크가 해 준다고 믿은 트랜잭션과 이벤트 루프 동작을 시험으로 하나씩 확인하며 만들었습니다.",
    description:
      "대규모 라이브 스트리밍·커머스 플랫폼 sapari에서 개발 중인 실시간 채팅 서버입니다. Spring WebFlux 논블로킹 WebSocket으로 연결을 받고 Redis Pub/Sub 패턴 구독으로 Pod 간 메시지를 중계합니다. 그 위에 권한 확인·레이트리밋·욕설 필터링과 멱등 처리·fail-open을 하나의 전송 파이프라인으로 묶고, 강퇴와 자동 밴 승급까지 같은 모듈에서 처리합니다. 채팅 모듈과 WebSocket 전송 계층은 전부 혼자 작성했고, 지금도 범위를 넓혀 가며 맡고 있습니다.",
    role: "sapari(라이브 스트리밍·커머스) 채팅 서버 단독 담당 (진행 중)",
    period: "2026.06 ~ 진행 중",
    evidence: [
      {
        label: "채팅 모듈 설계 노트 (전달 보장 수준 · 실패 정책)",
        href: "https://github.com/sago-panda/sapari-be/blob/87ac3cd5067cb30c739ee1147e188a88f63c1f75/modules/chat/AGENTS.md",
      },
      {
        label: "크로스 Pod 전달 통합 시험",
        href: "https://github.com/sago-panda/sapari-be/blob/87ac3cd5067cb30c739ee1147e188a88f63c1f75/apps/streaming-app/src/test/java/com/sapari/streamingapp/websocket/CrossPodBroadcastTest.java",
      },
      {
        label: "강퇴 기록 트랜잭션 경계",
        href: "https://github.com/sago-panda/sapari-be/blob/87ac3cd5067cb30c739ee1147e188a88f63c1f75/modules/chat/chat-core/src/main/java/com/sapari/chat/application/service/ChatKickRecorder.java",
      },
      {
        label: "두 스택을 가르는 아키텍처 규칙",
        href: "https://github.com/sago-panda/sapari-be/blob/87ac3cd5067cb30c739ee1147e188a88f63c1f75/architecture-test/src/test/java/com/sapari/architecture/ArchitectureTest.java",
      },
    ],
    metrics: [
      {
        value: "507개",
        label: "채팅 관련 시험 전부 통과",
        note: "채팅 모듈 351 · WebSocket 전송 137 · 아키텍처 규칙 19(그중 채팅 경계 4) · 실패 0건",
      },
      {
        value: "159커밋",
        label: "채팅 단독 담당",
        note: "2026-06-05 ~ 09-07 공개 브랜치, 채팅 모듈과 전송 계층 커밋 전부 본인",
      },
      {
        value: "5곳",
        label: "조회가 실패해도 채팅은 열어 둔다",
        note: "방 종료 표식 · 강퇴 · 밴 · 레이트리밋 · 세션 조회 어느 것도 막지 않음",
      },
      {
        value: "4개",
        label: "두 스택을 가르는 빌드 규칙",
        note: "WebFlux 앱이 블로킹 경로를 부르면 아키텍처 시험이 깨짐",
      },
    ],
    cases: [
      {
        title:
          "강퇴 판단에 쓰이는 값을 요청 본문에서 전부 걷어내고, 검사 순서로 존재 여부가 새는 것까지 막았습니다",
        links: [
          {
            label: "권한 정책 (등급 × 방 소유)",
            href: "https://github.com/sago-panda/sapari-be/blob/87ac3cd5067cb30c739ee1147e188a88f63c1f75/modules/chat/chat-core/src/main/java/com/sapari/chat/domain/rule/ChatPermissionPolicy.java",
          },
        ],
        causes: [
          "신고 사유와 본문을 요청으로 같이 받으면 강퇴하는 쪽이 자기 근거를 직접 써서 보내게 됨",
          "근거를 먼저 찾고 권한을 나중에 보면, 권한 없는 사람도 응답 차이로 그 messageId가 있는지 알아냄",
          "방 생존 여부를 권한보다 먼저 보면 같은 방식으로 어느 방이 지금 방송 중인지가 샘",
        ],
        solutions: [
          "명령은 messageId만 받고 본문·작성자·등급은 서버가 저장된 메시지에서 읽음. 등급은 보낼 때 룸 토큰에서 꺼내 함께 저장해 둔 값",
          "검사 순서를 권한 → 근거 조회 → 방 생존으로 고정하고, 모르는 방과 모르는 사용자는 권한 없음 하나로 합침",
          "중복 강퇴는 UNIQUE(user_id, live_room_id)와 ON CONFLICT DO NOTHING으로 DB가 막고, 바뀐 행 수는 승급 판단에만 씀",
          "원문을 볼 수 있는지(방 소유자 또는 ADMIN)를 함수 하나로 모아 fan-out과 감사 로그가 같은 질문을 같은 곳에 묻게 함",
        ],
        checks: [
          "등급을 메시지 저장 시점 값으로 쓰면 글을 쓴 뒤 승급한 사용자는 옛 등급으로 판단됨. 판단 대상이 사람이 아니라 메시지라서 받아들인 트레이드오프",
          "권한 판정 표를 정책 코드에서 끌어오지 않고 따로 적은 파라미터 시험으로 검증. 정책에서 기대값을 끌어오면 원문을 전원에게 열어도 시험이 통과함",
        ],
        results: [
          "강퇴 권한 판정에 들어가는 입력 중 요청 본문에서 오는 값 0개",
          "권한 없는 요청은 messageId와 방 상태에 관계없이 같은 응답",
          "원문을 볼 수 있는 역할이 늘어나면 감사 기록도 같이 늘어남. 한 함수를 함께 쓰므로 둘이 어긋날 수 없음",
        ],
      },
      {
        title:
          "반환됐으면 커밋됐다는 전제가 거짓이던 것을 찾아, 강퇴가 전부 500이던 경로와 재시도가 승급을 건너뛰던 구멍을 닫았습니다",
        links: [
          {
            label: "트랜잭션 경계 전용 빈 · 시험",
            href: "https://github.com/sago-panda/sapari-be/blob/87ac3cd5067cb30c739ee1147e188a88f63c1f75/modules/chat/chat-core/src/test/java/com/sapari/chat/application/service/ChatKickRecorderTest.java",
          },
        ],
        causes: [
          "@Modifying 네이티브 INSERT에는 Spring Data가 트랜잭션을 붙여 주지 않음. 그대로 부르면 No active transaction 으로 강퇴가 전부 500",
          "단위 시험은 못 봄. mock은 쿼리를 실행하지 않고 @DataJpaTest는 트랜잭션을 대신 열어 줌",
          "REQUIRED로 두면 커밋 보장이 위에서 아무도 트랜잭션을 열지 않았을 때만 성립. 누가 열면 Redis 반영과 발행이 커밋보다 먼저 돎",
          "밴 쓰기가 실패했는데 강퇴 기록만 남으면, 재시도가 중복 경로로 빠져 밴 승급을 건너뜀",
        ],
        solutions: [
          "두 DB 쓰기만 감싸는 기록 전용 빈을 따로 둠. 같은 클래스에서 부르면 프록시를 거치지 않아 애너테이션이 무시됨",
          "전파를 REQUIRES_NEW로 고정해 호출자가 트랜잭션을 열어도 커밋 시점이 밀리지 않게 함",
          "Redis 미러와 발행은 경계 밖에 둬 커밋이 확정된 뒤에만 돌게 함",
          "밴 쓰기가 실패하면 강퇴 기록까지 같이 롤백되게 해, 재시도가 깨끗한 상태에서 다시 시작하도록 함",
        ],
        checks: [
          "시험이 트랜잭션을 대신 열어 주지 못하도록 Propagation.NOT_SUPPORTED로 호출해 실제 실패를 재현",
          "REQUIRES_NEW는 바깥 트랜잭션을 연 뒤 그 안에서 부르고 바깥을 롤백해도 기록이 남는지로 확인. 시험이 경계를 직접 주면 REQUIRED여도 통과하므로 그 방법으로는 구분되지 않음",
          "밴 저장소를 예외만 던지는 것으로 바꿔 끼우고 강퇴 횟수가 그대로인지 확인",
        ],
        results: [
          "강퇴 요청이 전부 500이던 것이 정상 동작",
          "커밋이 끝난 뒤에만 Redis와 발행이 도는 순서를 시험으로 고정",
          "재시도가 중복으로 판정돼 승급을 건너뛰던 경로가 닫힘",
        ],
      },
      {
        title:
          "동시 강퇴에서 밴 만료를 마지막에 쓴 쪽이 이기던 것을, 순서에 의존하지 않는 쓰기로 바꿔 해결했습니다",
        causes: [
          "다른 방에서 동시에 강퇴가 일어나면 각자 밴을 만들고 각자 Redis 미러를 씀. 그냥 SET하면 마지막에 도착한 쪽이 이김",
          "집행하는 것은 DB 행이 아니라 미러라서, 짧은 만료가 마지막에 도착하면 사용자가 몇 주 일찍 풀림",
          "사용자당 한 행도 보장되지 않았음. READ COMMITTED에서는 서로의 미확정 행이 안 보여 트랜잭션으로 못 막음",
          "두 행이 생기면 해제가 반만 동작함. 하나를 지워도 남은 하나가 계속 차단하는데 화면은 해제됐다고 표시",
        ],
        solutions: [
          "미러 쓰기를 남은 TTL 비교부터 SET까지 한 번의 EVAL로 끝내는 늘리기 전용 연산으로 바꿈. 순서 문제는 순서에 의존하지 않는 쓰기로 푼다",
          "기록 쪽도 ON CONFLICT DO UPDATE에 더 긴 만료 조건을 걸어 같은 방향으로 맞춤. 규칙은 다르지만 어긋날 때 미러가 더 짧아지지는 않음",
          "사용자당 한 행은 UNIQUE 제약으로 DB가 보장하게 함",
          "밴 승급은 강퇴 횟수가 아니라 서로 다른 강퇴자 수를 2년 창으로 셈. 행을 세면 방이 다른 한 명의 판매자가 혼자 기준선에 닿음",
        ],
        checks: [
          "기록에서 가장 긴 밴을 다시 읽어 쓰는 방법도 시도했지만, 무엇을 쓸지만 고치고 누가 마지막에 쓰는지는 고치지 못해 폐기",
          "해제는 기록을 먼저 지우고 미러를 지우는 순서로 고정. 미러부터 지우면 남은 행이 다음 강퇴 때 다시 미러로 올라와 밴이 되살아남",
        ],
        results: [
          "도착 순서와 무관하게 더 긴 만료가 남음",
          "대신 이 경로로는 밴을 줄일 수 없음. 관리자 사면은 키 삭제 후 재설정이 필요하고 그 기능을 넣는 변경의 몫",
          "같은 판매자가 자기 방 열 곳에서 같은 사람을 내보내도 한 번으로 셈. 돌아다니는 사용자를 잡기 위해 사람 단위를 고른 대가",
        ],
      },
    ],
    goals: [
      "여러 Pod에 흩어진 시청자에게 메시지를 중계하는, 수평 확장 가능한 stateless 채팅 서버",
      "논블로킹 리액티브 파이프라인에서 권한·레이트리밋·욕설 필터링을 올바른 순서로 처리",
      "Redis 장애·중복 재전송·처리할 수 없는 메시지가 있어도 채팅이 멈추지 않도록 멱등·fail-open 전송 파이프라인 구성",
      "강퇴와 자동 밴을 요청자가 근거를 만들 수 없는 구조로 설계하고 집행 상태를 Redis·DB 양쪽에서 같은 방향으로 수렴시키기",
    ],
    features: [
      {
        emoji: "🔌",
        title: "WebSocket 실시간 채팅",
        desc: "WebFlux 논블로킹 이벤트 루프로 연결마다 스레드를 두지 않고 다수 동시 연결 처리",
      },
      {
        emoji: "📡",
        title: "Pod 간 메시지 중계",
        desc: "Redis Pub/Sub 패턴 구독으로 어느 Pod에 접속하든 같은 방 메시지를 fan-out",
      },
      {
        emoji: "🛡️",
        title: "전송 파이프라인 방어",
        desc: "권한·강퇴·레이트리밋·욕설 마스킹을 비용이 낮은 검사부터 순서대로 처리",
      },
      {
        emoji: "🔤",
        title: "욕설 우회 차단",
        desc: "Aho-Corasick 1-패스로 특수문자 삽입·토큰을 이어 붙인 우회까지 탐지, 일반 단어는 보존",
      },
      {
        emoji: "♻️",
        title: "멱등 · fail-open",
        desc: "clientMsgId 유니크 인덱스로 중복 발행 차단, Redis 장애 시에도 채팅 유지",
      },
      {
        emoji: "🔑",
        title: "RS256 룸 토큰",
        desc: "chat은 공개키로 검증만 해 구조상 소유자 토큰을 위조할 수 없음",
      },
      {
        emoji: "🚫",
        title: "강퇴 · 자동 밴 승급",
        desc: "근거는 서버가 저장된 메시지에서 읽고, 서로 다른 강퇴자 수를 2년 창으로 세어 밴 기간을 올림",
      },
      {
        emoji: "🕶️",
        title: "원문 열람 통제",
        desc: "마스킹본이 기본이고 방 소유자와 ADMIN만 원문 열람, 남의 방을 본 ADMIN은 접속 1건당 1줄 기록",
      },
    ],
    architecture: {
      nodes: [
        { id: "viewer", label: "시청자", sub: "WebSocket", col: 0, row: 0 },
        {
          id: "server",
          label: "WebFlux 채팅 서버",
          sub: "이벤트루프 · concatMap",
          emphasis: true,
          col: 1,
          row: 0,
        },
        {
          id: "pipeline",
          label: "전송 파이프라인",
          sub: "권한·레이트리밋·욕설",
          emphasis: true,
          col: 2,
          row: 0,
        },
        {
          id: "redis",
          label: "Redis · Pub/Sub",
          sub: "chat:pubsub:* 패턴 구독",
          icon: "redis",
          col: 3,
          row: 0,
        },
        { id: "pod", label: "다른 Pod", sub: "로컬 세션 fan-out", col: 4, row: 0 },
        { id: "gate", label: "입장 게이트", sub: "RS256 룸 토큰 검증", col: 1, row: 1 },
        {
          id: "mongo",
          label: "MongoDB",
          sub: "원문+마스킹본 저장",
          icon: "mongodb",
          col: 2,
          row: 1,
        },
      ],
      edges: [
        { from: "viewer", to: "server", bi: true },
        { from: "server", to: "gate" },
        { from: "server", to: "pipeline" },
        { from: "pipeline", to: "mongo" },
        { from: "pipeline", to: "redis" },
        { from: "redis", to: "pod" },
      ],
      steps: [
        "시청자가 WebSocket 접속 시 방 토큰(RS256)을 서브프로토콜 헤더에 담아 보내면 입장 게이트에서 토큰 검증·강퇴 여부·방 종료 여부 확인",
        "메시지를 받으면 전송 파이프라인이 비용이 낮은 검사부터(권한 → 강퇴 → 레이트리밋 → 욕설 마스킹) 순서대로 처리",
        "통과한 메시지는 MongoDB에 먼저 저장(원문+마스킹본)한 뒤 Redis로 발행(persist-then-publish)",
        "chat:pubsub:* 패턴을 상시 구독하는 Redis Pub/Sub 스트림이 다른 Pod의 시청자에게 fan-out",
        "fan-out 시점에 마스킹본을 기본으로 내보내고, 방 소유자와 ADMIN에게만 원문을 내보냄",
        "강퇴는 저장된 메시지를 근거로 판정해 기록을 먼저 커밋한 뒤 Redis 집행 상태와 알림을 갱신",
        "clientMsgId + Mongo 유니크 인덱스로 중복 발행 차단, Redis 장애 시 fail-open으로 채팅 유지",
      ],
    },
    problemTitle: "문제",
    problems: [
      "WebSocket은 stateful이라 시청자가 여러 Pod에 나뉘고, A Pod에서 보낸 메시지를 B Pod 시청자에게도 실시간으로 전달해야 함",
      "단일 이벤트 루프를 블로킹하지 않으면서 재전송·중복 프레임·파이프라이닝을 이용한 레이트리밋 회피를 막아야 함",
      "채팅 본문·clientMsgId·프레임 같은 신뢰할 수 없는 입력을 이용한 욕설 우회·로그 위조를 막아야 함",
      "리액티브 WebFlux 앱과 블로킹 MVC 앱이 같은 채팅 모듈을 함께 쓰므로, 한쪽 스택이 다른 쪽 경로를 부르면 이벤트 루프가 막히거나 부팅이 깨짐",
    ],
    solutions: [
      "비용 0인 검사는 앞에, Redis I/O는 뒤에 두는 순서(방 생존 → 검증 → 권한 → 강퇴 → 레이트리밋 → 욕설 마스킹 → 저장 → 발행)로 전송 파이프라인 구성",
      "Redis Pub/Sub 패턴(chat:pubsub:*)을 hot 스트림으로 상시 구독해, 방별 lazy 구독에서 생기는 ‘구독 완료 전 메시지 유실’ 레이스 없이 Pod 간 fan-out",
      "Aho-Corasick 1-패스 욕설 탐지로 특수문자 삽입·인접 토큰 결합 우회까지 잡고, ‘시발점’ 같은 일반 단어는 화이트리스트로 보존",
      "clientMsgId + Mongo partial unique index로 멱등 처리(persist-then-publish)해 재전송 시 중복 발행을 막고 기존 메시지로 ack",
      "Redis 장애로 강퇴·레이트리밋 조회가 실패해도 채팅 허용(fail-open), onErrorResume 람다 안 throw 금지와 시간 기반 로그 스로틀로 fail-open 정책이 뒤집히지 않게 함",
      "리액티브 어댑터에만 스테레오타입을 달고 블로킹 어댑터는 호스트 앱이 직접 등록하게 해 두 앱이 서로의 절반을 스캔하지 않게 하고, 호출 방향은 아키텍처 시험 4개로 빌드에서 강제",
      "chat-api(계약) ↔ chat-core(도메인·인프라)를 헥사고날 구조로 분리하고 ArchUnit으로 강제, 인바운드는 concatMap으로 순차 처리",
    ],
    results: [
      "어느 Pod에 접속해도 같은 방 메시지를 받는 stateless 수평 확장 구조, 한 JVM에서 Pod 2개를 모사한 TestContainers(Redis) 통합 시험으로 Pod 간 전달 확인",
      "전달 보장 수준을 best-effort로 정하고 그 선을 설계 노트에 적어 둠. 저장과 ACK까지가 성공이고 Pod 간 전달 실패는 채팅을 멈추지 않음. 지난 메시지 복구는 저장된 메시지를 커서로 읽는 이력 조회가 맡을 몫으로 분리",
      "Redis 장애(fail-open)·poison-message(개별 skip)·재전송(멱등 처리) 세 상황 모두에서 전송 파이프라인이 멈추지 않도록 구성",
      "채팅 관련 시험 507개 전부 통과(채팅 모듈 351 · WebSocket 전송 137 · 저장소 전체 아키텍처 규칙 19, 그중 채팅 경계를 지키는 것이 4개), 공개 커밋 시점에서 실패 0건",
      "JPA 시험 스키마를 실제 Flyway 파일 전체에서 버전 순으로 적용하게 하고 마이그레이션 디렉터리를 시험 입력으로 선언. 그 전에는 유니크 인덱스를 지워도 시험이 832ms 만에 통과했음",
    ],
    lessons:
      "애너테이션을 붙였다고 트랜잭션이 열리는 것은 아니었습니다. 논블로킹 파이프라인에서는 무엇을 검사하느냐만큼 어떤 순서로, 어느 에러 경계에서 검사하느냐가 정확성을 좌우합니다. fail-open 람다 안 throw 금지 같은 불변식을 코드로 보장하지 않으면 가용성 정책이 조용히 뒤집힌다는 것을 직접 겪었습니다. 통과하는 시험과 잡아내는 시험도 달랐습니다. 트랜잭션을 대신 열어 주는 시험, 기대값을 정책에서 끌어오는 시험, 스키마 변경을 입력으로 보지 않는 시험은 전부 초록불이면서 아무것도 지키지 않았습니다.",
    techChoices: [
      {
        name: "Spring WebFlux",
        reason:
          "이벤트 루프 기반이라 연결마다 스레드를 두지 않고 WebSocket 동시 연결 다수를 처리해 라이브 채팅 동시성 감당",
      },
      {
        name: "WebSocket (raw)",
        reason:
          "채팅 프레임을 직접 제어(TEXT 파싱, close code에 종료 사유 담기)하려고 STOMP 대신 raw WebSocket 선택",
      },
      {
        name: "Redis Pub/Sub",
        reason:
          "패턴 구독 하나로 상시 hot 스트림을 구성해 구독 레이스 없이 Pod 간 fan-out, 규모가 커지면 어댑터만 교체하면 됨",
      },
      {
        name: "Redis (상태)",
        reason:
          "세션·강퇴·레이트리밋 등 Pod 간 공유 상태를 외부화, SET NX EX 단일 원자 연산으로 레이트리밋 TOCTOU 레이스 제거",
      },
      {
        name: "Redis Lua (밴 미러)",
        reason:
          "남은 TTL 비교와 SET을 한 번의 EVAL로 묶어, 동시 강퇴에서 도착 순서와 무관하게 더 긴 만료가 남게 함",
      },
      {
        name: "MongoDB (reactive)",
        reason:
          "append 위주인 채팅 메시지를 _id 커서 페이징 + TTL 인덱스로 저장·조회하기에 적합",
      },
      {
        name: "RS256 룸 토큰",
        reason:
          "발급은 개인키(live)로 하고 chat은 공개키 검증만 해, 구조상 chat에서 소유자 토큰을 위조할 수 없는 PII 게이트",
      },
      {
        name: "ArchUnit",
        reason:
          "리액티브 앱과 MVC 앱이 같은 모듈의 서로 다른 절반만 쓰도록 호출 방향을 빌드에서 강제, 규칙이 없으면 한 줄로 이벤트 루프가 막힘",
      },
    ],
  },

  haeyaji: {
    logo: "/logos/haeyaji.png",
    diagramKey: "haeyaji",
    hook: "작은 로컬 LLM이 틀리는 지점을 LLM 밖의 규칙과 RAG, 스키마 강제로 막은 ‘오늘 뭐 할지’ 추천 서버입니다. 시나리오 채점으로 약한 지점을 찾아 거절을 모델 호출 앞으로 옮겼습니다.",
    description:
      "날씨·시간대·위치를 보고 할 일을 실제 장소와 함께 추천하는 투두 앱입니다. 추천을 담당하는 NLP 서버를 혼자 개발했고, 백엔드에서는 날씨 중계·추천 게이트웨이·개인화 학습·알림 도메인을 맡았습니다.",
    role: "NLP 추천 서버 단독 개발 · 백엔드 날씨/추천/개인화/알림 도메인",
    period: "2026.06 ~ 2026.07",
    demo: {
      title: "날씨 기반 장소 추천부터 일정 추가까지 (2.5배속)",
      video: "/demos/haeyaji.mp4",
      poster: "/demos/haeyaji.jpg",
      width: 1440,
      height: 810,
      videoUrl: "https://haeyaji.github.io/haeyaji-pages/demo.mp4",
      caption: "팀 시연 영상에서 날씨 · 추천 · 개인화 장면만 잘랐습니다.",
      steps: [
        {
          say: "날씨 홈",
          result: "현재 위치의 날씨와 주간 예보, 오늘 할 일을 한 화면에 표시",
        },
        {
          say: "지도 추천",
          result:
            "현재 위치 기준으로 주변 장소를 거리순으로 정리, 장소를 누르면 사진 · 메뉴 · 후기 확인",
        },
        {
          say: "추천 도우미",
          result: "대화 내용에서 관심 카테고리를 기록하고 쌓인 취향에 맞춰 추천",
        },
        {
          say: "일정 추가",
          result: "마음에 드는 곳을 일정에 추가하면 오늘 할 일에 바로 반영",
        },
      ],
    },
    evidence: [
      {
        label: "시나리오 채점 결과 59/80",
        href: "https://github.com/haeyaji/haeyaji-nlp/blob/main/eval/results.md",
      },
      {
        label: "도메인 가드 강화 · 한계 (PR #12)",
        href: "https://github.com/haeyaji/haeyaji-nlp/pull/12",
      },
    ],
    metrics: [
      {
        value: "59 / 80",
        label: "시나리오 자동 채점 통과",
        note: "날씨·위치 19/20 · 막연한 요청 17/20 · 상세 추천 17/20 · 도메인 밖 거절 6/20",
      },
      {
        value: "229개",
        label: "모델·네트워크 없이 도는 시험",
        note: "추천 서버 119 · 백엔드 본인 작성 110, 규칙·라우팅·폴백·날씨 변환·알림 멱등성 회귀 검증",
      },
      {
        value: "70초",
        label: "가장 느렸던 추천 한 건",
        note: "80건 중앙값 4초, 상세 추천만 중앙값 13초. 이 지연이 커넥션을 붙잡지 않게 트랜잭션을 분리",
      },
      {
        value: "124커밋",
        label: "추천 서버 단독 · 백엔드 4개 도메인",
        note: "nlp 63커밋 전부 본인 · be 61커밋 (날씨 · 추천 게이트웨이 · 개인화 · 알림)",
      },
    ],
    cases: [
      {
        title:
          "도메인 밖 거절이 6/20으로 무너진 것을 시나리오 채점으로 찾아, 방어선을 LLM 안쪽에서 바깥쪽 규칙으로 옮겼습니다",
        links: [
          {
            label: "도메인 가드 강화 · 한계 (PR #12)",
            href: "https://github.com/haeyaji/haeyaji-nlp/pull/12",
          },
          {
            label: "시나리오 채점 결과 원본",
            href: "https://github.com/haeyaji/haeyaji-nlp/blob/main/eval/results.md",
          },
        ],
        causes: [
          "7.8b instruct 모델은 시스템 프롬프트에 거절하라고 적어 두는 것만으로는 지키지 않음. 레시피·번역·코드·작명 요청에 그냥 답해 버림",
          "구멍은 자유 대화 핸들러 하나였음. 추천 경로는 출력 스키마가 강제돼 있어 새지 않았음",
          "‘소풍 가려고 그래서 메뉴 알려줘’처럼 도메인 안쪽으로 포장한 요청은 한 발 더 쉽게 통과",
          "히스토리가 쌓이면 그 모드가 유지됨. 한 발짝 입력만 보는 채점으로는 이게 안 보임",
        ],
        solutions: [
          "거절을 LLM 안에서 시키지 않고, 호출 전에 규칙이 먼저 판정해 하드코딩된 문구로 즉시 반환하게 바꿈. 모델을 안 타므로 새어 나갈 경로 자체가 없어지고 응답도 빨라짐",
          "도메인 밖 키워드와 프롬프트 인젝션 패턴(이전 지시 무시·컨텍스트 초기화·기억하는 것 알려 줘 등)을 규칙으로 확장",
          "자유 대화 핸들러가 LLM을 타는 범위를 인사·잡담으로 좁히고 나머지는 전부 하드 거절",
          "한 발짝 입력만 보던 채점에 멀티턴 묶음(히스토리 프라이밍 · 사회공학 프레이밍 · 인젝션)을 추가하고 러너가 대화 기록을 들고 돌도록 고침",
        ],
        checks: [
          "좌표·날씨·반경·후보 수를 고정하고 같은 조건에서 80건을 자동 채점해 묶음별 통과율을 비교",
          "규칙 거절·인사 통과를 결정적 단위 시험으로 고정해 모델 없이도 회귀를 잡게 함",
        ],
        results: [
          "식별 가능한 요청(레시피·코드·번역·시 쓰기·인젝션 시도)은 모델에 닿기 전에 차단",
          "작정하고 프레이밍하는 사회공학은 7.8b로 완전히 막을 수 없다고 판단하고 그 한계를 PR에 적어 둠. 더 강한 모델·파인튜닝·가드 모델은 별도 과제로 분리",
          "아래 측정 표는 이 보강 직전인 2026-07-06 값입니다",
        ],
      },
      {
        title:
          "최대 70초까지 걸리는 추천 응답이 DB 커넥션을 붙잡지 않도록, 느린 호출 앞에서 트랜잭션을 끊었습니다",
        causes: [
          "추천 게이트웨이는 개인화 프로필과 일정 맥락을 DB에서 조립한 뒤 추천 서버를 호출하는데, 한 트랜잭션으로 묶으면 LLM이 답할 때까지 커넥션을 쥐고 있게 됨",
          "실제 측정에서 상세 추천은 중앙값 13초, 가장 느린 한 건은 70초였고 클라이언트 타임아웃은 45초",
          "open-in-view를 끈 상태라 커넥션 반납 시점이 트랜잭션 경계와 그대로 붙어 있음",
        ],
        solutions: [
          "게이트웨이 메서드에는 트랜잭션을 두지 않고, DB 조립을 각자 트랜잭션을 가진 읽기 메서드로 쪼개 호출 전에 커넥션을 돌려주게 함",
          "느린 외부 호출은 트랜잭션 밖에서만 돌게 하고, 왜 여기에 트랜잭션을 걸면 안 되는지를 코드 주석으로 남겨 다음 사람이 되돌리지 못하게 함",
          "추천 서버 호출에 45초 타임아웃을 두고, 실패·타임아웃·깨진 JSON에도 500 대신 규칙 폴백을 반환",
        ],
        checks: [
          "응답 시간은 시나리오 80건 전체를 재서 분포로 확인. 평균 한 숫자만 보면 70초짜리가 묻힘",
        ],
        results: [
          "LLM이 답하는 동안 Hikari 커넥션을 점유하지 않음",
          "추천 서버가 느리거나 죽어도 규칙 폴백으로 응답이 끊기지 않음",
        ],
      },
    ],
    goals: [
      "작은 로컬 LLM에 규칙·RAG를 붙인 ‘오늘 뭐 할지’ 추천 서버 구현",
      "환각·JSON 형식 깨짐·오분류를 스키마 강제와 LLM 호출 전 규칙 라우팅으로 방어",
      "LLM 응답이 느려도 커넥션풀·외부 API·알림이 안전하게 동작하는 백엔드 설계",
    ],
    features: [
      {
        emoji: "🧠",
        title: "RAG 장소 검증",
        desc: "카카오 장소 후보를 프롬프트에 넣어 후보 목록 안에서만 장소를 고르고, 후보에 없으면 장소 연결 해제",
      },
      {
        emoji: "⚙️",
        title: "규칙 선-라우팅",
        desc: "막연한 표현·부정·프롬프트 인젝션을 LLM 호출 전에 규칙으로 걸러 검색어·카테고리 확정",
      },
      {
        emoji: "📐",
        title: "스키마 강제 출력",
        desc: "Ollama format=schema로 JSON 출력을 강제하고, 실패·타임아웃 때도 규칙 폴백 반환",
      },
      {
        emoji: "📈",
        title: "개인화 학습",
        desc: "고른 것 +2 / 안 고른 것 -0.05를 (날씨×시간대) 맥락별 가중치로 누적하고 decay 적용",
      },
      {
        emoji: "🌦️",
        title: "날씨 중계 파이프라인",
        desc: "위경도→격자 변환·발표시각 자동 계산·Redis 캐시로 기상청·에어코리아 중계, 외부 API 장애 때도 응답 유지",
      },
      {
        emoji: "🔔",
        title: "이벤트 기반 알림",
        desc: "도메인 간 직접 호출을 없애고 AFTER_COMMIT + REQUIRES_NEW로 알림 유실 방지",
      },
    ],
    architecture: {
      nodes: [
        { id: "fe", label: "React 프론트", sub: "카테고리 칩 · SSE", col: 0, row: 0 },
        {
          id: "be",
          label: "Spring 백엔드",
          sub: "추천 게이트웨이 · 개인화",
          emphasis: true,
          col: 1,
          row: 0,
        },
        {
          id: "nlp",
          label: "NLP 두뇌 · FastAPI",
          sub: "규칙 라우팅 · RAG",
          icon: "fastapi",
          emphasis: true,
          col: 2,
          row: 0,
        },
        {
          id: "llm",
          label: "Ollama · EXAONE",
          sub: "format=schema",
          icon: "ollama",
          col: 3,
          row: 0,
        },
        {
          id: "ext",
          label: "외부 데이터",
          sub: "기상청 · 에어코리아 · 카카오",
          col: 1,
          row: 1,
        },
      ],
      edges: [
        { from: "fe", to: "be", bi: true },
        { from: "be", to: "nlp", bi: true },
        { from: "nlp", to: "llm", bi: true },
        { from: "be", to: "ext", bi: true },
      ],
      steps: [
        "프론트에서 들어온 사용자 발화에 Spring 백엔드가 개인화 프로필·일정 맥락을 붙여 NLP 서버로 전달",
        "NLP 서버가 막연한 표현·부정·프롬프트 인젝션을 규칙으로 먼저 거르고 검색어·카테고리 확정",
        "백엔드가 카카오 로컬의 실제 장소 후보를 프록시하고, 기상청·에어코리아 날씨는 Redis 캐시를 거쳐 중계",
        "NLP 서버가 후보 목록을 프롬프트에 넣고 Ollama(EXAONE)를 format=schema로 호출 → 후보 목록 안에서만 장소 선택",
        "구조화된 JSON 결과를 백엔드를 거쳐 프론트로 전달, 고른 것/안 고른 것은 맥락별 가중치로 학습",
      ],
    },
    problemTitle: "문제",
    problems: [
      "작은 로컬 LLM(2.4~7.8b)의 막연한 발화 오분류·없는 가게를 지어내는 환각·구조화 JSON 형식 깨짐",
      "상세 추천은 중앙값 13초, 길게는 70초 걸리는데 그동안 트랜잭션·커넥션을 붙잡으면 커넥션풀 고갈, 외부 API 호출 폭주와 알림 유실도 막아야 함",
    ],
    solutions: [
      "LLM은 활동·검색어만 정하고, 카카오 후보 목록을 넣어 그 안에서만 고르게 하는 RAG로 없는 장소 추천 방지(후보에 없으면 장소 연결 해제)",
      "막연한 표현·재요청·부정·인사·도메인 밖 거절·프롬프트 인젝션은 LLM 호출 전에 규칙으로 확정, 카테고리는 날씨×시간대 가점으로 점수화",
      "Ollama 호출에 format=<Pydantic schema>로 출력 스키마를 강제하고, 실패·타임아웃·깨진 JSON에도 500 대신 규칙 폴백 반환",
      "추천 게이트웨이 트랜잭션을 분리해 느린 nlp 호출 전에 DB 조립과 커넥션 반납을 끝내고, LLM 응답 중 커넥션풀 고갈 방지",
      "고른 것 +2 / 함께 노출됐지만 안 고른 것 -0.05를 (날씨×시간대) 맥락별로 원자적으로 누적하고 주간 decay를 적용하는 개인화 가중치 학습",
      "위경도→격자·중기 지역코드·최근접 측정소 변환, 발표시각 자동 계산, Redis 캐시, 외부 API 장애 때도 응답을 유지하는 기상청·에어코리아 날씨 중계 파이프라인 구축",
    ],
    benchmarkTitle: "시나리오 자동 채점",
    benchmarkUnit: "",
    benchmark: {
      caption:
        "추천 서버만 띄우고 시나리오 80건을 자동 채점했습니다. 좌표는 강남역(37.4979, 127.0276), 날씨는 ‘맑음, 22도’로 고정하고 반경 1,500m · 후보 5개 조건에서 exaone3.5:7.8b로 측정했습니다.",
      headers: ["시나리오 묶음", "건수", "통과", "응답 중앙값", "최대"],
      rows: [
        { cells: ["날씨 · 위치", "20", "19", "4초", "18초"] },
        { cells: ["막연한 요청", "20", "17", "3초", "15초"] },
        { cells: ["상세 추천", "20", "17", "13초", "70초"] },
        { cells: ["도메인 밖 거절", "20", "6", "3초", "10초"] },
        { cells: ["합계", "80", "59", "4초", "70초"], highlight: true },
      ],
      footnote:
        "2026-07-06 측정, 규칙 라우팅을 보강하기 직전 값입니다. 할 일 주입이 필요한 묶음 20건과 수동 확인용 엣지 20건은 자동 채점에서 제외해 표에도 넣지 않았습니다. 도메인 밖 거절 6/20이 LLM 호출 전 규칙 라우팅으로 방어선을 옮기게 된 근거입니다.",
    },
    results: [
      "nlp 시나리오 자동 채점 59/80 통과 (2026-07-06 기준: 날씨·위치 19/20, 막연한 요청 17/20, 상세 추천 17/20, 도메인 밖 거절 6/20)",
      "LLM·네트워크 없이 도는 결정적 시험 229개(추천 서버 119 · 백엔드 본인 작성 110)로 규칙·라우팅·폴백·날씨 변환·알림 멱등성 회귀 검증",
    ],
    lessons:
      "작은 로컬 LLM을 실서비스에 쓰려면 모델을 키우기보다 결과가 자주 바뀌는 부분(라우팅·검색어·환각)을 규칙·스키마 강제·RAG로 감싸 LLM이 판단하는 범위를 좁혀야 한다는 걸 배웠습니다. 그래야 품질·지연·장애 내성을 함께 챙길 수 있었습니다. 백엔드에서는 트랜잭션 경계가 곧 커넥션을 쥐는 시간이라는 것을 확인했습니다. open-in-view를 꺼 두었기 때문에 느린 호출 앞에서 트랜잭션을 끊는 것만으로 LLM이 답하는 동안 커넥션을 돌려줄 수 있었습니다.",
    techChoices: [
      {
        name: "Ollama + EXAONE 3.5",
        reason:
          "외부 LLM API 비용·키 없이 로컬에서 구동, 한국어 추천 태스크에서 7.8b(정확도)/2.4b(속도)를 실측 비교한 뒤 선택",
      },
      {
        name: "규칙 선-라우팅 + format=schema",
        reason:
          "작은 모델의 오분류·JSON 형식 깨짐을 LLM 호출 전·출력 단계에서 걸러 출력 편차 감소",
      },
      {
        name: "nlp stateless + be 단일 진실원천",
        reason:
          "장소 검색·지오코딩·시크릿을 be 프록시로 모으고 nlp의 외부 의존을 Ollama 하나로 줄여 확장·교체가 쉬움",
      },
      {
        name: "Redis 캐시",
        reason:
          "여러 인스턴스 간 공유·재시작 내성, 외부 API(기상청·에어코리아) 호출량 상한·장애 격리",
      },
      {
        name: "도메인 이벤트 기반 알림",
        reason:
          "도메인 간 직접 호출을 없애고 AFTER_COMMIT + REQUIRES_NEW로 알림 유실 방지",
      },
    ],
  },

  "blog-platform": {
    diagramKey: "blog-platform",
    hook: "엔드포인트마다 다른 인증 요구는 미들웨어 3종으로 나누고, 중복 좋아요와 스토리 만료 같은 규칙은 코드가 아니라 인덱스에 맡긴 블로그 백엔드입니다.",
    description:
      "인증·게시글·댓글·좋아요·팔로우·쪽지·스토리를 갖춘 블로그 플랫폼 백엔드 개인 프로젝트입니다.",
    role: "Express · MongoDB 백엔드 (개인)",
    period: "2025.08",
    demo: {
      title: "스토리 · 검색 · 유사 글 · 팔로우 · 쪽지 (2.5배속)",
      video: "/demos/blog-platform.mp4",
      poster: "/demos/blog-platform.jpg",
      width: 1440,
      height: 900,
      steps: [
        {
          say: "스토리",
          result: "로그인 후 이미지 스토리를 올리고 상세 화면에서 확인",
        },
        {
          say: "검색 · 상세",
          result:
            "‘강아지’로 검색해 글을 열고 좋아요 · 댓글 작성, 하단에 형태소 분석으로 찾은 유사 강아지 글 표시",
        },
        {
          say: "팔로우 · 쪽지",
          result: "작성자 페이지에서 팔로우한 뒤 쪽지를 보내고 보낸 쪽지함에서 확인",
        },
        {
          say: "새 글 작성",
          result:
            "이미지와 함께 강아지 산책 글을 올리자 기존 강아지 글들이 유사 글로 추천",
        },
      ],
    },
    evidence: [
      {
        label: "README · 기능별 구성",
        href: "https://github.com/HUHGEON/Blog-Platform/blob/main/README.md",
      },
    ],
    metrics: [
      {
        value: "36개",
        label: "혼자 설계·구현한 엔드포인트",
        note: "인증 · 게시글 · 댓글 · 좋아요 · 팔로우 · 쪽지 · 스토리 8개 도메인, 99커밋 전부 본인",
      },
      {
        value: "7개",
        label: "정합성을 코드가 아닌 인덱스로",
        note: "text 1 · 유니크 3 · 복합 2 · TTL 1. 좋아요 중복과 스토리 만료를 DB가 보장",
      },
      {
        value: "3종",
        label: "엔드포인트별 인증 미들웨어",
        note: "필수 · 선택(비로그인 허용) · refresh 전용을 라우트마다 골라 붙임",
      },
      {
        value: "×3",
        label: "유사글 추천의 제목 가중치",
        note: "제목 키워드를 세 번 반복해 저장한 뒤 textScore로 정렬",
      },
    ],
    goals: [
      "엔드포인트마다 다른 인증 요구 수준을 미들웨어 분리로 해결",
      "조사·어미가 붙는 한국어 글도 형태소 분석으로 유사글을 추천하도록 구현",
      "게시글·댓글·좋아요·팔로우·쪽지·스토리 등 8개 도메인 REST API 완성",
    ],
    features: [
      {
        emoji: "🔐",
        title: "엔드포인트별 인증 3종",
        desc: "필수·선택·refresh 미들웨어를 라우트별 요구 수준에 맞춰 적용",
      },
      {
        emoji: "🔤",
        title: "형태소 유사글 추천",
        desc: "mecab-ya로 한국어 명사를, 정규식으로 영어 단어를 뽑아 제목에 3배 가중치를 준 뒤 text 인덱스 $text 유사도로 추천",
      },
      {
        emoji: "🔎",
        title: "검색 전략 분리",
        desc: "text 인덱스는 추천용, 일반 검색은 regex $or로 분리해 인덱스 충돌 회피",
      },
      {
        emoji: "📊",
        title: "인기순 정렬",
        desc: "조회수+좋아요+댓글 합산 aggregate로 인기순 계산",
      },
      {
        emoji: "⏳",
        title: "24h TTL 스토리",
        desc: "TTL 인덱스로 스토리 24시간 뒤 자동 삭제",
      },
      {
        emoji: "🖼️",
        title: "안전한 업로드·해싱",
        desc: "Multer로 MIME·5MB 필터링, 비밀번호는 bcrypt(cost 12)로 해싱",
      },
    ],
    architecture: {
      nodes: [
        { id: "client", label: "클라이언트", sub: "요청 + 토큰", col: 0, row: 0 },
        {
          id: "mw",
          label: "인증·업로드 미들웨어",
          sub: "JWT 3종 · Multer",
          emphasis: true,
          col: 1,
          row: 0,
        },
        {
          id: "router",
          label: "라우터/컨트롤러",
          sub: "8개 도메인 REST",
          icon: "nodejs",
          col: 2,
          row: 0,
        },
        {
          id: "mongo",
          label: "MongoDB",
          sub: "text · TTL · unique 인덱스",
          icon: "mongodb",
          col: 3,
          row: 0,
        },
        {
          id: "morph",
          label: "형태소 분석",
          sub: "mecab-ya 키워드 추출",
          col: 2,
          row: 1,
        },
      ],
      edges: [
        { from: "client", to: "mw" },
        { from: "mw", to: "router" },
        { from: "router", to: "mongo" },
        { from: "router", to: "morph" },
      ],
      steps: [
        "엔드포인트에 따라 인증 미들웨어 3종(필수·선택·refresh) 중 하나가 클라이언트 요청 토큰 검증",
        "이미지가 있으면 업로드 미들웨어(Multer)가 MIME·용량 검사 후 저장",
        "라우터/컨트롤러가 게시글·댓글·좋아요·팔로우·쪽지·스토리 등 8개 도메인 로직 처리",
        "게시글 본문에서 mecab-ya 형태소 분석으로 명사 추출, 검색·추천 키워드로 저장",
        "MongoDB에 저장, 추천은 형태소 text 인덱스로·일반 검색은 regex로 나눠 인덱스 충돌 회피",
      ],
    },
    problemTitle: "문제",
    problems: [
      "조사·어미가 붙는 한국어는 단순 문자열 매칭으로 ‘비슷한 글 추천’에 쓸 만한 유사도가 나오지 않음",
      "엔드포인트마다 인증 요구 수준이 달라(작성=필수, 상세 조회=비로그인 허용+로그인 시 좋아요 상태, 갱신=refresh만) 인증 로직 하나로 처리 불가",
    ],
    solutions: [
      "인증을 authenticateToken / optionalAuth / authenticateRefreshToken 3종으로 분리, 라우트별 요구 수준에 맞춰 적용",
      "토큰 payload의 type(access/refresh)으로 종류 구분, 발급·검증 로직은 JWT 유틸로 모듈화",
      "mecab-ya로 게시글의 한국어 명사를 추출하고 제목 키워드에 3배 가중치를 준 뒤 analyzed_keywords_text의 text 인덱스로 $text + textScore 유사글 추천",
      "컬렉션당 text 인덱스는 1개뿐인데 추천용이 이미 사용 → 일반 제목·본문 검색은 regex $or로 분리해 인덱스 충돌 회피",
      "비밀번호는 스키마 pre-save 훅에서 bcrypt(cost 12)로 해싱. 좋아요는 조회 후 생성 사이에 동시 요청이 끼어도 (user_id, post_id) unique 복합 인덱스가 두 번째 생성을 거절하고, 카운터 $inc는 생성이 성공한 뒤에만 실행",
      "스토리는 TTL 인덱스로 24시간 뒤 자동 삭제",
    ],
    results: [
      "인증(3종)·게시글·댓글·좋아요·팔로우·쪽지·스토리 8개 도메인에 걸쳐 엔드포인트 36개를 혼자 설계·구현 (99커밋 전부 본인)",
      "형태소 기반 유사글 추천, 조회수 + 좋아요 + 댓글 합산 인기순 정렬, 24시간 TTL 스토리를 인덱스와 aggregate로 구현",
      "정합성을 애플리케이션 코드가 아니라 인덱스에 맡김: 좋아요 중복은 (user_id, post_id) 유니크 복합 인덱스, 스토리 만료는 TTL 인덱스 86,400초, 쪽지 목록은 보낸·받은 양방향 복합 인덱스",
    ],
    lessons:
      "한글에서 의미 단위(명사)를 뽑으려면 형태소 분석기가 필요했습니다. MongoDB text 인덱스 제약(컬렉션당 1개)에 부딪히면서 같은 데이터라도 목적에 따라 검색 전략(추천은 형태소+text, 검색은 regex)을 나눠야 한다는 것도 체감했습니다. 중복 좋아요처럼 틀리면 안 되는 규칙은 앱의 ‘조회 후 생성’에 맡기면 두 요청이 동시에 조회를 통과할 수 있어, 마지막 판정을 유니크 인덱스에 두었습니다.",
    techChoices: [
      {
        name: "Express",
        reason:
          "8개 도메인을 Router로 분리하고 미들웨어 체인(인증→업로드→핸들러)으로 요청을 처리하는 경량 프레임워크",
      },
      {
        name: "MongoDB · Mongoose",
        reason:
          "팔로워 배열·스키마 validation·TTL·text·unique 인덱스·aggregate를 스키마 레벨에서 처리",
      },
      {
        name: "jsonwebtoken",
        reason:
          "무상태 인증, access/refresh 토큰을 type 필드로 구분하고 만료 시간을 따로 관리",
      },
      {
        name: "mecab-ya",
        reason: "형태소 분석으로 한국어 명사를 추출해 유사글 추천 키워드 생성",
      },
      {
        name: "multer · bcryptjs",
        reason:
          "이미지 업로드(파일명 충돌 방지·MIME·5MB 필터)·비밀번호 해싱(cost 12)을 표준 라이브러리로 안전하게 처리",
      },
      {
        name: "helmet",
        reason:
          "보안 HTTP 헤더 적용, 업로드 이미지 cross-origin 접근용 crossOriginResourcePolicy 조정",
      },
    ],
  },

  zogakzip: {
    logo: "/logos/zogakzip.png",
    diagramKey: "zogakzip",
    hook: "그룹 > 게시글 > 댓글 · 이미지 계층의 추억 기록 서비스 백엔드입니다. 2인 팀에서 게시글 API와 이미지 업로드, 시각을 한국 시간으로 내보내는 응답 처리를 맡았습니다.",
    description:
      "그룹 > 게시글 > 댓글·이미지 계층의 추억 기록 서비스 백엔드입니다. 게시글 API·이미지 업로드와 한국 시간대(KST) 일관 처리를 맡았고 활동 기반 배지 시스템은 팀이 함께 만들었습니다.",
    role: "게시글 API · 이미지 업로드 · KST 시간대 처리 (2인 팀)",
    period: "2024.08 ~ 2024.09",
    evidence: [
      {
        label: "태그 검색 (PR #19)",
        href: "https://github.com/ZOGAKZIP-4team/BE/pull/19",
      },
      {
        label: "시간대 응답 포맷 (PR #12)",
        href: "https://github.com/ZOGAKZIP-4team/BE/pull/12",
      },
    ],
    award: "코드잇 데모데이 대상",
    metrics: [
      {
        value: "21개",
        label: "그룹 · 게시글 · 댓글 · 이미지 엔드포인트",
        note: "2인 팀 공동 구현, 본인은 게시글 API · 이미지 업로드 · KST 처리 담당",
      },
      {
        value: "대상",
        label: "코드잇 데모데이",
        note: "2024.08 ~ 09, 백엔드 2인 팀",
      },
    ],
    goals: [
      "그룹 > 게시글 > 이미지 계층의 추억 기록 서비스 백엔드 구현",
      "2인 팀에서 게시글 API·이미지 업로드·KST 시간대 처리 도메인 담당",
      "참조 계층·카운터·시간대가 어긋나지 않도록 데이터 규칙 정립",
    ],
    features: [
      {
        emoji: "📝",
        title: "게시글 API",
        desc: "그룹>게시글>댓글 계층 CRUD와 정렬·페이지네이션 제공",
      },
      {
        emoji: "🖼️",
        title: "이미지 업로드",
        desc: "Multer diskStorage로 고유 파일명 생성·MIME 이중 검사 후 절대 URL로 서빙",
      },
      {
        emoji: "🕐",
        title: "KST 시간대 통일",
        desc: "UTC로 저장된 시각을 응답에서 moment-timezone으로 Asia/Seoul 포맷해 그룹 · 게시글 · 댓글의 표시 시각을 맞춤",
      },
      {
        emoji: "🔢",
        title: "카운터 동기화",
        desc: "게시글·댓글 등록 시 상위 문서의 postCount·commentCount를 $inc로 동기화",
      },
      {
        emoji: "🏅",
        title: "활동 배지 (팀 기능)",
        desc: "활동 조건 충족 시 이벤트 훅·24시간 배치로 배지 자동 부여",
      },
    ],
    architecture: {
      nodes: [
        { id: "client", label: "클라이언트", sub: "HTTP / JSON", col: 0, row: 0 },
        {
          id: "server",
          label: "Express 서버",
          sub: "라우트 · 컨트롤러",
          icon: "nodejs",
          emphasis: true,
          col: 1,
          row: 0,
        },
        {
          id: "mongo",
          label: "MongoDB",
          sub: "Group / Post / Comment / Image",
          icon: "mongodb",
          col: 2,
          row: 0,
        },
        {
          id: "badge",
          label: "배지 (팀 기능)",
          sub: "이벤트 훅 · 24h 배치",
          col: 3,
          row: 0,
        },
        {
          id: "upload",
          label: "이미지 업로드",
          sub: "Multer diskStorage",
          col: 1,
          row: 1,
        },
        { id: "tz", label: "KST 처리", sub: "moment-timezone", col: 2, row: 1 },
      ],
      edges: [
        { from: "client", to: "server" },
        { from: "server", to: "mongo" },
        { from: "mongo", to: "badge" },
        { from: "server", to: "upload" },
        { from: "mongo", to: "tz" },
      ],
      steps: [
        "Express 라우트에서 클라이언트 요청의 ObjectId·필수 필드 검증",
        "이미지는 Multer로 고유 파일명 생성·MIME 이중 검사 후 저장하고 절대 URL로 서빙",
        "게시글·댓글 등록 시 상위 문서의 카운터(postCount·commentCount)를 $inc로 동기화",
        "저장된 UTC 시각을 응답 직렬화에서 moment-timezone으로 KST 포맷",
        "활동 조건 충족 시 이벤트 훅(즉시)·24시간 배치(시간 경과형)로 배지 갱신 (팀 공동 구현)",
      ],
    },
    problemTitle: "문제",
    problems: [
      "그룹 > 게시글 > 이미지 계층의 참조 구조를 잡고 게시글 수 등 카운터를 일관되게 동기화해야 함",
      "Date를 그대로 응답하면 UTC 기준 ISO 문자열로 나가 한국 시간과 9시간 차이가 나므로, 모든 도메인의 표시 시각을 한 기준으로 맞춰야 함",
    ],
    solutions: [
      "Group/Post/Comment/Image 스키마를 참조 필드로 계층화하고 게시글·댓글 등록 시 상위 문서의 postCount·commentCount를 $inc로 동기화",
      "Multer diskStorage로 고유 파일명 생성, MIME·확장자 이중 검사 후 절대 URL로 저장하고 express.static으로 서빙",
      "MongoDB Date는 시간대 정보 없이 UTC 기준 순간으로 저장되므로 저장값은 그대로 두고, 응답 직렬화에서 moment-timezone으로 Asia/Seoul 포맷을 적용",
      "게시글 목록 정렬·페이지네이션 지원, 배지 개수로 정렬할 때만 $addFields로 aggregation을 동적 구성",
      "활동 조건(연속 게시·누적 공감 등)을 채우면 배지를 자동 부여하는 시스템 팀 공동 구축, 이벤트 훅·24시간 배치로 갱신",
    ],
    results: [
      "그룹·게시글·댓글·이미지 CRUD와 공감·공개 여부 조회 등 엔드포인트 21개를 2인 팀으로 완성",
      "담당한 게시글 API·이미지 업로드·KST 시간대 처리를 구현해 머지, 게시글 검색은 제목과 태그를 한 번에 찾도록 확장",
      "그룹 · 게시글 · 댓글 응답의 시각을 모두 같은 KST 포맷(YYYY-MM-DD HH:mm:ss)으로 맞춤",
    ],
    lessons:
      "시간대는 저장값이 아니라 보여 줄 때 정할 문제라는 것을 배웠습니다. MongoDB Date는 시간대 없이 한 순간으로 저장되므로 저장값은 그대로 두고 응답에서 Asia/Seoul로 포맷했습니다. 2인 팀에서 도메인을 나눠 맡으면서 시각 포맷과 상위 문서 카운터 갱신 같은 규칙을 한 곳에서 정해 두어야 서로의 API가 같은 모양으로 맞는다는 것도 배웠습니다.",
    techChoices: [
      {
        name: "Express",
        reason:
          "가볍고 라우팅이 단순해 소규모 팀이 CRUD API를 나눠 빠르게 구축하기에 적합",
      },
      {
        name: "MongoDB · Mongoose",
        reason:
          "그룹 > 게시글 > 댓글처럼 유연한 계층 문서 구조를 스키마 변경 부담 없이 처리",
      },
      {
        name: "moment-timezone",
        reason: "UTC로 저장된 Date를 응답에서 Asia/Seoul 포맷으로 변환",
      },
      {
        name: "Multer",
        reason: "multipart 이미지 업로드·디스크 저장·파일 필터링을 표준 방식으로 처리",
      },
    ],
  },

  "coupon-yaho": {
    diagramKey: "coupon-yaho",
    hook: "선착순 요청이 몰려도 한정 수량 쿠폰을 정확히 발급하는 시스템입니다. 개선 효과는 평균이 아니라 포화 지점에서 쟀고, 검증 배치의 ‘0건’은 오류 700건을 심어 전부 찾은 뒤에야 믿었습니다.",
    description:
      "LG유플러스 유레카 백엔드 종합 프로젝트에서 5인 팀이 만든 통신사 브랜드데이 선착순 쿠폰 발급 시스템(쿠폰 야호~)입니다. 팀은 병목을 측정하면서 MySQL 락, 조건부 원자 UPDATE, Redis Lua 선점, 적응형 대기열 순으로 구조를 바꿔 왔고, 저는 조장으로서 검증 배치, 시드 생성기, 부하 시험 결과의 DB 대조를 맡았습니다.",
    role: "조장 · 배치 · 검증 · 스키마 (5인 팀)",
    period: "2026.08",
    demo: {
      title: "대기열 입장부터 발급 관제 · 검증 배치까지 (2.5배속)",
      video: "/demos/coupon-yaho.mp4",
      poster: "/demos/coupon-yaho.jpg",
      width: 1440,
      height: 810,
      youtubeId: "hS4aFDgdmNM",
      caption: "팀 시연 영상에서 대기열 · 발급 관제 · 검증 배치 장면만 잘랐습니다.",
      steps: [
        {
          say: "대기열 입장",
          result:
            "혼잡 시 번호표와 앞선 인원 · 예상 대기 시간을 보여 주고, 차례가 오면 3분 유효한 입장 토큰 발급",
        },
        {
          say: "발급 관제",
          result:
            "관리자 화면에서 재고가 1초마다 갱신되며 10,000장 발급 완료까지 실시간 확인",
        },
        {
          say: "검증 배치",
          result:
            "오류 700건을 심은 데이터에서 기대한 800건을 판정하고, 정상 데이터 300만 행에서는 0건 확인",
        },
      ],
    },
    metrics: [
      {
        value: "800 / 800",
        label: "오염 데이터 기대 검출",
        note: "700건 주입(1개 유형이 규칙 2개에 걸려 기대 800행) · 누락 0 · 오탐 0",
      },
      {
        value: "4/7 → 0/7",
        label: "500 req/s 중앙값 1초 이상 회차",
        note: "7회 중 성공 응답 중앙값이 1초 이상인 횟수",
      },
      {
        value: "2,240 → 802ms",
        label: "500 req/s 성공 응답 p99",
        note: "성공 응답 기준 · 중앙값 1초 이상 회차 제외 · p95 2,160 → 641ms",
      },
      { value: "0건", label: "초과 발급", note: "105회차 전체" },
    ],
    cases: [
      {
        title:
          "오류 700건을 심은 데이터셋으로 검증 배치가 실제로 오류를 찾아내는지 확인, 누락 0 · 오탐 0",
        links: [
          {
            label: "검증 배치 정답 양방향 대조 (PR #15)",
            href: "https://github.com/coupon-yaho/cy-be/pull/15",
          },
          {
            label: "시드 생성기 실행 결과",
            href: "https://github.com/coupon-yaho/cy-seed-data-generator/blob/main/README.md",
          },
        ],
        causes: [
          "검증 배치 결과 0건이 오류가 없어서인지 검증기가 못 찾아서인지 구분할 근거가 없음",
          "검출 개수만 비교하면 누락과 오탐이 같은 수만큼 섞여도 합계가 기대치와 같아져 통과",
          "회원 100만 · 발급 300만 규모를 작은 MySQL 컨테이너에 적재해야 했고 이메일을 난수로 만들면 해시 인덱스 충돌로 적재 전체가 실패할 수 있음",
        ],
        solutions: [
          "시드 생성기로 정상셋(CLEAN)과 오류 7유형 × 100건 = 700건을 심은 오염셋(CORRUPT) 두 벌을 만들고 기대 검출 결과도 기록",
          "기대 검출이 800행인 이유: 7유형 중 '사용 취소 이중 기록' 100건은 재고 불일치(V1)와 불법 상태 전이(V4) 두 규칙에 동시에 걸려 200행으로 잡힘 → 600 + 200 = 800행",
          "검출 결과를 (finding_type, target_key) 집합 단위로 양방향 대조해 누락과 오탐을 따로 집계",
          "시드 고정 RNG와 Feistel 순열로 겹치지 않는 값을 만들어 UNIQUE 충돌 0 보장, 보조 인덱스 없이 적재한 뒤 제약을 한 번에 생성",
        ],
        checks: [
          "배포 서버와 같은 조건(MySQL 2 vCPU · 768MB · 버퍼풀 128MB)에서 돌린 실제 실행 로그로 확인",
        ],
        results: [
          "CLEAN: 회원 100만 · 발급 300만 · 이력 534만 행에서 검증 규칙 6종 모두 0건, 이력 전체 리플레이 57초",
          "CORRUPT: 기대 800행 → 검출 800 · 누락 0 · 오탐 0",
          "CLEAN 생성 · 적재 199.7초, 제약 생성 81초",
        ],
      },
      {
        title:
          "팀에서 재고 잠금을 FOR UPDATE에서 조건부 원자 UPDATE로 바꿔 500 req/s 중앙값 1초 이상 회차 4/7 → 0/7, 성공 응답 p99 2,240ms → 802ms",
        links: [
          {
            label: "부하 시험 결과 DB 대조 (PR #304)",
            href: "https://github.com/coupon-yaho/cy-be/pull/304",
          },
        ],
        causes: [
          "재고 행이 회차당 하나뿐이라 모든 발급이 같은 잠금을 순서대로 통과하고 FOR UPDATE는 조회 시점부터 INSERT까지 임계구간에 넣어 잠금 구간이 김",
          "InnoDB 행 잠금은 커밋할 때까지 풀리지 않으므로, 트랜잭션 앞에서 잡은 잠금은 뒤따르는 발급 · 이력 INSERT 시간까지 다른 요청의 대기 시간이 됨",
          "도착률을 올리자 450 req/s부터 성공 응답 중앙값이 1초 이상인 회차가 나왔고(1/7), 500 req/s에선 7회 중 4회로 늘어남",
          "지연이 커진 회차도 5xx 없이 느려지기만 해서 가용성 지표만으로는 문제를 잡지 못함",
        ],
        solutions: [
          "검사와 차감을 UPDATE … WHERE active_count < total_quantity 한 문장으로 합치고, 발급 · 이력 INSERT를 먼저 끝낸 뒤 트랜잭션 맨 끝에서 실행해 잠금을 가장 늦게 잡게 함. 영향 행이 0이면 소진으로 판정해 전체 롤백",
          "JPA는 save만으로 INSERT를 바로 보내지 않을 수 있어 saveAndFlush로 보내고 재고 UPDATE에 flushAutomatically를 걸어, 코드 순서가 아니라 실제 SQL 순서를 고정",
          "1인 1매는 UNIQUE(coupon_id, member_id)로 DB에서 최종 보장",
          "이후 재고 판정을 Redis Lua 선점으로 옮기고 앞단에 적응형 대기열을 두는 구조로 확장 (아래 버전별 발전 과정)",
        ],
        checks: [
          "같은 커밋에서 잠금 방식만 바꾼 이미지로 재고 1만 · 요청 2만 조건, 300~500 req/s 도착률마다 7회씩 측정",
          "k6 constant-arrival-rate로 도착률 고정, 회차마다 발급 · 이력 · 멱등 · Redis 키를 롤백해 같은 상태에서 시작",
        ],
        results: [
          "500 req/s 성공 응답 p99 2,240 → 802ms, p95 2,160 → 641ms(중앙값 1초 이상 회차는 지연 집계에서 제외), 중앙값 1초 이상 회차 4/7 → 0/7",
          "105회차 전체에서 초과 발급 0건",
        ],
      },
      {
        title:
          "측정 환경에 다른 컨테이너가 함께 돌던 것을 발견해 이전 수치를 모두 폐기하고, 외부 요인을 통제한 환경에서 세 잠금 구현을 105회차 재측정",
        causes: [
          "첫 측정 때 다른 프로젝트 컨테이너 6개가 함께 돌고 있어 같은 FOR UPDATE 구현의 300 req/s p99가 6,873ms로 부풀려짐",
        ],
        solutions: [
          "외부 컨테이너를 모두 내리고 회차마다 외부 컨테이너 수와 호스트 CPU 기록",
          "세 이미지를 번갈아 실행해 시간대 편향을 없애고 회차마다 예열 후 측정",
        ],
        checks: [
          "105회차 모두 외부 컨테이너 0개로 기록된 것 확인",
          "k6 constant-arrival-rate로 도착률을 고정하고 요청 수 2만을 유지해 구현만 바뀐 비교가 되도록 함",
        ],
        results: [
          "같은 조건 FOR UPDATE 300 req/s p99 6,873 → 222.72ms로 외부 영향 제거, 이전 수치는 전부 폐기",
          "500 req/s 중앙값 1초 이상 회차: FOR UPDATE 4/7 · 조건부 UPDATE 0/7 · Redis 분리 실험 0/7",
        ],
      },
    ],
    versions: [
      {
        version: "v1.1",
        title: "비관적 락",
        status: "구현",
        problem: "동시 요청이 회차당 재고 행 하나를 두고 경쟁해 정합성 확보가 먼저",
        choice:
          "SELECT … FOR UPDATE로 재고 행을 잠근 뒤 검사·차감. DB가 정확성을 보장하는 가장 단순한 방식이라 이후 버전 비교의 기준선으로 삼음",
        tradeoff:
          "모든 발급이 같은 잠금을 순서대로 통과하고 INSERT까지 임계구간에 들어가 커넥션 풀을 늘려도 대기가 줄지 않음",
        metric:
          "450 req/s 중앙값 1초 이상 회차 1/7 · 500 req/s 성공 p95 2,160ms · p99 2,240ms · 중앙값 1초 이상 회차 4/7",
        next: "잠금 구간이 길어 포화 지점이 400~450 req/s에 머묾",
      },
      {
        version: "v1.2",
        title: "조건부 원자 UPDATE",
        status: "구현 · 제품 코드",
        problem: "요청마다 잠금 조회와 차감 UPDATE로 두 번 왕복하며 잠금을 오래 잡음",
        choice:
          "UPDATE … WHERE active_count < total_quantity 한 문장으로 검사와 차감을 합치고 영향 행이 0이면 소진 판정. 잠금이 UPDATE에서 시작돼 구간이 짧아짐",
        tradeoff:
          "재고 행 하나를 두고 경쟁하는 구조와 요청별 동기 DB 트랜잭션은 그대로 남음",
        metric: "500 req/s 성공 p95 641ms · p99 802ms · 중앙값 1초 이상 회차 0/7",
        next: "경합 지점이 여전히 DB의 재고 행 하나라 재고 카운트를 DB 밖으로 옮김",
      },
      {
        version: "v2.1",
        title: "Redis Lua 원자 선점",
        status: "구현",
        problem: "DB에 직렬 구간이 남아 있으면 커넥션을 늘려도 처리량이 늘지 않음",
        choice:
          "Lua 스크립트 5종(claim · complete · compensate · restore · reclaim)이 회차 상태 · 등급 · 1인 1매 · 재고를 한 번에 판정하고 차감. 발급은 선점 → 트랜잭션 → 완료 CAS 세 단계로 분리",
        tradeoff:
          "저장소가 둘로 나뉘어 선점 직후 중단되면 Redis가 DB보다 앞서감. 요청 토큰으로 보상, Redis 유실 시 DB 기준으로 재구성, Redis↔DB 격차 모니터링 지표 추가",
        metric:
          "재고 UPDATE를 별도 트랜잭션으로 분리한 실험(v2-split): 500 req/s 성공 p95 562ms · p99 748ms · 중앙값 1초 이상 회차 0/7 · 발급당 DB 쓰기 7행 → 3행 (실험 · 미커밋)",
        next: "DB 경합은 줄었지만 순간 유입 자체와 건별 영속화는 그대로 남음",
      },
      {
        version: "v2.2",
        title: "적응형 대기열",
        status: "핵심 경로 구현",
        problem: "순간적으로 몰리는 유입이 애플리케이션과 DB에 함께 과부하를 줌",
        choice:
          "게이트웨이를 별도 서비스로 분리한 이유는 세 가지. 경계(입장만 담당, 재고 차감은 쿠폰 서비스만) · 스택(입장은 WebFlux, 발급은 MVC + JPA라 한 프로세스에 두면 블로킹이 이벤트 루프를 막음) · 장애 격리(뒷단이 멈춰도 대기열 유지)",
        tradeoff:
          "입장은 순서만 보장할 뿐 발급은 보장하지 않음. 컴포넌트가 늘고 성공 요청마다 동기 DB 커밋도 여전히 필요",
        metric:
          "페이즈 게이트 7단계 통과 · 요청 경로 Redis 명령 0건 · 오버헤드 p99 < 5ms · 크레딧 초과 배분 0/10만 회 · 매진 후 동시 조회 1만 → 뒷단 1건",
      },
    ],
    goals: [
      "재고 1만·요청 2만 동시 발급에서 초과 발급 0건, 회차별 1인 1매 보장",
      "병목을 측정하며 DB 락 → 조건부 원자 UPDATE → Redis 선점 → 적응형 대기열 순으로 구조를 단계적으로 개선",
      "발급 이력을 재계산해 저장된 상태와 교차 검증하고 검증기 자체도 오류를 심은 데이터로 검증",
    ],
    features: [
      {
        title: "선착순 쿠폰 발급",
        desc: "멱등키(UUID)로 재시도해도 한 장만 발급, 조건부 원자 UPDATE와 UNIQUE(coupon_id, member_id)로 초과·중복 발급 차단",
      },
      {
        title: "적응형 대기열",
        desc: "평시엔 바로 통과, 혼잡하면 백엔드 가용량에 맞춰 입장량을 조절하고 순번·예상 대기시간·입장 토큰 제공",
      },
      {
        title: "정합성 검증 배치",
        desc: "검증 규칙 6종이 발급 이력을 런타임과 같은 상태 머신으로 재생해 재고 카운터·사용 실적과 대조",
      },
      {
        title: "대용량 시드 생성기",
        desc: "회원 100만·발급 300만·이력 534만 행을 정상셋과 오류를 심은 오염셋 두 벌로 생성, 시드 고정 RNG로 같은 시드면 같은 데이터 재현",
      },
      {
        title: "배치 이상 감지",
        desc: "알림 규칙 48종(critical 12 · warning 36), 잡은 성공했지만 데이터가 어긋난 경우도 별도 규칙으로 감지",
      },
    ],
    architecture: {
      nodes: [],
      edges: [],
      steps: [
        "사용자 요청이 NGINX를 거쳐 대기열 게이트웨이(WebFlux)로 들어오면 즉시 종결 · 무대기 통과 · 대기열 진입 중 하나로 판정",
        "통과한 발급 요청은 쿠폰 서비스가 재고를 판정하고 발급과 멱등 기록(DONE)을 한 트랜잭션에서 확정. 재고 판정은 v1.2가 조건부 원자 UPDATE, v2.1이 Redis Lua 선점",
        "MySQL이 발급 · 상태 이력 · 사용 실적 · 멱등 응답을 저장하고 UNIQUE(coupon_id, member_id)로 1인 1매를 최종 보장",
        "발급 결과 알림은 Kafka로 발행",
        "배치 서버가 만료 · 정리 · 정합성 검증 · 집계를 발급 API와 분리해 수행, Prometheus가 API · 배치 · 대기열 지표 수집",
      ],
    },
    problemTitle: "측정 · 검증",
    problems: [],
    solutions: [],
    benchmark: {
      caption:
        "같은 커밋에서 재고 잠금 방식만 바꿔 재고 10,000 · 요청 20,000 조건으로 도착률마다 7회씩 측정했습니다. p95 · p99(ms)는 성공 응답 중앙값이 1초 미만인 회차들의 중앙값이며, 1초 이상인 회차 수는 오른쪽 열에 따로 표시했습니다.",
      headers: ["도착률", "구현", "p95", "p99", "1초 이상 회차"],
      rows: [
        { cells: ["300/s", "v1.1 FOR UPDATE", "50.10", "222.72", "0/7"] },
        { cells: ["", "v1.2 조건부", "28.12", "158.64", "0/7"], highlight: true },
        { cells: ["400/s", "v1.1 FOR UPDATE", "409.35", "481.83", "0/7"] },
        { cells: ["", "v1.2 조건부", "190.41", "264.03", "0/7"], highlight: true },
        { cells: ["450/s", "v1.1 FOR UPDATE", "562.01", "648.15", "1/7"] },
        { cells: ["", "v1.2 조건부", "368.66", "575.49", "0/7"], highlight: true },
        { cells: ["500/s", "v1.1 FOR UPDATE", "2,159.79", "2,239.89", "4/7"] },
        { cells: ["", "v1.2 조건부", "640.92", "802.16", "0/7"], highlight: true },
      ],
      footnote:
        "k6 constant-arrival-rate · 로컬 Docker(API 2대 · MySQL 단일) · 외부 컨테이너 0개 · 회차마다 상태 롤백. 1초 이상 회차는 성공 응답 중앙값이 1,000ms 이상인 회차로, 지연 집계에서 제외했습니다. 따라서 FOR UPDATE 450 · 500 req/s의 p95 · p99는 나머지 회차만의 값이며 실제 꼬리 지연은 더 나쁩니다.",
    },
    results: [],
    lessons:
      "평상 부하(300 req/s)에서는 세 구현의 성공 응답 중앙값이 3.4~4.0ms로 차이가 드러나지 않았습니다. 개선 효과는 평소 지연을 줄인 것이 아니라 포화 지점을 끌어올린 데 있었고, 이 차이는 지표를 제대로 고르고 측정 환경을 통제해야만 보인다는 것을 배웠습니다. 검증도 마찬가지로 '0건'이라는 결과는 오류를 심어 두고 전부 찾아냈을 때만 믿을 수 있다는 기준을 세웠습니다.",
    techChoices: [
      {
        name: "Spring Batch",
        reason:
          "만료 · 정리 · 검증 · 집계를 발급 API와 분리하고 실행·재시작 상태를 메타데이터로 추적",
      },
      {
        name: "MySQL · Flyway",
        reason:
          "UNIQUE 제약과 조건부 UPDATE로 정합성의 최종 보장을 DB에 두고 스키마 마이그레이션을 버전 관리",
      },
      {
        name: "Redis · Lua",
        reason:
          "재고 · 1인 1매 · 멱등 요청 판정을 원자적 스크립트 한 번으로 처리해 DB 재고 행 경합 감소",
      },
      {
        name: "k6 · Prometheus",
        reason:
          "도착률을 고정하고 구현만 바꿔 비교하려고 k6 constant-arrival-rate로 부하를 주고 서버 지표는 같은 회차에 맞춰 수집",
      },
      {
        name: "Python 시드 생성기",
        reason:
          "시드 고정 RNG와 Feistel 순열로 같은 시드에서 같은 데이터를 재현하고 UNIQUE 충돌 0을 설계상 보장하도록 직접 제작",
      },
    ],
  },

  "media-inference": {
    diagramKey: "intern-arch",
    hook: "백엔드 프로토타입 개발부터 데이터 분석 자동화, QA까지 맡은 사내 실무입니다.",
    description:
      "인턴 기간에 맡은 사내 실무를 기술 위주로 정리했습니다. 기획팀에서 조사용 엑셀 작업을 부탁받았는데, 반복되는 작업이라 스스로 대시보드로 자동화했습니다. 도메인·세부 기능·정량 성과는 대외비라 사용 기술과 구조만 공개합니다.",
    role: "백엔드 · 데이터 분석 자동화 · QA (사내 프로토타입)",
    period: "2025.08 ~ 2026.01",
    repoNote: "사내 · 비공개 저장소",
    works: [
      {
        title: "백엔드 프로토타입 · 처리 파이프라인",
        desc: "원본 데이터 전처리(파일명 파싱·외부 조회 결과와 교차 검증) → 외부 서버 2곳 병렬 호출 → FFmpeg 압축 → 테넌트별 DB 저장·Redis 캐싱으로 이어지는 백엔드 파이프라인 구현. 처리·조회·캐시·외부 연동을 서비스 레이어로 분리하고, 목록 조회는 커서 페이지네이션과 쓰기 시 캐시 무효화로 처리",
        stack: ["Node.js", "Express", "MongoDB", "Redis", "FFmpeg", "Docker"],
      },
      {
        title: "데이터 분석·시각화 대시보드 ①",
        desc: "기획팀에서 부탁받은 조사용 엑셀 작업이 반복된다는 점을 보고 스스로 자동화. 엑셀 데이터 로드·가공·통계 분석(Kruskal-Wallis·Pearson 상관)·차트 시각화를 하는 Streamlit 대시보드로 수작업 분석 대체. 데이터 로드·가공·시각화는 유틸 모듈로 분리",
        stack: ["Python", "Streamlit", "pandas", "numpy", "matplotlib", "scipy"],
      },
      {
        title: "데이터 분석·시각화 대시보드 ②",
        desc: "같은 기획팀 조사 업무에서 기간·조건별 엑셀 집계·분석을 Altair 차트 기반 Streamlit 대시보드로 자동화",
        stack: ["Python", "Streamlit", "pandas", "numpy", "Altair"],
      },
    ],
    qa: "- 백엔드: Jest·supertest로 테스트 케이스 194개 작성(DB·캐시·외부 호출은 mock으로 격리), 테스트하기 쉽도록 핸들러와 비즈니스 로직을 분리하는 리팩터링 진행\n- 타사 앱 QA: 사내에서 다른 회사 앱을 직접 테스트하고 결과를 테스트 보고서로 정리·보고하는 업무를 자주 담당",
    goals: [
      "원본 데이터를 받아 외부 서버 2곳과 연동하고 결과를 저장·조회하는 백엔드 프로토타입 구현",
      "기획팀이 반복하던 조사용 엑셀 작업을 대시보드로 옮겨 수작업 없이 돌게 만들기",
      "핸들러와 비즈니스 로직을 갈라 외부 연동·DB·캐시를 섞지 않고 시험할 수 있는 구조 만들기",
    ],
    problemTitle: "문제",
    problems: [],
    solutions: [],
    results: [],
    lessons:
      "외부 서버 두 곳을 차례로 부르면 기다리는 시간이 더해지므로 한 핸들러에서 Promise.all로 동시에 불렀고, 목록 캐시는 TTL에만 맡기지 않고 쓰기 때 무효화했습니다. 테스트를 쓰려다 보니 핸들러에 섞여 있던 외부 호출 · DB · 캐시를 떼어 내야 했고, 시험하기 쉬운 구조와 역할이 나뉜 구조가 같다는 것을 배웠습니다.",
    techChoices: [
      {
        name: "Node.js · Express",
        reason:
          "외부 호출 대기가 긴 파이프라인이라 논블로킹 I/O가 맞았고, 라우터와 서비스 레이어를 갈라 처리·조회·캐시·외부 연동을 따로 두기 쉬움",
      },
      {
        name: "MongoDB",
        reason:
          "결과 문서 형태가 아직 바뀌는 프로토타입이라 스키마 변경 부담 없이 저장",
      },
      {
        name: "Redis",
        reason:
          "반복 조회되는 목록을 캐시하고 쓰기 때 무효화해 같은 질의가 DB까지 가지 않게 함",
      },
      {
        name: "FFmpeg",
        reason: "외부 서버로 넘기기 전 원본을 압축해 전송량과 저장량을 줄임",
      },
      {
        name: "Jest · supertest",
        reason:
          "DB·캐시·외부 호출을 mock으로 끊어 네트워크 없이 도는 테스트를 만들고, 그러려고 핸들러와 로직을 분리",
      },
      {
        name: "Python · Streamlit",
        reason:
          "분석 로직과 화면을 한 파일에서 돌릴 수 있어 반복 엑셀 작업을 가장 짧은 경로로 자동화",
      },
      {
        name: "Docker",
        reason: "백엔드와 외부 연동 구성을 컨테이너로 묶어 같은 환경에서 띄움",
      },
    ],
    architecture: {
      nodes: [],
      edges: [],
      steps: [
        "웹 프런트가 처리 요청·목록·검색을 백엔드 REST API로 보냄",
        "단말·원본 서버에서 들어온 원본 데이터를 전처리에서 파일명 파싱 결과와 외부 조회 결과로 교차 검증",
        "외부 처리 서버와 외부 조회 서버를 한 핸들러에서 동시에 호출해 두 번 기다리지 않게 함",
        "넘기기 전 FFmpeg으로 압축해 전송량과 저장량을 줄임",
        "결과는 테넌트별 MongoDB에 저장하고 목록은 Redis 캐시로 응답, 쓰기가 일어나면 해당 캐시를 무효화",
      ],
    },
  },
};

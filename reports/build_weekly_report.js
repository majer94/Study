const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, Footer, Header, PageNumber, LevelFormat, PageBreak,
} = require('docx');

const FONT = 'Malgun Gothic';
const W = 9638; // A4 content width (2cm margins)
const C = { navy: '1F3864', red: 'C00000', orange: 'E36C09', yellow: 'BF8F00', grey: 'F2F2F2', redBg: 'FDE9E7', orBg: 'FDF1E3', yeBg: 'FFF8DC', blueBg: 'EAF1FB', line: 'BFBFBF' };

// ---------- helpers ----------
const run = (t, o = {}) => new TextRun({ text: t, font: FONT, size: o.size || 20, bold: o.bold, color: o.color, italics: o.italics });
function rich(text, o = {}) { // supports **bold** segments
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map(p => p.startsWith('**') ? run(p.slice(2, -2), { ...o, bold: true }) : run(p, o));
}
const P = (text, o = {}) => new Paragraph({ children: rich(text, o), spacing: { after: o.after ?? 80, line: 300 }, alignment: o.align });
const B = (text, lvl = 0) => new Paragraph({ children: rich(text), numbering: { reference: 'bul', level: lvl }, spacing: { after: 40, line: 290 } });
const N = (text) => new Paragraph({ children: rich(text), numbering: { reference: 'num', level: 0 }, spacing: { after: 60, line: 290 } });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(t, { size: 28, bold: true, color: 'FFFFFF' })], shading: { type: ShadingType.CLEAR, fill: C.navy, color: 'auto' } });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(t, { size: 24, bold: true, color: C.navy })], border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.navy, space: 2 } } });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [run(t, { size: 21, bold: true, color: '2E5597' })] });
const HR = () => new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.line, space: 1 } }, spacing: { after: 120 } });
const border = { style: BorderStyle.SINGLE, size: 4, color: C.line };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(content, width, o = {}) {
  const paras = (Array.isArray(content) ? content : [content]).map(t =>
    new Paragraph({ children: rich(t, { size: o.size || 17, bold: o.bold, color: o.color }), alignment: o.align, spacing: { after: 20, line: 260 } }));
  return new TableCell({ children: paras, width: { size: width, type: WidthType.DXA }, borders,
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 } });
}
function sevFill(s) { s = String(s); return s.includes('🔴') ? C.redBg : s.includes('🟠') ? C.orBg : s.includes('🟡') ? C.yeBg : undefined; }
function table(header, rows, widths, o = {}) {
  const tw = widths.reduce((a, b) => a + b, 0);
  return new Table({ width: { size: tw, type: WidthType.DXA }, columnWidths: widths, rows: [
    new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, widths[i], { bold: true, color: 'FFFFFF', fill: C.navy, size: 17 })) }),
    ...rows.map(r => new TableRow({ children: r.map((c, i) => cell(c, widths[i], { fill: (o.sevCol !== undefined && i === o.sevCol) ? sevFill(c) : (o.firstFill && i === 0 ? C.grey : undefined), bold: o.boldFirst && i === 0 })) })),
  ] });
}
function box(title, lines, fill = C.blueBg, edge = C.navy) {
  const b = { style: BorderStyle.SINGLE, size: 4, color: edge };
  const children = [new Paragraph({ children: [run(title, { bold: true, size: 21, color: edge })], spacing: { after: 80 } }),
    ...lines.map(l => l instanceof Paragraph ? l : new Paragraph({ children: rich(l, { size: 19 }), spacing: { after: 60, line: 290 } }))];
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({ children, width: { size: W, type: WidthType.DXA },
    borders: { top: b, bottom: b, right: b, left: { style: BorderStyle.SINGLE, size: 24, color: edge } }, shading: { type: ShadingType.CLEAR, fill, color: 'auto' }, margins: { top: 120, bottom: 120, left: 200, right: 200 } })] })] });
}
const SP = () => new Paragraph({ children: [], spacing: { after: 60 } });

const body = [];
const add = (...x) => body.push(...x);

// ---------- HEADER ----------
add(new Paragraph({ children: [run('KB국민카드 정보보호부 · 대외비(내부 경영진 보고용)', { size: 16, color: '7F7F7F' })], spacing: { after: 60 } }));
add(new Paragraph({ children: [run('주간 정보보호 동향 보고서', { size: 44, bold: true, color: C.navy })], spacing: { after: 60 } }));
add(new Paragraph({ children: [run('2026-12-02 ~ 2026-12-08 (KST) · 침해사고대응팀', { size: 22, color: '404040' })], spacing: { after: 60 } }));
add(new Paragraph({ children: [run('보고 대상: CEO · CIO · CISO · CPO · 정보보호부장  |  작성일: 2026-12-08', { size: 18, color: '595959' })], border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.navy, space: 4 } }, spacing: { after: 200 } }));

// ---------- SECTION 1 ----------
add(H1('SECTION 1 — EXECUTIVE SUMMARY'));
add(H2('금주 보안 기상도'));
add(table(['등급', '사유'], [
  ['🔴 위기', '현대카드 가맹점주 약 80만 명·NHN페이코 회원 약 606만 명 개인정보 유출 동시 공개(12-08) — 카드·간편결제 업권 직접 피해, NHN클라우드 광주 데이터센터 침해가 페이코 유출의 원인으로 보도'],
  ['🟠 경계', '산업은행(주민등록번호·계좌번호 포함 216명)·NH투자증권(누적 7,901명)·삼성증권·제주은행 등 금융권 연쇄 해킹, Exchange OWA(Outlook Web Access) 제로데이 실제 악용'],
  ['🟡 주의', '해킹 금융사 과징금 ‘매출 3%’ 전자금융거래법 개정안 정무위 소위 처리 불발(12-08), 금융권 580여 개사 외부접점 전수점검 결과 제출 기한 12-31'],
], [1400, W - 1400], { sevCol: 0, boldFirst: true }));
add(SP());
add(H2('핵심 위협 요약'));
add(box('이번 주 핵심 위협 (Key Threats)', [
  '이번 주 CISA(Cybersecurity and Infrastructure Security Agency, 미국 사이버보안·인프라보안청)는 Azure API Management(CVSS 9.8)·Ping Identity PingIDM(CVSS 9.3)·Acronis Backup 플러그인 등 4건을 KEV(Known Exploited Vulnerabilities, 알려진 악용 취약점 목록)에 추가했고, Microsoft는 정식 패치 없이 실제 악용 중인 Exchange OWA 제로데이(CVE-2026-145693, CVSS 9.3)를 공개하여 인증·API·메일 인프라가 동시에 공격 표면으로 부각되었다.',
  '해외 금융권에서는 미국 Principal Financial Group이 12-02 의심 활동 탐지 후 웹·모바일앱·콜센터를 오프라인 전환했으며, SOCRadar는 AI 에이전트 프레임워크를 활용한 공격으로 결제대행사 3곳에서 카드번호 737,793건이 탈취된 정황을 공개했다.',
  '국내에서는 현대카드 가맹점주 약 80만 명, NHN페이코 회원 약 606만 명(개인 약 570만·가맹점 약 36만)의 개인정보 유출이 12-08 동시 공개되었고, 페이코 유출은 NHN클라우드 광주 데이터센터 침해(NVIDIA GPU 드라이버 취약점 악용)에 따른 것으로 보도되었다.',
  '같은 기간 산업은행·NH투자증권·삼성증권·제주은행 해킹이 잇따라 확인되어 금융감독원은 ‘금융권 해킹 사고 대응 및 긴급 점검반’ TF(Task Force, 전담조직)를 통해 현장점검을 전자금융업자까지 확대했다.',
  '규제 측면에서는 해킹 금융사 과징금 상한을 50억 원에서 매출액 3%로 상향하는 전자금융거래법 개정안이 12-08 국회 정무위원회 법안심사소위에서 계속심사로 결정되었고, 580여 개 금융회사 외부접점·내부통제 전수점검 결과(CEO 서명) 제출 기한은 12-31이다.',
  '**당사 관점의 가장 긴급한 조치 사항은 NHN클라우드 이용 자산 및 공개 IoC(Indicator of Compromise, 침해지표) 통신 이력 점검과, 가맹점 조회 등 비로그인 공개 페이지에 대한 대량 조회 차단 통제 강화이다.**',
]));
add(SP());
add(H2('⚡ 긴급조치 Top 3'));
add(N('NHN클라우드 이용 자산(광주 리전 포함) 식별 및 공개 IoC(84.32.70.155, 66.165.226.43) 통신 이력 소급 점검·차단 — **보안관제센터 · 클라우드운영팀**'));
add(N('가맹점 조회·포인트 적립률 조회 등 비로그인 공개 웹페이지의 대량 조회 탐지(Rate Limiting·봇 차단) 및 응답 데이터 최소화 점검 — **웹서비스개발팀 · 가맹점시스템**'));
add(N('Azure API Management·PingIDM·Exchange Server(온프레미스) 사용 여부 확인 및 패치·긴급 완화 적용 — **인프라운영팀 · IAM(Identity and Access Management, 계정·접근관리) · 메일시스템**'));

// ---------- SECTION 2 ----------
add(new Paragraph({ children: [new PageBreak()] }));
add(H1('SECTION 2 — 사건 및 위협 현황 리스트'));
add(P('수집 기간: 2026-12-02 ~ 2026-12-08 (KST) · 총 17건 · 심각도 내림차순', { size: 18, color: '595959' }));
const S2 = [
  ['🔴 CRITICAL', '개인정보침해', '현대카드 가맹점주 개인정보 유출', '현대카드(가맹점주 약 80만 명)', '2026-12-08', '✅', '높음'],
  ['🔴 CRITICAL', '개인정보침해', 'NHN페이코 회원 개인정보 유출(CI 비암호화 포함)', 'NHN페이코(약 606만 명)', '2026-12-08', '✅', '높음'],
  ['🔴 CRITICAL', '공급망', 'NHN클라우드 광주 데이터센터 침해(GPU 드라이버 취약점)', 'NHN클라우드 및 고객사(약 7,200곳 보도)', '2026-12-06', '✅', '높음'],
  ['🔴 CRITICAL', '취약점 악용', 'Azure APIM·PingIDM 취약점 3건 CISA KEV 등재', 'Azure API Management·PingIDM 이용 기관', '2026-12-04', '✅', '높음'],
  ['🔴 CRITICAL', '취약점 악용', 'Acronis Backup(cPanel/Plesk 플러그인) CVE-2026-87887 KEV 등재', 'Acronis 플러그인 이용 호스팅 환경', '2026-12-03', '✅', '낮음'],
  ['🟠 HIGH', '개인정보침해', '산업은행 퇴직연금·뱅킹 사이트 해킹', 'KDB산업은행(고객 216명 잠정)', '2026-12-04', '✅', '높음'],
  ['🟠 HIGH', '개인정보침해', 'NH투자증권 고객 계좌번호 추가 유출', 'NH투자증권(누적 7,901명 보도)', '2026-12-04', '✅', '높음'],
  ['🟠 HIGH', '개인정보침해', '삼성증권·제주은행 해킹 — 금감원 현장점검', '삼성증권(13,895명)·제주은행(약 30명)', '2026-12-08', '✅', '높음'],
  ['🟠 HIGH', '취약점 악용', 'Exchange OWA 제로데이 CVE-2026-145693 실제 악용', 'Exchange Server SE(온프레미스) 운영 기관', '2026-12-06', '✅', '높음'],
  ['🟠 HIGH', '취약점 악용', 'NVIDIA GPU 드라이버 보안 업데이트 권고(KISA)', 'NVIDIA GPU 서버·컨테이너 환경', '2026-12-07', '✅', '중간'],
  ['🟠 HIGH', '랜섬웨어', 'LG에너지솔루션 사이버공격(랜섬웨어 추정)으로 글로벌 생산 중단', 'LG에너지솔루션(15개 공장)', '2026-12-07', '✅', '중간'],
  ['🟠 HIGH', 'APT·해킹', 'Principal Financial Group 침해로 고객 채널 오프라인', 'Principal Financial Group(미국)', '2026-12-02', '✅', '높음'],
  ['🟠 HIGH', 'APT·해킹', 'AI 에이전트 활용 결제대행사 침해, 카드번호 737,793건', '결제대행사 3곳(스페인·영국·러시아)', '2026-12-03', '⚠️', '높음'],
  ['🟠 HIGH', '피싱·사회공학', '카드 서비스 위장 안드로이드 뱅킹 트로이목마(인도)', '인도 은행·카드 고객', '2026-12-03', '⚠️', '중간'],
  ['🟡 MEDIUM', '정책·제도', '전자금융거래법 ‘매출 3% 과징금’ 개정안 정무위 소위 처리 불발', '전 금융회사', '2026-12-08', '✅', '높음'],
  ['🟡 MEDIUM', '정책·제도', '금감원 해킹대응 긴급점검반 TF 현장점검 확대·580개사 전수점검(12-31 기한)', '전 금융회사·전자금융업자', '2026-12-08', '✅', '높음'],
  ['🟡 MEDIUM', '취약점 악용', 'LiteLLM(CVE-2026-145672)·pnpm(CVE-2026-145650) CVSS 10.0 공개', 'LLM 게이트웨이·Node.js 개발환경', '2026-12-07', '⚠️', '중간'],
];
add(table(['심각도', '위협유형', '사건명', '피해 주체', '발생·공개일', '교차검증', '금융권 관련성'], S2, [1250, 1000, 2500, 1850, 1200, 700, 1138], { sevCol: 0 }));
add(P('※ 지정 Tier 2 보안기업(AhnLab ASEC, S2W, Mandiant 등)의 기간 내 금융권 관련 공개 보고서는 확인되지 않아(해당 기간 특이사항 없음), SOCRadar·CloudSEK·Brandefense·Orca 등 기타 보안기업 자료를 보조 활용함. DDoS 유형은 해당 기간 특이사항 없음.', { size: 16, color: '595959' }));

// ---------- SECTION 3 ----------
add(H1('SECTION 3 — 위협 유형별 통계'));
add(table(['위협유형', '건수', '심각도 분포'], [
  ['취약점 악용', '5', '🔴 2 / 🟠 2 / 🟡 1'],
  ['랜섬웨어', '1', '🟠 1'],
  ['APT·해킹', '2', '🟠 2'],
  ['개인정보침해', '5', '🔴 2 / 🟠 3'],
  ['공급망', '1', '🔴 1'],
  ['피싱·사회공학', '1', '🟠 1'],
  ['정책·제도', '2', '🟡 2'],
  ['**총계**', '**17**', '**🔴 5 / 🟠 9 / 🟡 3**'],
], [3200, 1400, W - 4600], { firstFill: true }));
add(SP());
add(box('통계 시사점', [
  '개인정보침해 5건(현대카드·NHN페이코·산업은행·NH투자증권·삼성증권·제주은행) 전부가 국내 금융·결제업권에서 발생하여, **금주 국내 위협의 중심은 금융권 고객정보 유출**이다.',
  '취약점 5건 중 4건이 인증(PingIDM)·API 게이트웨이(Azure APIM)·메일(Exchange)·GPU 인프라(NVIDIA) 등 **공통 기반 인프라**에 집중되어 있어 단일 패치 누락이 전사 침해로 확산될 수 있는 구조이다.',
], C.grey, '595959'));

// ---------- SECTION 4 ----------
add(new Paragraph({ children: [new PageBreak()] }));
add(H1('SECTION 4 — 주요 사건 상세 보고'));
add(P('SECTION 2의 17건 중 금융권 영향도·심각도가 높은 7건을 상세 분석한다.', { size: 18, color: '595959' }));

function detail(d) {
  add(H2(d.title));
  add(H3('사건 개요'));
  add(P(d.summary));
  d.w.forEach(x => add(B(x)));
  add(H3('메타데이터'));
  add(P('**[필수]**', { after: 20 }));
  d.req.forEach(x => add(B(x)));
  if (d.opt) { add(P('**[조건부]**', { after: 20 })); d.opt.forEach(x => add(B(x))); }
  add(H3('출처 및 교차확인'));
  d.src.forEach(x => add(B(x)));
  add(B(d.xc));
  add(box('💳 금융권 시사점', [`**[리스크]** ${d.risk}`, `**[영향]** ${d.impact}`, `**[조치]** ${d.action}`], C.yeBg, C.yellow));
  add(SP()); add(HR());
}

detail({
  title: '🔴 CRITICAL [개인정보침해] 현대카드 — 비로그인 가맹점 조회 페이지 비정상 대량 조회로 가맹점주 약 80만 명 정보 유출',
  summary: '현대카드는 2026-12-06 정오경 홈페이지 ‘가맹점별 적립률 조회’ 페이지에서 비정상적 대량 조회를 감지하고 접속기록 분석 과정에서 유출 징후를 확인하였다. 해당 페이지는 로그인 없이 가맹점명·주소·전화번호·포인트 적립률을 검색하는 공개 페이지이며, 공개 항목 외 성명·휴대전화·자택주소·이메일·암호화된 계좌번호의 유출 여부를 조사 중이다. 회사는 주민등록번호·카드 결제정보 유출은 없고 2차 피해는 현재까지 확인되지 않았다고 발표하였다. 보도에 따르면 2026년 카드사 첫 해킹 유출 사례이다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 현대카드 가맹점주', '언제: 2026-12-06 감지, 2026-12-08 공개', '어디서: 현대카드 홈페이지 가맹점 적립률 조회 페이지(대한민국)', '무엇을: 가맹점주 성명·연락처·자택주소·이메일·암호화 계좌번호(조사 중)', '어떻게: 비로그인 공개 조회 페이지에 대한 비정상 대량 조회(세부 기법 조사 중)', '얼마나: 중복 제외 약 80만 건'],
  req: ['발생·공개일: 2026-12-06(감지) / 2026-12-08(공개)', '공격 유형: T1190 Exploit Public-Facing Application(공개 웹페이지 대상) — 세부 기법 조사 중', '피해 규모: 가맹점주 약 80만 명(중복 제외)'],
  opt: ['유출 항목: 성명, 휴대전화·자택 전화번호, 자택주소, 이메일, 암호화된 계좌번호(조사 중) / 주민등록번호·카드결제정보 미유출(회사 발표)', '관련 규제: 개인정보 보호법 제34조(유출 통지·신고), 신용정보의 이용 및 보호에 관한 법률(신용정보법) 제39조의4(개인신용정보 누설 통지) — 계좌번호의 신용정보 해당 여부 조문 확인 필요'],
  src: ['출처 1: [T3] 보안뉴스 / 현대카드, 가맹점주 80만명 개인정보 유출... AI 악용 가능성 / 2026-12-08 / https://www.boannews.com/news/articleView.html?idxno=147861', '출처 2: [T4] SBS Biz / 현대카드, 가맹점주 80만명 개인정보 유출…계좌번호·주소 포함 / 2026-12-08 / https://biz.sbs.co.kr/article/20000351554', '보조: [T4] EBN / 현대카드도 해킹…가맹점주 80만명 개인정보 유출 / 2026-12-08 / https://www.ebn.co.kr/news/articleView.html?idxno=1734224'],
  xc: '교차확인: ✅ 확인 (회사 공식 발표 + 3개 매체 / 최고 신뢰도: T3)',
  risk: '동종 카드업권에서 공개 조회 기능을 통한 대량 유출이 확인되었다. 개인정보 보호법 제34조에 따른 유출 통지·신고 의무와, 계좌번호 등 신용정보가 포함될 경우 신용정보법상 통지 의무가 적용된다. 감독당국의 카드업권 공통 점검으로 확대될 경우 당사도 동일 기능에 대한 소명 부담이 발생한다.',
  impact: '유출 경로가 ‘로그인 없이 조회 가능한 가맹점 정보 페이지’로 확인된 만큼, 당사 홈페이지·앱의 가맹점 조회, 포인트·혜택 조회, 가맹점 가입 진행 조회 등 비로그인 기능이 내부 DB 필드를 과다 반환하거나 조회 횟수 제한이 없는 경우, 동일 방식의 자동화 수집으로 가맹점주 정보가 대량 유출될 수 있다.',
  action: '① 비로그인 조회 API 전수 목록화 후 응답 필드 최소화·마스킹 및 IP·세션 단위 Rate Limiting/봇 탐지 즉시 적용 — 웹서비스개발팀·WAF(Web Application Firewall, 웹방화벽) 운영 ② 최근 30일 가맹점 조회 페이지 접속로그 이상 대량 조회 소급 분석 — 보안관제센터',
});

detail({
  title: '🔴 CRITICAL [개인정보침해] NHN페이코 — 클라우드 데이터센터 침해 경유 회원 약 606만 명 정보 유출(CI·생년월일 비암호화)',
  summary: 'NHN페이코는 2026-12-08 개인회원 약 570만 명과 가맹점회원 약 36만 명(합계 약 606만 명)의 개인정보 유출을 공개하였다. 보도에 따르면 원인은 NHN클라우드 데이터센터 해킹이며, 생년월일·성별·국적·CI(Connecting Information, 연계정보)는 암호화되지 않은 상태로, 이름·주소·휴대전화번호·계좌번호는 암호화된 상태로 유출되었고 일부 회원은 암호화된 주민등록번호와 신분증 사본도 포함되었다. 회사는 로그인 ID·비밀번호, 결제 비밀번호, 카드정보, 암호화 키는 유출되지 않았다고 발표하였다. 금융감독원은 12-08부터 12-14까지 현장점검을 실시한다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 NHN페이코 회원', '언제: 2026-12-08 공개(유출 시점 조사 중)', '어디서: NHN클라우드 데이터센터 내 페이코 시스템(대한민국)', '무엇을: CI·생년월일·성별·국적(비암호화), 이름·주소·연락처·계좌번호(암호화), 일부 주민등록번호·신분증 사본(암호화)', '어떻게: NHN클라우드 데이터센터 침해 경유(세부 경로 조사 중)', '얼마나: 약 606만 명'],
  req: ['발생·공개일: 2026-12-08', '공격 유형: 조사 중(NHN클라우드 침해 연계 — T1199 Trusted Relationship 해당 여부 조사 중)', '피해 규모: 개인회원 약 570만 명 + 가맹점회원 약 36만 명'],
  opt: ['유출 항목: 위 ‘무엇을’ 항목과 동일', '관련 규제: 개인정보 보호법 제34조, 신용정보법 제39조의4, 전자금융거래법 제21조(안전성의 확보의무)'],
  src: ['출처 1: [T4] 전자신문 / NHN페이코 해킹…개인회원 570만명 정보 유출 / 2026-12-08 / https://www.etnews.com/20261208000294', '출처 2: [T4] MTN / NHN클라우드 해킹 일파만파…페이코 회원 606만명 생년월일·성별·국적·CI 무방비 노출 / 2026-12-08 / https://news.mtn.co.kr/article/2026120815593060637', '보조: [T4] 아시아경제 / NHN페이코 606만명 정보유출, 삼성證·제주銀 사고…금감원 현장점검(종합2보) / 2026-12-08 / https://view.asiae.co.kr/article/2026120817444218581'],
  xc: '교차확인: ✅ 확인 (회사 공식 발표 + 금감원 현장점검 + 3개 매체 / 최고 신뢰도: T4)',
  risk: '비암호화 CI 유출이 확인되었다. CI는 서비스 간 동일인 식별값이므로 타 유출 정보와 결합 시 명의도용·표적형 사기 위험이 커진다. 당사는 직접 피해 주체는 아니나, 간편결제 제휴·카드 연동 고객의 민원 및 부정사용 대응 비용이 발생할 수 있다.',
  impact: '페이코에 당사 카드를 등록한 고객이 유출 대상에 포함된 경우, 유출된 이름·연락처·생년월일을 이용한 카드사 사칭 스미싱, 비대면 본인확인 우회 시도, 카드 재발급·한도 상향 사칭 상담이 당사 콜센터·앱으로 유입될 수 있다.',
  action: '① FDS(Fraud Detection System, 이상거래탐지시스템)에 간편결제 연동 카드의 신규 기기 등록·연락처 변경 직후 거래 가중 탐지 룰 적용 — FDS팀 ② 콜센터 본인확인 시 생년월일·주소 등 유출 항목 단독 인증 금지 및 고객 대상 스미싱 주의 안내 — 고객보호팀·콜센터',
});

detail({
  title: '🔴 CRITICAL [공급망] NHN클라우드 광주 데이터센터 — NVIDIA GPU 드라이버 취약점 악용, 컨테이너→하이퍼바이저 침해',
  summary: 'NHN클라우드는 2026-11-29~12-05 사이 발생한 침해를 12-05 확인하고 12-06(일부 보도 12-07) 홈페이지에 공지하였다. 최초 침입 시도는 11-29 05:25경이며, 공격자는 일부 NVIDIA GPU 드라이버 취약점을 악용해 광주 리전 컨테이너 환경에 접근하였고 일부 하이퍼바이저 및 고객 인스턴스에서 외부 통신 흔적이 확인되었다. 회사는 공격 IP 차단, 경유 노드 격리, 운영 관리 도구 API 중지, 유출 의심 권한 삭제, 보안 패치 및 인증정보 교체를 시행하고 KISA에 신고하였다. 보도된 주요 고객사에는 KB금융그룹·한국은행 등이 포함되며 고객사는 약 7,200곳이다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 NHN클라우드 및 고객사', '언제: 2026-11-29 최초 침입 시도, 2026-12-05 확인, 2026-12-06 공지', '어디서: NHN클라우드 광주 데이터센터(국가 AI 데이터센터, 대한민국)', '무엇을: GPU 컨테이너 환경, 일부 하이퍼바이저 및 고객 인스턴스', '어떻게: NVIDIA GPU 드라이버 취약점 악용 → 컨테이너 탈출 → 외부 통신', '얼마나: 고객 인스턴스 영향 범위 조사 중 / 개인정보 유출은 NHN클라우드 공지 기준 미확인(이후 페이코 유출 공개)'],
  req: ['발생·공개일: 2026-11-29(최초 침입) / 2026-12-06(공지)', '공격 유형: T1068 Exploitation for Privilege Escalation, T1611 Escape to Host, T1071 Application Layer Protocol(외부 통신)', '피해 규모: 조사 중(고객사 약 7,200곳 중 영향 고객 수 미공개)'],
  opt: ['CVE: 미공개(악용된 NVIDIA 드라이버 CVE 미특정)', '패치 기한: 해당 없음(KISA NVIDIA 보안 업데이트 권고 2026-12-07 게시)', '침해지표: 84.32.70.155, 66.165.226.43(회사 공개 외부 통신 IP)', '관련 규제: 정보통신망법 제48조의3(침해사고 신고) — 조문 확인 필요, 전자금융감독규정(클라우드 이용) — 조문 확인 필요'],
  src: ['출처 1: [T4] 뉴스1 / NHN클라우드 광주 데이터센터 해킹…현재까지 개인정보 유출 미확인 / 2026-12-07 / https://www.news1.kr/it-science/security-hacking/6377862', '출처 2: [T4] 한국아이닷컴 / NHN클라우드 광주 데이터센터 해킹…“개인정보 유출 미확인” / 2026-12-07 / https://www.hankooki.com/news/articleView.html?idxno=350285', '보조: [T2] Brandefense / NHN Cloud GPU Intrusion: Customer Review / 2026-12-07 / https://brandefense.io/security-news/nhn-cloud-gpu-intrusion-customer-review'],
  xc: '교차확인: ✅ 확인 (회사 공지 + KISA 신고 + 독립 매체·보안기업 3개 / 최고 신뢰도: T2)',
  risk: '보도상 KB금융그룹이 NHN클라우드 주요 고객사로 명시되었다. 전자금융감독규정상 클라우드 이용 금융회사는 수탁사 침해에 대한 관리·보고 책임을 지며, 하이퍼바이저 수준 침해는 멀티테넌트 격리 가정 자체를 훼손하는 사안이다.',
  impact: '당사 또는 그룹 계열사의 워크로드(특히 GPU·AI 분석 인스턴스)가 광주 리전에 존재하는 경우, 공개된 외부 통신 IP와의 통신 이력이 있다면 인스턴스 내 자격증명·데이터 유출 가능성을 전제로 한 침해사고 대응이 필요하다. 해당 리전 미사용 시에도 NHN클라우드 콘솔·API 자격증명 공유 범위에 따라 영향 여부를 확인해야 한다.',
  action: '① NHN클라우드 계약·자산 현황(리전·인스턴스·API Key) 즉시 확인 및 IoC 2건 방화벽·프록시·DNS 로그 소급 조회 — 보안관제센터·클라우드운영팀 ② NHN클라우드에 공식 영향 여부 확인서 요청 및 클라우드 API Key·접근 자격증명 교체 — 정보보호부·IT구매',
});

detail({
  title: '🔴 CRITICAL [취약점 악용] Azure API Management·Ping Identity PingIDM — 실제 악용 확인, CISA KEV 등재(연방 조치기한 12-07)',
  summary: 'CISA는 2026-12-04 실제 악용 증거를 근거로 Azure API Management의 부적절 권한부여 취약점(CVE-2026-139934, CVSS 9.8)과 PingIDM 취약점 2건(CVE-2026-80325 정책 객체 검증 처리를 통한 임의 스크립트 실행, CVE-2026-80326 필드 수준 접근통제 우회)을 KEV에 추가하였다. 미국 연방기관 조치 기한은 2026-12-07이다. 영향 버전(APIM 티어 범위)과 CVE-2026-80326의 CVSS(9.3/8.8)는 매체 간 상이하여 벤더 권고문 확인이 필요하다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 해당 제품 이용 기관', '언제: 2026-12-04 KEV 등재', '어디서: Azure API Management(클라우드), PingIDM(온프레미스/클라우드) — 글로벌', '무엇을: API 게이트웨이 권한, ID 관리 서버 제어권', '어떻게: 부적절 권한부여, 인증 사용자의 스크립트 실행·접근통제 우회', '얼마나: 피해 기관 수 미공개'],
  req: ['발생·공개일: 2026-12-04', '공격 유형: T1190 Exploit Public-Facing Application, T1059 Command and Scripting Interpreter, T1078 Valid Accounts', '피해 규모: 미공개'],
  opt: ['CVE: CVE-2026-139934 (CVSS 9.8 / Critical), CVE-2026-80325 (CVSS 9.3 / Critical), CVE-2026-80326 (CVSS 9.3 또는 8.8 — 확인 중)', '영향 버전: Azure APIM Classic 티어(범위 매체 간 상이), PingIDM 특정 버전 — 벤더 권고문 확인 필요', 'CISA KEV 등재 여부: 예', '패치 기한: 2026-12-07(미 연방기관 기준)'],
  src: ['출처 1: [T1] CISA / CISA Adds Three Known Exploited Vulnerabilities to Catalog / 2026-12-04 / https://www.cisa.gov/news-events/alerts/2026/12/04/cisa-adds-three-known-exploited-vulnerabilities-catalog', '출처 2: [T3] CSO Online / CISA sounds the alarm on exploited Azure and PingIDM flaws / 2026-12-05 / https://www.csoonline.com/article/4257305/cisa-sounds-the-alarm-on-exploited-azure-and-pingidm-flaws.html'],
  xc: '교차확인: ✅ 확인 (2개 소스 / 최고 신뢰도: T1)',
  risk: 'CISA KEV 등재로 실제 악용이 확인되었다. API 게이트웨이와 ID 관리 시스템은 카드 승인·오픈API·마이데이터 연계 및 임직원 인증의 관문이므로, 침해 시 전자금융거래법 제21조 안전성 확보 의무 위반 소지와 대규모 신용정보 노출로 연결된다.',
  impact: '당사 또는 제휴 핀테크·마이데이터 연계 구간에서 Azure APIM(Classic) 또는 PingIDM을 사용하는 경우, 미패치 상태라면 API 접근권한 탈취를 통해 카드 조회·결제 API 무단 호출 및 계정 권한 상승이 가능하다.',
  action: '① CMDB(Configuration Management Database, 구성관리DB) 및 클라우드 구독 기준 Azure APIM·PingIDM 사용 여부 즉시 확인, 사용 시 벤더 패치 적용 및 관리 인터페이스 외부 노출 차단 — 인프라운영팀·IAM ② 제휴사·수탁사 대상 동일 제품 사용·패치 여부 확인 공문 발송 — 정보보호부',
});

detail({
  title: '🟠 HIGH [개인정보침해] KDB산업은행 — 퇴직연금·뱅킹 사이트 외부 침입, 주민등록번호·계좌번호 포함 13개 항목 유출',
  summary: '2026-12-03 13시경 산업은행 퇴직연금·뱅킹 사이트에 대한 해킹이 발생하였고, 산업은행은 12-04 비정상적 외부 접근 정황을 공개하였다. 국회 정무위원회 박대출 의원실은 12-07 고객 216명 정보 유출(잠정)을 공개하였으며, 유출 항목은 성명·주민등록번호·계좌번호·퇴직연금 계약번호·직장 주소 등 13개이다. 계좌 비밀번호·OTP(One-Time Password, 일회용 비밀번호)·카드번호는 유출 항목에 포함되지 않았고 금전 피해는 현재까지 확인되지 않았다. 금융위원회·금융감독원·금융보안원은 12-05부터 현장점검 중이다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 산업은행 퇴직연금 고객', '언제: 2026-12-03 발생, 2026-12-04 공개, 2026-12-07 규모 공개', '어디서: 산업은행 퇴직연금·뱅킹 사이트(대한민국)', '무엇을: 성명·나이·주민등록번호·고객번호·휴대전화·주소·이메일·계좌번호·퇴직연금 계약번호·거래명·계약일자·직장 주소 및 연락처', '어떻게: 외부 비정상 접근(세부 기법 조사 중)', '얼마나: 216명(잠정, 당국 보고 약 200명)'],
  req: ['발생·공개일: 2026-12-03 / 2026-12-04', '공격 유형: T1190 Exploit Public-Facing Application 해당 여부 조사 중', '피해 규모: 216명(잠정)'],
  opt: ['유출 항목: 상기 13개 항목', '관련 규제: 신용정보법 제39조의4, 개인정보 보호법 제34조, 전자금융거래법 제21조'],
  src: ['출처 1: [T4] EBN / 산업은행 해킹에 고객정보 유출…216명 잠정 집계 / 2026-12-07 / https://www.ebn.co.kr/news/articleView.html?idxno=1734142', '출처 2: [T4] 한국아이닷컴 / 산업은행 고객정보 유출…은행권 보안 점검 두 달 만에 또 사고 / 2026-12-07 / https://www.hankooki.com/news/articleView.html?idxno=350266'],
  xc: '교차확인: ✅ 확인 (은행 공지 + 금융당국 현장점검 + 2개 매체 / 최고 신뢰도: T4)',
  risk: '주민등록번호와 계좌번호가 함께 유출된 신용정보 유출이다. 금융당국 점검 범위에 인증·접근통제, API, 개발·테스트 시스템, 임시운영 시스템이 포함된 것으로 보도되어, 동일 범위가 전 금융권 점검 표준으로 적용될 가능성이 높다.',
  impact: '당사 퇴직연금·제휴 부가서비스·이벤트 페이지 등 주력 채널 외 웹서비스에서 접근통제가 상대적으로 약한 경우, 동일 경로로 주민등록번호·계좌번호가 노출될 수 있으며 이는 감독당국 점검 지적 사항으로 직결된다.',
  action: '① 개발·테스트·임시운영 시스템 및 부가 웹서비스의 외부 노출 여부와 실데이터 사용 여부 긴급 점검 — 정보보호부·애플리케이션개발팀 ② 주민등록번호 조회 가능 화면의 비정상 조회 탐지 룰 점검 — 보안관제센터',
});

detail({
  title: '🟠 HIGH [취약점 악용] Microsoft Exchange Server OWA — 조작 메일 열람만으로 스크립트 실행되는 제로데이(CVE-2026-145693) 실제 악용',
  summary: 'Microsoft는 2026-12-06 온프레미스 Exchange Server Subscription Edition의 OWA 크로스사이트 스크립팅(스푸핑 분류) 취약점 CVE-2026-145693(CVSS 9.3)이 실제 악용 중이라고 공개하였다. 공격자는 계정 없이 조작된 이메일을 발송하며, 수신자가 OWA에서 열람 시 브라우저에서 스크립트가 실행된다. 정식 패치는 미제공 상태이며 Exchange Emergency Mitigation Service(기본 활성)를 통한 완화 규칙이 배포되었다. Exchange Online은 영향이 없으며, 지원 종료된 Exchange 2016/2019는 영구 취약 상태로 간주된다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 온프레미스 Exchange 운영 기관', '언제: 2026-12-06 공개', '어디서: Exchange Server SE OWA(글로벌)', '무엇을: 사용자 메일함 열람·발송 권한(세션)', '어떻게: 조작 메일 → OWA 열람 시 스크립트 실행', '얼마나: 피해 기관 수 미공개'],
  req: ['발생·공개일: 2026-12-06', '공격 유형: T1566 Phishing, T1059.007 JavaScript, T1114 Email Collection', '피해 규모: 미공개'],
  opt: ['CVE: CVE-2026-145693 (CVSS 9.3 / Critical)', '영향 버전: Exchange Server Subscription Edition 전 업데이트 수준, Exchange 2016/2019(지원 종료)', 'CISA KEV 등재 여부: 확인 중(등재 시 CRITICAL 상향)', '패치 기한: 해당 없음(정식 패치 미제공, 긴급 완화 적용)'],
  src: ['출처 1: [T3] CSO Online / Microsoft warns of actively exploited Exchange Server OWA vulnerability / 2026-12-06 / https://www.csoonline.com/article/4257645/microsoft-warns-of-actively-exploited-exchange-server-owa-vulnerability.html', '출처 2: [T2] Orca Security / Exchange CVE-2026-145693: OWA Zero-Day Exploited / 2026-12-07 / https://orca.security/resources/blog/microsoft-exchange-server-zero-day-actively-exploited-in-the-wild/'],
  xc: '교차확인: ✅ 확인 (벤더 공식 공개 + 2개 독립 소스 / 최고 신뢰도: T2)',
  risk: '패치 부재 상태의 실제 악용이 확인되었다. 임직원 메일함 탈취는 내부 문서·고객 민원 첨부·제휴 계약 정보 유출과 내부자 사칭 BEC(Business Email Compromise, 기업 메일 사칭 사기)로 이어질 수 있다.',
  impact: '당사가 온프레미스 Exchange(특히 2016/2019 잔존 서버)를 운영하고 OWA를 외부에 노출한 경우, 임직원이 조작 메일을 OWA에서 열람하는 것만으로 메일함 열람·발송 권한이 탈취될 수 있다.',
  action: '① Exchange EEMS(Emergency Mitigation Service) 활성 상태 및 완화 규칙 적용 여부 즉시 확인, OWA 외부 접근은 VPN·조건부 접근 뒤로 제한 — 메일시스템 운영 ② 지원 종료 Exchange 서버 격리·전환 일정 확정 — 인프라운영팀',
});

detail({
  title: '🟠 HIGH [APT·해킹] 결제대행사 3곳 — AI 에이전트 프레임워크 활용 침해로 카드번호 737,793건 탈취 정황(SOCRadar)',
  summary: 'SOCRadar는 노출된 공격자 서버 분석을 통해 스페인·영국·러시아 결제대행사 3곳에서 형식 검증을 통과한 고유 카드번호 737,793건(유효기간 미경과 400,250건, CVV 포함 184,965건)을 확인했다고 공개하였고 관련 보도는 2026-12-01~12-03 이어졌다. SOCRadar는 오픈소스 Strix·Cairn 프레임워크 활용을 중간 신뢰도로 평가하였으며, 사람이 지시하고 AI 에이전트가 실행한 구조로 설명하였다. 카드의 실제 사용 가능 여부와 판매 정황은 확인되지 않았으며 공격 주체는 미공개이다.',
  w: ['누가: 공격 주체 미공개 / 피해 주체 결제대행사 3곳 및 카드 발급사 고객', '언제: 2026-11-30 SOCRadar 공개, 2026-12-03 보도', '어디서: 스페인·영국·러시아 결제대행사', '무엇을: 카드번호·유효기간·CVV', '어떻게: AI 에이전트 기반 자동화 침해(세부 TTP 조사 중)', '얼마나: 카드번호 737,793건(영국 Barclays 13,000건 이상)'],
  req: ['발생·공개일: 2026-11-30(원문) / 2026-12-03(보도)', '공격 유형: T1190 Exploit Public-Facing Application, T1119 Automated Collection — 세부 조사 중', '피해 규모: 카드번호 737,793건(사용 가능성 미검증)'],
  opt: ['유출 항목: 카드번호, 유효기간, CVV(일부), 명의정보(fullz 형태 정리)', '관련 규제: 해당 없음(해외 사건) / 국내 동일 사고 시 여신전문금융업법·신용정보법 적용 — 조문 확인 필요'],
  src: ['출처 1: [T3] Security Affairs / 737,793 Payment Cards Found on Server Linked to AI-Assisted Attacks / 2026-12-01 / https://securityaffairs.com/204347/cyber-crime/737793-payment-cards-found-on-server-linked-to-ai-assisted-attacks.html', '출처 2: [T3] Hackread / AI-Assisted Cybercrime Campaign Stole 737,793 Payment Card Numbers / 2026-12-02 / https://hackread.com/ai-cybercrime-campaign-stole-payment-card-numbers/'],
  xc: '교차확인: ⚠️ 미확인 (단일 원천 — T2 SOCRadar 연구 결과의 재인용, 피해 기관 공식 발표 없음)',
  risk: 'AI 에이전트를 이용한 결제 인프라 침해가 연구기관에 의해 보고되었다. 국내 제휴 PG(Payment Gateway, 전자지급결제대행)사의 유사 침해 시 당사 발급카드 대량 재발급 비용과 부정사용 보상 책임이 발생한다. 금주 제주은행 사고에서도 AI 에이전트 활용 정황이 보도되어 국내 확산 신호로 관리가 필요하다.',
  impact: '당사 발급 카드가 해외 결제대행사 경유 거래에 사용된 경우, 해당 카드번호·CVV가 유출 목록에 포함되어 CNP(Card Not Present, 비대면) 부정사용이 발생할 수 있다.',
  action: '① 국제 브랜드사(Visa·Mastercard) CAMS(Compromised Account Management System, 유출카드 통보) 통보 모니터링 강화 및 통보 카드 선제 재발급 기준 점검 — 카드보안·FDS팀 ② 주요 PG·VAN 제휴사 대상 침해 여부·자동화 공격 대응체계 확인 — 제휴관리·정보보호부',
});

// ---------- SECTION 5 ----------
add(new Paragraph({ children: [new PageBreak()] }));
add(H1('SECTION 5 — 즉시 조치 권고'));
add(table(['우선순위', '조치 항목', '담당 부서/시스템', '완료 기한', '근거 사건'], [
  ['🔴 1순위', 'NHN클라우드 이용 자산 식별 및 IoC(84.32.70.155, 66.165.226.43) 통신 이력 소급 점검·차단, 클라우드 API Key 교체', '보안관제센터·클라우드운영팀', '**즉시**', 'NHN클라우드 침해'],
  ['🔴 1순위', '비로그인 공개 조회 페이지(가맹점·포인트·혜택) Rate Limiting·봇 탐지·응답 필드 최소화', '웹서비스개발팀·WAF', '**즉시**', '현대카드 유출'],
  ['🔴 1순위', 'Azure APIM·PingIDM 사용 여부 확인 및 패치, 관리 인터페이스 외부 노출 차단', '인프라운영팀·IAM', '**즉시**', 'CISA KEV(12-04)'],
  ['🔴 1순위', 'Exchange EEMS 완화 적용 확인, OWA 외부 노출 제한, 2016/2019 잔존 서버 격리', '메일시스템 운영', '**즉시**', 'Exchange OWA 제로데이'],
  ['🟠 2순위', '페이코·현대카드 유출정보 악용 대비 FDS 명의도용·스미싱 룰 강화 및 콜센터 본인확인 기준 보완', 'FDS팀·고객보호팀·콜센터', '**금주 내**', 'NHN페이코 유출'],
  ['🟠 2순위', '부가 웹서비스·개발/테스트/임시운영 시스템 외부 노출·실데이터 사용 긴급 점검', '정보보호부·애플리케이션개발팀', '**금주 내**', '산업은행·NH투자증권·삼성증권'],
  ['🟠 2순위', 'NVIDIA GPU 드라이버 버전 점검 및 KISA 권고 패치 적용(AI·분석 GPU 서버, 컨테이너 호스트)', 'AI플랫폼팀·인프라운영팀', '**금주 내**', 'NVIDIA 권고·NHN클라우드'],
  ['🟠 2순위', 'Acronis 백업 플러그인(cPanel/Plesk) 사용 여부 확인 및 패치', '인프라운영팀', '**금주 내**', 'CISA KEV(12-03)'],
  ['🟡 3순위', '금감원 외부접점·내부통제 전수점검 결과 CEO 서명 제출(미등재 시스템 포함)', '정보보호부·IT기획팀', '**이달 내**(12-31)', '금감원 긴급점검 TF'],
  ['🟡 3순위', 'LiteLLM·pnpm 사용 여부 확인 및 업그레이드(pnpm 12.10.0 이상), LLM 게이트웨이 API Key 교체', 'AI플랫폼팀·DevOps', '**이달 내**', 'LiteLLM·pnpm CVSS 10.0'],
  ['🟡 3순위', '클라우드·SaaS 위수탁 계약에 침해 통지 SLA·IoC 공유·하이퍼바이저 격리 검증 조항 반영', '정보보호부·IT구매', '**이달 내**', 'NHN클라우드 침해'],
], [1050, 3650, 1950, 1150, 1838], { sevCol: 0 }));

// ---------- SECTION 6 ----------
add(new Paragraph({ children: [new PageBreak()] }));
add(H1('SECTION 6 — 사고 개별 분석 리포트'));
add(P('경영진 의사결정이 필요한 3건: ① 현대카드 가맹점주 정보 유출 ② NHN클라우드 침해 및 페이코 유출(공급망) ③ Azure APIM·PingIDM KEV 등재 취약점', { size: 18, color: '595959' }));

function report(r) {
  add(new Paragraph({ children: [run(r.title, { size: 26, bold: true, color: C.red })], spacing: { before: 240, after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: C.red, space: 2 } } }));
  add(H3('1. 사고 개요 및 규모')); r.s1.forEach(x => add(B(x)));
  add(H3('2. 사고 원인 및 경위')); r.s2.forEach(x => add(B(x)));
  add(H3('3. 현재 대응 상황')); r.s3.forEach(x => add(B(x)));
  add(H3('4. 경영진 제언'));
  add(box('비즈니스 리스크', r.biz.map(x => x), C.redBg, C.red));
  add(SP());
  add(box('대응 전략', r.str.map(x => x), C.blueBg, C.navy));
  add(H3('5. 관련 출처')); r.src.forEach(x => add(B(x)));
  add(HR());
}

report({
  title: '[보고] 현대카드 가맹점주 개인정보 유출 사고 분석 및 대응 리포트',
  s1: ['발견 시점: 2026-12-06 (현대카드 자체 모니터링 — 가맹점별 적립률 조회 페이지 비정상 대량 조회 감지)', '유출·피해 규모: 약 80만 건(가맹점주 기준 중복 제외, 전체 가맹점주 대비 비중 미공개)', '피해 항목: 성명, 휴대전화·자택 전화번호, 자택주소, 이메일, 암호화된 계좌번호(조사 중) / 주민등록번호·카드결제정보 미유출(회사 발표)'],
  s2: ['공격 유형: 비로그인 공개 조회 페이지 대상 비정상 대량 조회 — T1190 Exploit Public-Facing Application(세부 기법 조사 중)', '기술적 원인: 공개 조회 기능이 공개 항목 외 정보까지 노출된 경위 조사 중 / 관리적 원인: 미공개', '발견 배경: 접속기록 분석 과정에서 유출 징후 확인 후 금감원·개인정보보호위원회 신고 및 12-08 공개', '발생 추정 시점: 조사 중 (보안뉴스·SBS Biz 2026-12-08)'],
  s3: ['즉시 대응: 이상 접근 IP 및 우회접속 IP 차단', '보안 강화: 보안 모니터링 강화', '유관기관 신고: 금융감독원·개인정보보호위원회 신고 완료, 가맹점주 대상 이메일·문자 개별 통지'],
  biz: ['**법적·규제:** 개인정보 보호법 제34조(유출 통지·신고), 신용정보법 제39조의4 적용 대상이다. 동종 사고 발생 시 개인정보 보호법 제64조의2(과징금)에 따른 제재 대상이 되며, 부과 수준은 위원회 결정에 따른다(조문 확인 필요).', '**평판·고객:** 가맹점주 정보 유출은 가맹점 이탈·제휴 협상력 저하로 이어지며, 카드업권 첫 해킹 유출로 보도되어 업권 전반 신뢰 하락 요인이 된다.', '**재무·운영:** 개별 통지·콜센터 대응·보상 비용과 감독당국 업권 공통 점검 대응 공수가 발생한다.'],
  str: ['**즉시 (24시간 이내):** 당사 비로그인 조회 API 전수 목록화, 응답 필드 마스킹, IP·세션 기준 Rate Limiting과 봇 차단 정책 적용 — 웹서비스개발팀·WAF', '**단기 (1~2주 이내):** 최근 90일 조회 로그 이상 패턴 소급 분석, 공개 페이지 개발 보안 기준(OWASP API Security Top 10 — API3 과도한 데이터 노출 대응) 개정 — 정보보호부', '**중장기 (1분기 이내):** AI·봇 기반 자동화 수집 대응을 위한 봇 관리 솔루션 도입 및 API 게이트웨이 일원화(예산·인력: 솔루션 도입비 및 API 보안 전담 인력 1명 이상 검토)'],
  src: ['[T3] 보안뉴스 / 현대카드, 가맹점주 80만명 개인정보 유출... AI 악용 가능성 / 2026-12-08 / https://www.boannews.com/news/articleView.html?idxno=147861', '[T4] SBS Biz / 현대카드, 가맹점주 80만명 개인정보 유출…계좌번호·주소 포함 / 2026-12-08 / https://biz.sbs.co.kr/article/20000351554', '[T4] EBN / 현대카드도 해킹…가맹점주 80만명 개인정보 유출 / 2026-12-08 / https://www.ebn.co.kr/news/articleView.html?idxno=1734224', '[T4] 중앙이코노미뉴스 / “카드사 올해 첫 해킹”…현대카드, 가맹점주 피해 최소화 / 2026-12-08 / https://www.joongangenews.com/news/articleView.html?idxno=569780'],
});

report({
  title: '[보고] NHN클라우드 데이터센터 침해 및 NHN페이코 606만 명 유출(공급망) 사고 분석 및 대응 리포트',
  s1: ['발견 시점: 2026-12-05 (NHN클라우드 자체 확인), 2026-12-06 고객 공지, 2026-12-08 페이코 유출 공개', '유출·피해 규모: 페이코 회원 약 606만 명(개인 약 570만·가맹점 약 36만) / NHN클라우드 고객사 약 7,200곳 중 영향 범위 조사 중', '피해 항목: CI·생년월일·성별·국적(비암호화), 이름·주소·휴대전화·계좌번호(암호화), 일부 주민등록번호·신분증 사본(암호화)'],
  s2: ['공격 유형: NVIDIA GPU 드라이버 취약점 악용 컨테이너 탈출 — T1068, T1611 / 외부 통신 T1071', '기술적 원인: GPU 드라이버 취약점(CVE 미특정)으로 컨테이너에서 하이퍼바이저까지 접근 / 관리적 원인: 최초 침입(11-29)부터 확인(12-05)까지 6일 소요, 페이코 CI·생년월일 비암호화 저장', '발견 배경: NHN클라우드 홈페이지 공지(12-06) 및 KISA 신고, 이후 페이코 공지·금융당국 보고(12-08)', '발생 추정 시점: 2026-11-29 05:25경 최초 침입 시도 (뉴스1·이투데이 보도)'],
  s3: ['즉시 대응: 공격 IP 차단, 경유 노드 격리, 운영 관리 도구 API 중지, 유출 의심 권한 삭제', '보안 강화: 보안 패치 적용 및 인증정보 교체, 고객사에 공격 IP 통신 이력 점검 권고', '유관기관 신고: NHN클라우드 KISA 신고 / 페이코 금융위·금감원 보고 및 개인정보보호위원회 신고 / 금감원 페이코 현장점검(12-08~12-14)'],
  biz: ['**법적·규제:** 클라우드 이용 금융회사는 전자금융감독규정상 수탁사 관리 책임을 부담한다(조문 확인 필요). 수탁사 침해로 당사 정보가 유출된 경우에도 개인정보 보호법 제34조·신용정보법 제39조의4의 통지 의무는 당사에 귀속된다.', '**평판·고객:** 보도상 KB금융그룹이 NHN클라우드 주요 고객사로 명시되어, 당사 영향 여부에 대한 언론·고객 문의가 예상된다. 사실 확인 전 대외 커뮤니케이션 기준 마련이 필요하다.', '**재무·운영:** 영향 확인 시 인스턴스 재구축·자격증명 전면 교체·포렌식 비용이 발생하며, 클라우드 사업자 전환 검토 시 이전 비용과 서비스 중단 리스크가 수반된다.'],
  str: ['**즉시 (24시간 이내):** NHN클라우드 이용 자산(리전·인스턴스·API Key) 확인, IoC 통신 이력 소급 조회, 콘솔·API 자격증명 교체 — 보안관제센터·클라우드운영팀', '**단기 (1~2주 이내):** NHN클라우드 공식 영향 확인서 수령, 그룹 정보보호 협의체를 통한 계열사 공동 대응 및 대외 커뮤니케이션 문안 확정 — 정보보호부·홍보팀', '**중장기 (1분기 이내):** 클라우드 수탁사 보안 평가에 하이퍼바이저·GPU 격리 검증, 침해 통지 SLA(24시간), IoC 공유 의무 반영 및 CI 등 식별값 암호화 저장 전수 점검(예산: 제3자 위험관리 체계 고도화 및 외부 진단 비용 반영)'],
  src: ['[T4] 뉴스1 / NHN클라우드 광주 데이터센터 해킹…현재까지 개인정보 유출 미확인 / 2026-12-07 / https://www.news1.kr/it-science/security-hacking/6377862', '[T4] 한국아이닷컴 / NHN클라우드 광주 데이터센터 해킹…“개인정보 유출 미확인” / 2026-12-07 / https://www.hankooki.com/news/articleView.html?idxno=350285', '[T4] 전자신문 / NHN페이코 해킹…개인회원 570만명 정보 유출 / 2026-12-08 / https://www.etnews.com/20261208000294', '[T4] MTN / 금감원, NHN페이코 정보 유출 현장점검 착수 / 2026-12-08 / https://news.mtn.co.kr/article/2026120818125278292', '[T2] Brandefense / NHN Cloud GPU Intrusion: Customer Review / 2026-12-07 / https://brandefense.io/security-news/nhn-cloud-gpu-intrusion-customer-review'],
});

report({
  title: '[보고] Azure API Management·PingIDM KEV 등재 취약점 분석 및 대응 리포트',
  s1: ['발견 시점: 2026-12-04 (CISA KEV 등재 — 실제 악용 증거 기반)', '유출·피해 규모: 미공개(악용 피해 기관 수 미공개)', '피해 항목: 미공개 / 취약점 특성상 API 게이트웨이 권한 및 ID 관리 서버 제어권'],
  s2: ['공격 유형: T1190 Exploit Public-Facing Application, T1059 Command and Scripting Interpreter, T1078 Valid Accounts', '기술적 원인: Azure APIM 부적절 권한부여(CVE-2026-139934, CVSS 9.8), PingIDM 정책 객체 검증 처리 결함(CVE-2026-80325, CVSS 9.3) 및 필드 수준 접근통제 우회(CVE-2026-80326) / 관리적 원인: 해당 없음(벤더 취약점)', '발견 배경: CISA KEV 등재 공지(12-04), 연방기관 조치 기한 12-07', '발생 추정 시점: 조사 중 (CISA 2026-12-04)'],
  s3: ['즉시 대응: Microsoft·Ping Identity 벤더 보안 권고 및 수정 버전 배포(세부 버전은 벤더 권고문 확인 필요)', '보안 강화: 미국 연방기관 BOD(Binding Operational Directive, 구속력 있는 운영지침)에 따른 12-07까지 조치 의무', '유관기관 신고: 해당 없음(국내 피해 신고 미확인)'],
  biz: ['**법적·규제:** 인증·API 인프라 미패치로 침해 발생 시 전자금융거래법 제21조(안전성 확보의무) 위반 소지가 있으며, 현재 국회 계류 중인 매출 3% 과징금 개정안이 통과될 경우 제재 수준이 크게 상향된다.', '**평판·고객:** 오픈API·마이데이터·간편결제 연동 구간 침해는 제휴사 연쇄 영향을 유발한다.', '**재무·운영:** 긴급 패치에 따른 API·SSO(Single Sign-On, 통합인증) 서비스 일시 중단 비용이 발생하나 침해 대응 비용 대비 낮다.'],
  str: ['**즉시 (24시간 이내):** Azure 구독·CMDB 기준 APIM(Classic 티어)·PingIDM 사용 현황 확인, 사용 시 패치 또는 외부 노출 차단 — 인프라운영팀·IAM', '**단기 (1~2주 이내):** 제휴사·수탁사 대상 동일 제품 사용·패치 확인, KEV 등재 취약점 72시간 내 조치 내부 기준 수립 — 정보보호부', '**중장기 (1분기 이내):** Zero Trust(제로트러스트) 관점의 ID·API 계층 지속 검증 체계(취약점 자동 매핑·노출면 관리 ASM(Attack Surface Management, 공격표면관리)) 도입 — 예산·인력 반영'],
  src: ['[T1] CISA / CISA Adds Three Known Exploited Vulnerabilities to Catalog / 2026-12-04 / https://www.cisa.gov/news-events/alerts/2026/12/04/cisa-adds-three-known-exploited-vulnerabilities-catalog', '[T3] CSO Online / CISA sounds the alarm on exploited Azure and PingIDM flaws / 2026-12-05 / https://www.csoonline.com/article/4257305/cisa-sounds-the-alarm-on-exploited-azure-and-pingidm-flaws.html', '[T2] Brandefense / CISA APIM PingIDM KEV Additions / 2026-12-05 / https://brandefense.io/security-news/cisa-apim-pingidm-kev-additions/'],
});

// ---------- 부록: SECTION 2 기타 출처 ----------
add(H2('부록 — SECTION 2 기타 사건 출처'));
[
  'Acronis CVE-2026-87887: [T1] CISA / CISA Adds One Known Exploited Vulnerability to Catalog / 2026-12-03 / https://www.cisa.gov/news-events/alerts/2026/12/03/cisa-adds-one-known-exploited-vulnerability-catalog · [T3] Networks Asia / https://www.networksasia.net/cybersecurity/acronis-backup-plugin-flaw-exploited/ (CVSS 7.5/9.5 매체 간 상이, 연방 조치기한 2026-12-17)',
  'NH투자증권: [T4] 서울파이낸스 / NH투자증권, 고객 2859명 개인정보 유출···계좌번호도 포함 / 2026-12-04 / https://www.seoulfn.com/news/articleView.html?idxno=645011 · [T4] 뉴스웨이 / https://newsway.co.kr/news/view?ud=2026120418231122419',
  '삼성증권·제주은행: [T4] 디지털데일리 / 금감원, 삼성증권·제주은행 해킹 사고 현장점검 / 2026-12-08 / https://www.ddaily.co.kr/page/view/2026120813473114250 · [T4] 노컷뉴스 / https://www.nocutnews.co.kr/news/6618491',
  'NVIDIA GPU 드라이버: [T1] KISA 보호나라 보안공지(NVIDIA 제품 보안 업데이트 권고, 2026-12-07) / https://www.boho.or.kr/kr/bbs/list.do?menuNo=205020&bbsId=B0000133 · [T3] i10x / https://i10x.ai/news/nhn-cloud-breach-nvidia-gpu-driver-hypervisor-gwangju-ai-data-center',
  'LG에너지솔루션: [T3] 보안뉴스 / LG엔솔, 해킹으로 전 생산 라인 ‘중지’ / 2026-12-07 / https://www.boannews.com/news/articleView.html?idxno=147814 · [T3] 데일리시큐 / https://www.dailysecu.com/news/articleView.html?idxno=210018',
  'Principal Financial Group: [T3] BleepingComputer / Principal Financial Group hit by cyberattack, takes systems offline / 2026-12 / https://www.bleepingcomputer.com/news/security/principal-financial-group-cyberattack-forces-systems-offline/ · DysruptionHub / https://dysruptionhub.com/principal-financial-group-cybersecurity-incident-account-outage/',
  '인도 카드 서비스 위장 트로이목마: [T2] CloudSEK / Fake Card-Service Apps … Targets Indian Bank Customers / 2026-12-03 / https://www.cloudsek.com/blog/fake-card-service-android-apps-target-indian-bank-customers',
  '전자금융거래법 과징금: [T4] 쿠키뉴스 / 해킹 금융사 ‘매출 3% 과징금’ 처리 불발…연내 입법 ‘안갯속’ / 2026-12-08 / https://www.kukinews.com/article/view/kuk202612080215 · [T4] 이투데이 / https://www.etoday.co.kr/news/view/2658433',
  '금감원 긴급점검 TF·전수점검: [T4] 노컷뉴스 / 금감원, 삼성증권·제주은행 현장점검 중…해킹대응TF 본격화 / 2026-12-08 / https://www.nocutnews.co.kr/news/6618491 · [T3] 보안뉴스 / 금융당국 ‘580개 금융사 보안 전수점검’ 본격화 / https://www.boannews.com/news/articleView.html?idxno=147309',
  'LiteLLM·pnpm: [T3] TheHackerWire / Weekly Vulnerability Roundup (Nov 30–Dec 6) / 2026-12-07 / https://www.thehackerwire.com/weekly-vulnerability-roundup-dec-7-2026-cisa-kev-azure-litellm-pnpm/',
].forEach(x => add(B(x)));

// ---------- 자체검증 ----------
add(H1('자체검증 결과'));
add(box('[자체검증 결과]', [
  '① 논리적 비약 여부: 있음 → 수정 완료. NHN클라우드 침해와 페이코 유출의 인과관계는 ‘보도 기준’으로 한정 표기하고, 당사 영향은 “~한 경우” 조건절로만 기술함.',
  '② 추측성 표현 여부: 있음 → 수정 완료. 현대카드 사건의 “AI 악용 가능성”(보안뉴스 분석)은 회사 확인 사항이 아니므로 사건 개요에서 제외. Exchange OWA는 KEV 등재 미확인으로 CRITICAL이 아닌 HIGH로 분류하고 “등재 시 상향”으로 표기.',
  '③ 실무 적용 가능성: 적합 — 모든 조치에 담당 부서·기한·근거 사건 명시. 단, 조직명은 표준 명칭으로 기재하였으므로 당사 실제 조직도에 맞춰 배정 필요.',
  '④ 출처 검증 상태: ✅ 확인 14건 / ⚠️ 미확인 3건(SOCRadar 카드 탈취, CloudSEK 인도 트로이목마, LiteLLM·pnpm)',
  '⑤ 날짜·기간 기준 검증: KST 기준 2026-12-02~2026-12-08 충족. 예외 — (a) SOCRadar 원문 공개 2026-11-30, 국내외 보도 12-01~12-03으로 기간 내 보도 기준 반영 (b) 삼성증권 유출 발생 2026-11-21, 금감원 현장점검 착수(12-07) 기준 반영 (c) NHN클라우드 최초 침입 2026-11-29, 공지 12-06 기준 반영. 기간 외 사건(금융보안원 해킹 11-09, 신한은행 유출 10-01)은 제외.',
  '※ 수집 환경 제약: 본 세션에서는 일부 언론사 원문 페이지 직접 열람이 네트워크 정책상 제한되어, 검색엔진 수집 결과(제목·요지)를 기반으로 교차검증함. 금감원·금융위 기간 내 공식 보도자료 원문은 확인되지 않아 언론 보도로 대체함(Tier 1 금융당국: 해당 기간 공식 보도자료 원문 미확인).',
], C.grey, '404040'));

const doc = new Document({
  creator: '침해사고대응팀', title: '주간 정보보호 동향 보고서 2026-12-02~2026-12-08',
  styles: {
    default: { document: { run: { font: FONT, size: 20 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 21, bold: true }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 240 } } } }, { level: 1, format: LevelFormat.BULLET, text: '◦', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 240 } } } }] },
    { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run('주간 정보보호 동향 보고서 · 2026-12-02 ~ 2026-12-08', { size: 16, color: '7F7F7F' })] })] }) },
    footers: { default: new Footer({ children: [
      new Paragraph({ alignment: AlignmentType.CENTER, children: [run('침해사고대응팀 · 생성형 AI 자동 수집·분석 · 2026-12-08  |  ', { size: 15, color: '7F7F7F' }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 15, color: '7F7F7F' })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, children: [run('출처: T1 CISA·KISA / T2 Brandefense·Orca·SOCRadar·CloudSEK / T3 보안뉴스·데일리시큐·BleepingComputer·CSO Online·Security Affairs / T4 SBS Biz·전자신문·뉴스1·아시아경제·EBN 등', { size: 14, color: '7F7F7F' })] }),
    ] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(process.argv[2], b); console.log('written'); });

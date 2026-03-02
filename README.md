# Figma Claude Mac

Claude Code를 위한 macOS 네이티브 채팅 인터페이스. Figma MCP 연동을 통해 채팅으로 Figma 디자인을 조작할 수 있습니다.

## 프로젝트 목표

### 1. Claude Code 채팅 UI
- CLI 환경이 불편한 사용자를 위한 **GUI 채팅 인터페이스** 제공
- Claude Code CLI를 내부적으로 실행하고, 결과를 채팅 형태로 표시
- macOS 네이티브 앱 경험 (Electron 기반)

### 2. Figma MCP 연동
- Figma MCP Server와 연결하여 채팅으로 Figma 디자인 조작
- 디자인 컨텍스트 조회, 스크린샷 캡처, 메타데이터 분석
- Code Connect 매핑을 통한 디자인-코드 연결

## 기술 스택

| 구분 | 기술 |
|------|------|
| 프레임워크 | Electron |
| 프론트엔드 | React + TypeScript |
| 플랫폼 | macOS |
| AI 연동 | Claude Code CLI |
| 디자인 연동 | Figma MCP Server |

## 핵심 기능

- **채팅 인터페이스**: Claude Code와 대화할 수 있는 채팅 UI
- **Figma 연동**: MCP를 통한 Figma 디자인 조회/조작
- **프로젝트 관리**: 작업 디렉토리 선택 및 프로젝트 컨텍스트 관리
- **결과 렌더링**: 코드 블록, 마크다운, 이미지 등 리치 콘텐츠 표시

## 개발 환경

```bash
# 의존성 설치
npm install

# 개발 모드 실행
npm run dev

# 프로덕션 빌드
npm run build
```

## 라이선스

MIT

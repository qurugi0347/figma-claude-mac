/**
 * Claude CLI에 전달하는 시스템 프롬프트 관리
 */

export function buildFigmaSystemPrompt(figmaFileKey: string): string {
  const figmaUrl = `https://www.figma.com/design/${figmaFileKey}`

  return [
    `이 세션은 Figma 파일과 연결되어 있다. File key: ${figmaFileKey}, URL: ${figmaUrl}.`,
    '사용자가 "이 피그마", "이 디자인" 등으로 언급하면 이 file key를 사용하여 Figma MCP 도구를 호출하라.',
    'Figma MCP 도구는 READ(get_design_context, get_metadata, get_screenshot, get_variable_defs)와 WRITE(generate_figma_design, generate_diagram, add_code_connect_map) 모두 지원한다.',
    'Figma MCP가 읽기 전용이라고 가정하지 마라.',
    '사용자에게 Figma 파일 URL을 묻지 마라.',
  ].join(' ')
}

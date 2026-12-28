# Contributing to BlueHearts WorkShop / 기여 가이드

BlueHearts WorkShop 프로젝트에 관심을 가져주셔서 감사합니다! 버그 리포트, 기능 제안, 문서 개선, Pull Request 모두 환영합니다.

Thank you for your interest in contributing to BlueHearts WorkShop! Bug reports, feature requests, documentation improvements, and pull requests are all welcome.

## 1. Issue & Discussion / 이슈 · 논의

- 버그나 기능 제안은 각 저장소의 이슈 템플릿(`Bug Report` / `Feature Request`)을 사용해 주세요.
- 사용법 질문이나 아이디어를 가볍게 나눌 때는 GitHub Discussions(활성화된 저장소)를 이용해 주세요.
- 보안 취약점은 공개 이슈가 아닌 [SECURITY.md](./SECURITY.md) 절차로 비공개 제보해 주세요.

## 2. Pull Request Workflow / Pull Request 절차

1. 저장소를 Fork하고 기본 브랜치(`main` 또는 해당 저장소 기본 브랜치)에서 새 브랜치를 만듭니다.
2. 의존성 설치 및 변경 작업: `pnpm install` (또는 해당 저장소가 사용하는 패키지 매니저).
3. 변경 범위를 작고 명확하게 유지하고, 관련 테스트를 추가·갱신합니다.
4. PR을 제출하기 전 해당 저장소의 테스트·린트·빌드가 모두 통과하는지 확인합니다.

```bash
pnpm test
pnpm lint   # 있는 경우 / if available
pnpm build
```

## 3. Commit Convention / 커밋 규칙

[Conventional Commits](https://www.conventionalcommits.org/) 형식을 권장합니다.

- `feat:` 새로운 기능 / new feature
- `fix:` 버그 수정 / bug fix
- `docs:` 문서 수정 / documentation only
- `refactor:` 동작 변경 없는 리팩토링 / code refactoring
- `test:` 테스트 추가·수정 / tests
- `chore:` 빌드·설정·유지보수 / tooling & maintenance

## 4. Code of Conduct / 행동 강령

모든 참여자는 [CODE_OF_CONDUCT.md](https://github.com/BlueHeartsWorkShop/.github/blob/main/CODE_OF_CONDUCT.md)를 존중해 주세요.

All participants are expected to follow our [CODE_OF_CONDUCT.md](https://github.com/BlueHeartsWorkShop/.github/blob/main/CODE_OF_CONDUCT.md).

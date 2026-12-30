# AI Data Governance Lab

글 하나가 파일 하나입니다. GitHub에 파일을 올리면 GitHub Pages가 페이지로 만들어 줍니다.

## 글쓰기 화면

<https://app.pagescms.org>에서 GitHub로 로그인하고 이 저장소를 열면 양식에 맞춰 글을 쓸 수 있습니다. 설정은 `.pages.yml`에 있습니다. 새 주제는 `.pages.yml` 두 곳과 `_config.yml`의 `topics`에 함께 추가합니다.

아래는 파일로 직접 쓰는 방법입니다.

## Notes (짧은 글)

GitHub 저장소에서 Add file > Create new file을 누르고, 파일 이름을 `_memos/2026-12-30-short-name.md`처럼 적습니다. 이름의 뒷부분은 주소가 되므로 영문 소문자와 하이픈을 권합니다.

```
---
date: 2026-12-30 08:30:00 +0900
topic: 데이터 구축 및 개방
---
여기에 두세 문장을 적습니다.
```

필요하면 `topic` 아래에 다음 줄을 더합니다.

```
source_name: "기사 또는 보고서 이름"
source_url: "https://..."
related: synthetic-data-pets
```

`related`에는 이어진 긴 글의 파일 이름에서 날짜와 `.md`를 뺀 부분을 적습니다.

`date`가 미래 시각이면 글이 나타나지 않습니다.

## Insights (긴 글)

`_posts/2026-12-30-short-name.md`로 만듭니다. `tldr`, `insight`, `checklist`는 없어도 됩니다.

```
---
title: "제목"
topic: AI 안전 및 신뢰
tags: [키워드, 키워드]
tldr: "핵심 요약"
insight: "한 줄 제언"
checklist:
  - "점검할 내용"
---

## 소제목

본문
```

## 설정

- `_config.yml`: LinkedIn과 WikiDocs 주소, 주제 목록. 새 주제를 쓰려면 `topics`에도 추가합니다.
- `_data/projects.yml`: Projects 목록
- `_data/profile.yml`: About의 이력. 비어 있는 항목은 나타나지 않습니다.
- `about.html`: 소개 글
- `docent.html`, `assets/docent/`: SenseDocent. 작품 제목과 해설은 `assets/docent/data.js`에서 고칩니다.

## 처음 올리기

1. GitHub에서 공개 저장소 `<사용자이름>.github.io`를 만듭니다.
2. 이 폴더 안의 파일과 폴더를 모두 `main` 브랜치 맨 위에 올립니다. `.nojekyll` 파일은 넣지 마세요. 있으면 글이 페이지로 만들어지지 않습니다.
3. Settings > Pages에서 Deploy from a branch, `main`, `/ (root)`를 선택합니다.

공개 저장소에 올린 파일은 누구나 볼 수 있으니, 초안은 완성한 뒤에 올리세요.

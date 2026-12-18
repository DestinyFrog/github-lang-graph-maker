
## Introduction

![github lang graph](https://github-lang-graph-maker.vercel.app/DestinyFrog?tags=programing-language&limit=10&font-color=white&remove-background=true)

A Bun.js HTTP server that fetches a GitHub user's repositories via the GitHub API, aggregates programming language usage, and returns an SVG sector chart.

## How it works

1. On first request for a GitHub user, all their public repos are fetched and language usage data is stored in a local SQLite database.
2. Cached data is reused for 7 days before being refreshed from the API.
3. Language usage is aggregated across all repos and rendered as an SVG sector chart using an EJS template.

## Routes

| Route | Response | Description |
|---|---|---|
| `GET /:github_user` | `image/svg+xml` | Sector chart of language usage |

### Query parameters

All parameters are optional.

| Parameter | Default | Description |
|---|---|---|
| `tags` | none (all languages) | Comma-separated list of categories to include (see table below) |
| `limit` | none (all languages) | Maximum number of languages shown (positive integer, most used first) |
| `reload` | `false` | Any non-empty value forces a refresh from the GitHub API, ignoring the 7-day cache |
| `background-color` | `#ffffff` | Fill color of the rounded background. Any CSS color; encode `#` as `%23` (e.g. `%230d1117`) |
| `remove-background` | `false` | `true` removes the rounded background entirely |
| `font-color` | `#000000` | Color of the language labels. Any CSS color; encode `#` as `%23` |

Available tags:

| Tag | Languages |
|---|---|
| `programing-language` | JavaScript, TypeScript, Python, Go, Rust, C, C++, C#, Java, Ruby, PHP, Lua |
| `frontend-framework` | Svelte |
| `config-language` | Makefile |
| `data-language` | HTML, CSS |

**Examples:**
```
GET /torvalds?tags=programing-language,frontend-framework
GET /torvalds?limit=5&reload=1
GET /torvalds?background-color=%230d1117&font-color=white
GET /torvalds?remove-background=true&font-color=white
```

## Stack

- **Runtime**: [Bun](https://bun.sh)
- **Database**: SQLite via `bun:sqlite`
- **Templating**: [EJS](https://ejs.co) (SVG generation)
- **API**: GitHub REST API (`/users/:user/repos`, `/repos/:owner/:repo/languages`)

## Database schema

```
owner          — GitHub users fetched (with last_updated_at for cache invalidation)
repo           — repositories belonging to an owner
language_usage — bytes of each language per repo (from GitHub API)
language_data  — language metadata: display color and tag category
```

The view `get_languages_by_owner` joins these tables and aggregates usage per language per owner.

## Setup

```bash
# Install dependencies
bun install

# Initialize the database
bun run sqlite3 purple.sqlite3 < database.sql

# Start the server
bun run index.ts
```
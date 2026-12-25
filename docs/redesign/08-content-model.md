# 08 - Content model

`?` means optional. A component must handle a missing optional field by leaving that part out, never by showing a placeholder.

The "Today" column says whether the current repo has the field.

## Profile

```ts
interface Profile {
  name: string;
  role: string;              // one line, under 90 characters
  intro: RichLine;           // second sentence, may link to 2-4 projects
  avatar: { src: string; alt: string };
  city: string;
  timeZone: 'Asia/Kolkata';
  email: string;
  links: { github: string; linkedin: string; x?: string; rss?: string };
  resume: string;            // '/resume.pdf'
  availability?: { open: boolean; text: string };
}

type RichLine = (string | { text: string; href: string })[];
```

Today: spread over `aboutData.js` and `siteStatus.js`. Put it in one file, `src/data/profile.ts`.

## Project

```ts
interface Project {
  id: number;
  slug: string;
  title: string;
  summary: string;           // 2-5 words, shown beside the title
  description: string;       // home row, under 120 characters
  overview: string;          // detail page paragraph
  year?: number;
  language: string;          // main language, lower case
  categories: string[];
  tools: string[];
  featured: boolean;
  accent?: string;           // one of the ten values in doc 01
  homeOrder?: 1 | 2 | 3 | 4;
  metrics?: { value: string; label: string; evidence: string }[];  // up to 3
  award?: string;
  links: { source?: string; live?: string };
  team?: { name: string; role: string; url?: string }[];
  image: string;
  video?: { src: string; poster: string; caption: string; duration: string };
  diagram?: { component: string; caption: string; label: string };
  highlights?: string[];     // 3-5
  steps: { title: string; text: string }[];       // how it works
  decisions: { title: string; text: string }[];
  limitations?: string[];
  lessons?: string[];
}
```

| Field | Today in `projectsData.js` |
|---|---|
| `slug`, `title`, `description`, `categories`, `featured`, `image` | Yes, all 26 |
| `tools` | Yes, as `techStack` |
| `links.source`, `links.live` | Yes, as `github` and `demo` |
| `team` | Yes, on collaborative projects |
| `overview` | From `problem` and `solution` |
| `steps` | From `architecture`; needs splitting into titled steps |
| `decisions` | Yes, as `keyDecisions`: strings written `title - text`. Split at the first ` - ` |
| `lessons` | Yes, as `lessonsLearned` |
| `diagram` | Mermaid source on 8 of 26, as `diagrams`. Redraw as SVG; do not ship the Mermaid library |
| `summary`, `year`, `language` | Drafted in `11-project-facts.md`, waiting for your check |
| `accent`, `metrics`, `highlights`, `limitations`, `award`, `video` | **Missing** |

`evidence` is never displayed. It records where a number came from (a test run, a dashboard, a commit), so no metric is published without a source.

**Do not reformat `projectsData.js`.** The sitemap script reads its `slug:` lines with a regular expression. Add new fields in place, or move the data only together with that script.

## Service

```ts
interface Service {
  slug: string;              // the same slug as backend/data/servicePricing.json
  path: string;
  title: string;
  priceLabel: string;
  amount: number;            // the starting price; the server's own figure is what is charged
  summary: string;
  expectedResults: string[]; // the first is the one-line outcome
  exactDeliverables: string[];
  deliveryWindow: string;
  youProvide: string[];
  pricingFaq: { question: string; answer: string }[];
}
```

Today: complete for 4 services in `src/data/servicesData.js`. Do not copy it anywhere else.

## Journey

Today: 25 entries in `src/data/journeyData.js`, 3 of them internships. The page's five groups, and which pictures count as photos, are in `src/lib/journey.js` (D-251). Picture sizes are in `src/data/journeyPhotos.js`. `certificateUrl` holds only a real certificate; an app or a repository goes in `projectUrl` or `githubUrl`.

## Post

```ts
interface Post {
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  tags: string[];
  category: string;
  status: 'draft' | 'preview' | 'published';
  publishedDate: string;
  updatedDate?: string;
  cover?: string;
  sections: { id: string; title: string; blocks: Block[] }[];
  references?: { label: string; url: string }[];
  disclaimer?: string;
}
```

Today: complete. Keep the JSON files in `src/data/blogs/` and the selectors in `blogsData.js` exactly as they are. `readTime` is computed. 3 posts are published.

## Skills

5 groups in `src/data/skillsData.js`, each with one line taken from real projects (D-227; it was 10 groups in 3 areas). A skill's projects are worked out from `techStack`, with aliases for mismatches such as `React` and `React.js`.

## Live data

```ts
interface Activity {
  total: number;
  days: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[];
  updatedAt: string;
  source: 'live' | 'stored';
}

```

| Endpoint | Status |
|---|---|
| `GET /api/github-activity` | Exists. Extend from 26 to 53 weeks |


## Checks to run in the build

1. Every `homeOrder` value is used once.
2. Every metric has `evidence`.
3. Every service has the same slug and starting amount in `servicePricing.json`, and is switched on there.
4. Every image and video path exists.
5. No field contains `{` placeholders.

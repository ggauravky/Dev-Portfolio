# 11 - Project facts (draft, for your check)

Drafted on 23 December 2026 from each project's commit history, GitHub's language count, its README and `projectsData.js`. **Nothing here is on the site yet.** The fields go into `projectsData.js` at step 6 of `09-build-plan.md`, after you confirm them.

- **Year** = the year of the first commit.
- **Language** = the main one by code size, unless a note says otherwise.
- **Check** = I am not sure. The reason is in the next section.

## Settled on 24 December 2026

The owner answered the open items below. This section wins over the tables.

- **Years** are the first commit year on GitHub (for a project inside a shared repository, the first commit of its folder). 2025: Notes App (31 Dec), AIReel Studio, PDF to Audio Book, ShopEase, Flappy Bird, DishDash (17 Sep), Calculator, CAPTCHA, TaskMaster Pro (27 Sep), Python Grocery Store (7 Oct). 2026: Fire Detection (14 Feb).
- **Languages:** ZipLink is Python (GitHub counts more HTML, but that is two templates). Spotify Clone is TypeScript.
- **AIReel Studio** turns images and text into a narrated vertical video. No captions, no editing.
- **Python Grocery Store** moved to `Python-Projects`, `004 Grocery Store Application`. All broken source links now point to the renamed folders.
- **LinkedIn:** `gauravky` stays until the owner says otherwise; the GitHub profile links to it.

## Home page

| Order | Project | Summary | Year | Language | Accent | Check |
|---|---|---|---|---|---|---|
| 1 | InsightAudio | meeting and video summaries | 2026 | python | `#5eead4` | - |
| 2 | RAG-Based AI Teaching Assistant | answers with lecture timestamps | 2026 | python | `#fcd34d` | - |
| 3 | Real-Time Chat App | live chat with presence | 2025 | javascript | `#7dd3fc` | - |
| 4 | InstaX | social media app | 2026 | typescript | `#f9a8d4` | - |

## All others

| Project | Summary | Year | Language | Check |
|---|---|---|---|---|
| SmartMess | hostel mess management | 2026 | javascript | - |
| Dev Portfolio Admin Panel | admin for this portfolio | 2026 | javascript | - |
| MERN Product Store | product management app | 2025 | javascript | - |
| Notes App | simple notes app | 2026 | javascript | **Year** |
| AIReel Studio | photos to narrated reels | 2025 | python | **Year, description** |
| Glass-Morphism Calculator | browser calculator | 2025 | javascript | **Year** |
| Custom CAPTCHA Generator | captcha demo | 2025 | javascript | **Year** |
| TaskMaster Pro | todo list with focus timer | 2025 | javascript | **Year** |
| Flappy Bird Game | browser game | 2025 | javascript | **Year** |
| PDF to Audio Book | PDF to speech | 2025 | python | **Year** |
| ShopEase | shopping site front end | 2025 | javascript | **Year** |
| DishDash | food delivery front end | 2025 | javascript | **Year** |
| Python Grocery Store | grocery store management | - | python | **Everything** |
| BuildMyTeam | hackathon team building | 2026 | javascript | - |
| FocusGuard | phone distraction alert | 2026 | python | - |
| TrueCert | certificate issue and verification | 2026 | javascript | - |
| Fire Detection Alert System | webcam fire alarm | 2026 | python | **Year** |
| ZipLink | URL shortener with visit counts | 2026 | python | **Language** |
| LinkedIn Clone | professional network clone | 2026 | javascript | - |
| Spotify Clone | music streaming clone | 2026 | typescript | **Language** |
| Kanoon-Mate | plain-language legal help | 2026 | javascript | - |
| Smart LMS | paid online courses | 2026 | javascript | - |

## Why some need a check

| Project | Reason |
|---|---|
| Notes App | First commit is 31 December 2025; the other six are from 2026. I used 2026 |
| 7 projects inside the two shared repos, plus AIReel Studio | Their first commit is a group upload in September 2025. You may have built them earlier |
| AIReel Studio | The site says it does automatic captions and smart editing. The two code files I read join uploaded images with spoken text into a vertical video. I did not read every file. Confirm or shorten the description |
| Python Grocery Store | The repository returns 404. It is private, renamed or deleted. Language comes from the site's own data |
| Fire Detection | The whole project is one commit from February 2026, so it may be older |
| ZipLink | GitHub counts 74% HTML, from page templates. The logic is Python, so I used that |
| Spotify Clone | GitHub counts 80% TypeScript, but the site's tool list does not mention TypeScript. Add it? |

## Broken source links on the live site

These 8 links lead to a 404. Two repositories were renamed and their folders were given numbers in June 2026, and one repository is gone.

| Project | Problem | Correct location |
|---|---|---|
| Glass-Morphism Calculator | Folder moved | `Html-Css-Js-Projects`, `002 calculator` |
| Custom CAPTCHA Generator | Folder moved | `Html-Css-Js-Projects`, `003 captcha-generator` |
| ShopEase | Folder moved | `Html-Css-Js-Projects`, `004 ecommerce-website-master` |
| Flappy Bird Game | Folder moved | `Html-Css-Js-Projects`, `005 flappy-bird` |
| DishDash | Folder moved | `Html-Css-Js-Projects`, `006 food delivery website` |
| TaskMaster Pro | Folder moved | `Html-Css-Js-Projects`, `009 Todo List - Advanced` |
| PDF to Audio Book | Folder moved | `Python-Projects`, `002 PDF_to_Audio_Book_using_Python` |
| Python Grocery Store | Repository not public | Tell me the new address, or remove the link |

AIReel Studio still works through a redirect, but should link straight to `Python-Projects`, `001 AI Reel-Studio`.

# 12 - Content audit, home page and Services

Written on 23 December 2026. **Status: approved by the owner on 23 December 2026**, including every move and removal below. **Changed the same day by the owner (D-207): the contact and recruiter pages, article cover images and the newsletter sign-up are removed.**

## The rule

The reference (avichal.me) is used for layout, spacing, motion and interaction quality only. Sections, names, order, content and features come from this website. Nothing the site has today disappears without the owner's approval, and nothing is built only because the reference has it.

## Audit: reference against this site

| Reference section | My matching content | Decision | Reason |
|---|---|---|---|
| Navbar with 3 links | 8 links, search, resume, account, phone menu, on every page | Adapt | My pages, on every page, not only Home |
| Hero | Headline, name, role, studies, experience, contact, links to Projects and Recruiter view | Adapt | My facts and both links, in the quieter layout |
| Selected projects | Selected work, 4 projects | Adapt | The four the owner chose |
| Writings | Notebook, 3 published articles | Adapt | Same content, plainer rows |
| Reading list and its GitHub link | None | Remove | It was his only |
| - | Services: 4 services, 4 detail pages, booking, payment | Add to Home | Takes the reading list's place |
| Stack | Skills page (10 groups in 3 areas) and home section | Adapt | My groups; chips link to my projects |
| Activity graph | GitHub activity in the footer | Adapt | Already mine; moves to its own home section |
| - | About on Home and `/about` | Add | The reference has no About |
| - | Journey: 25 entries, 3 of them internships | Add | Replaces the "experience" section planned earlier |
| - | Contact on Home and `/contact` with a working form | Add | The reference has only an email link |
| Footer | Site, profile and legal links, Lucknow clock, sign in, copyright | Adapt | Keeps all my links |
| Footer page statistics | None | Remove | His only |
| `curl` reply and its footer hint | None | Remove | His only |
| Latest commit line | None | Remove | His only; my activity graph covers it |
| Search (Ctrl K) | Pages, projects, notes, services, skills, profiles, actions, recent searches | Adapt | My entries and features, his calm layout |
| Theme change (rocket) | Dark only today | Replace | Light and dark, with my own thread animation |
| Project list | 26 projects, text search, filters, case studies | Adapt | Keeps my text search, which he does not have |
| Project page | Problem, team, what it does, architecture, decisions, lessons, screens, next project | Adapt | My chapters in my order |
| Diagrams | Diagram source on 8 projects | Adapt | Drawn from my data only |
| Playable simulations | None | Remove | His only |
| Post page | Contents, progress, share, ask, support, related | Adapt | All six stay |
| Terminal-style 404 | My 404 with links to other pages | Replace | Keep mine, restyled |

## Everything the site has, and where it goes

### Pages

| Page | What is on it | Decision |
|---|---|---|
| `/` | Hero, collections map, About, Selected work, Skills, Notebook, Journey, Contact, Google One Tap | Adapt |
| `/about` | Now, What I build, How I work, Practice, documents, Work together | Keep, restyle |
| `/journey` | 25 entries by year, five filters, photos always visible, a strip of small photos (D-251, owner-approved; no hover images) | Rebuilt |
| `/skills` | 10 groups in 3 areas, In use | Removed at the owner's request (2026-12-24, D-227): Home's Skills section is the only place |
| `/projects`, 26 project pages | See above | Keep, restyle |
| `/blog`, posts | Search and filters once there are enough posts | Keep, restyle |
| `/services`, 4 service pages | Price list, how booking works, what is checked; scope, price questions, book, ask first | Keep, restyle |
| `/booknow` | Form, sign-in, Razorpay checkout, waiting and error messages | Restyle only; the flow does not change |
| `/support`, `/payment-success` | Contribution form, receipt | Restyle only |
| `/contact` | Form, copy email, profiles, resume | Removed (D-207), redirects to `/about#contact` |
| `/recruiter` | Full profile, share, print or save as PDF | Removed (D-207), redirects to `/about` |
| `/login`, `/my-activity`, `/my-supports` | Google sign-in; account, payments, supported posts, profile editing | Restyle only |
| `/updates` | Release history | Keep, restyle |
| `/privacy`, `/terms`, `/refund` | Legal text | Keep, restyle |
| Unknown address | 404 with a real status | Keep, restyle |

The older addresses (`/frontend-development`, `/backend-development`, `/full-stack-development`, `/ai-data-science-guidance`, `/admin`) keep working. Every profile that search lists today stays there, including Instagram, X, GeeksforGeeks and WhatsApp.

### Features used on many pages

| Feature | Decision |
|---|---|
| Site assistant (answers, sources, "Ask about this" links) | Keep. It opens from a pill at the bottom of every page (D-228), search, the footer and the "Ask about this" links. |
| Google sign-in, One Tap, account menu, sign out | Keep. The bar shows your picture when signed in; "Sign in" moves from the bar to the footer and search. Approved. |
| Phone menu | Replaced by the bar's main links, search and the footer. Approved. Back since D-246, as the stitched menu below 720px. |
| Support my work, support an article, copy email | Keep |
| GitHub activity, Lucknow clock | Keep |
| Offline and slow-connection messages, toasts, error page | Keep |
| Print styles, console note, hidden notes, chat letter | Keep |
| "Curiosity, compiled." headline that reacts to the cursor | Replaced by the name. Approved. |
| Collections map on Home, with handwritten notes | Removed; Projects, Skills and Notebook cover its links. Approved. |
| Custom cursor, magnetic buttons, page progress line, Lucknow arch frames, word-selection effect, images that follow the pointer, counting numbers | Removed as decoration. Approved. |

## Home page

Order: hero, about, GitHub activity, selected work, **services**, journey, notebook, skills, contact, footer.

```
Gaurav  Projects Services Journey Blog About           Find Ctrl K  (theme)  Resume
───────────────────────────────────────────────────────────────────────────────────
(photo)  Gaurav Kumar Yadav

Full-stack developer working with AI and machine learning.
BCA student at BBD University, Lucknow. Open to internships, full-time
roles, freelance work and collaborations.
Lucknow, India   gaurav.ky.work@gmail.com (copy)
[Resume]  [GitHub]  [LinkedIn]

About                                                        More about me
───────────────────────────────────────────────────────────────────────────
two short paragraphs from today's home page

Selected work                                              All 26 projects
───────────────────────────────────────────────────────────────────────────
'26  InsightAudio   meeting and video summaries                     python
     ...
'26  RAG-Based AI Teaching Assistant
'25  Real-Time Chat App
     InstaX

Services                                                    How booking works
───────────────────────────────────────────────────────────────────────────
(see below)

Journey                                                        Full journey
───────────────────────────────────────────────────────────────────────────
latest 3 entries: date, title, organisation, type

Notebook                                                          All notes
───────────────────────────────────────────────────────────────────────────
3 articles: title, date

Skills                                                           All skills
───────────────────────────────────────────────────────────────────────────
Programming languages   Python  JavaScript  Java  C  SQL
Frontend                React.js  Tailwind CSS  ...

GitHub activity                                           GitHub profile
───────────────────────────────────────────────────────────────────────────
graph, total

Contact
───────────────────────────────────────────────────────────────────────────
Based in Lucknow ... by email.
[Email me]  gaurav.ky.work@gmail.com (copy)
```

## Services section

```
Services                                                    How booking works
───────────────────────────────────────────────────────────────────────────
+  Frontend Development                          INR 1,499–1,999    [Book]
   Responsive frontend that works cleanly across devices
   Includes agreed pages or modules, reusable components,
   deployment support and handover notes
───────────────────────────────────────────────────────────────────────────
-  Backend Development                           INR 1,499–1,999    [Book]
   Cleaner API contract and predictable request handling
   Includes API endpoints, database models, logging and error handling

      Delivery       Core API module delivered in 3-6 days.
      You provide    Feature scope and required endpoints
                     Preferred database and deployment target
                     Any existing codebase context
      Not included   Third-party paid service costs, hosting bills ...
      Revisions      One revision pass ...
      Refunds        Reschedule before coding starts is allowed ...
      Full details     Ask first
───────────────────────────────────────────────────────────────────────────
+  Full Stack Development                        INR 3,499–3,999    [Book]
───────────────────────────────────────────────────────────────────────────
+  AI / Data Science Guidance                      INR 499–999      [Book]
───────────────────────────────────────────────────────────────────────────
Payment is by Razorpay. You sign in with Google before paying.
```

Phone, below 640px:

```
+  Frontend Development
   INR 1,499–1,999
   Responsive frontend that works
   cleanly across devices
   Includes ...
   [Book]
```

### Where each part comes from

All of it is in `src/data/servicesData.js` today. No text is added; the wireframe shortens some of it to fit.

| Part | Field |
|---|---|
| Name | `title` |
| One-line outcome | first item of `expectedResults` |
| What is included | `exactDeliverables` |
| Price | `priceLabel`, through `formatPriceLabel` |
| Delivery | `deliveryWindow` |
| You provide | `youProvide` |
| Not included, Revisions, Refunds | the matching `pricingFaq` answers |

Left out: `badge` ("Client Favorite", "High Demand"), because nothing in the project backs these claims.

### Behaviour

- The row's name area is a native `<details>` control, so it opens by mouse, touch, Enter and Space, and still works if the page's script fails. Several rows can be open at once.
- `Book` sits outside that control. Pressing it never opens the row, and opening a row never starts a booking.
- `Book` goes to `/booknow?service={slug}`, the link used today. `Full details` goes to the service page, and `Ask first` opens an email with the service in its subject.
- Opening takes 200ms. With reduced motion, or in a browser that cannot animate it, the row opens at once.
- Targets are at least 44px. The open row's sign changes from plus to minus.

On Home only the first service shows whole; the others are folded (D-247, `ServicesFold.tsx`):

- The second one shows for about 90px, then blurs and fades into the page over a stitched line, with `See all {n} services, from ₹{lowest}` in it and the folded names below. Count, price and names come from `servicesData.js`.
- The button or the peek opens it; `Show less` after the last service closes it. If that would leave the button above the screen, the section's top comes back below the bar.
- Everything is in the HTML, and without a script all of it shows. Folded rows are `inert`. It stays open for the visit (`sessionStorage`).
- The assistant's pill leaves while the button is where the pill stands.

### States

| State | What happens |
|---|---|
| Loading | The section has none: its text ships with the page. `/booknow` keeps its current waiting messages |
| Signed out | The row looks the same. Sign-in opens at `/booknow` when the visitor continues, and the form keeps what they typed, as today |
| Signed in | The booking form fills in the name and account email, as today |
| Server slow or offline, payment closed or failed, payment pending | `/booknow` shows its current messages. The section keeps working, and `Ask first` is always there |
| A price in the page differs from the server | A build check compares `servicesData.js` with `servicePricing.json` (slug, starting amount, on or off) and stops the build |
| Phone | One column, price under the name, full-width details |

Booking, sign-in and payment code does not change.

## Navigation

| Place | Contents |
|---|---|
| Bar, every page, 640px and up | Gaurav (home), Projects, Services, Journey, Blog, About, Find, theme, Resume, account picture when signed in |
| Bar, below 640px | Projects, Services, Blog, Find, theme, account picture when signed in |
| Under the bar on inner pages | A back link to the parent page |
| Search | Pages, Projects, Services, Notes, Skills, Profiles, Actions. Services come first for "price", "book", "hire" and "cost" |
| Footer | Every page above, plus Skills, Updates, Support, Sign in or My activity, profiles, legal pages, ask the assistant, Lucknow clock, back to top |

## The owner's answers

| Question | Answer |
|---|---|
| Price | "Starting at ₹X". Any extra is agreed with the client before work starts. Checkout charges the same amounts as before |
| Refunds | Full refund if work has not started, or if the work is not delivered. `/refund` and all four services state this rule; `/refund` also keeps its other conditions. The 3-day limit never applies when he does not deliver |
| Examples | Frontend: InstaX. Backend: TrueCert. Full stack: BuildMyTeam. AI / Data Science: InsightAudio |
| Mentorship, Resume Review, Debugging Help, Portfolio Review | Stay switched off and are not shown |
| Moves (assistant button, Sign in, phone menu) | Yes |
| Removals | Yes, all of them |

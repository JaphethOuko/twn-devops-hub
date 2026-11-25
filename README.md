# TWN DevOps Hub

A self-paced study hub for the TechWorld with Nana DevOps Bootcamp: a learning path of all 19 modules, a daily plan, original quizzes, spaced-repetition flashcards, a lab tracker and stats. It is a static site with light and dark themes.

## Course content

The hub only contains lesson titles, lengths and links. Lessons open on Teachable, and labs open on KodeKloud. No paid course material is copied. The quiz questions and flashcards were written for this hub.

## Your progress

Progress stays in your browser (IndexedDB and localStorage), and nothing is sent to a server. To move progress to another browser or keep a copy, use **Backup & settings → Export progress**, then **Import** on the other side.

## Local development

```sh
npm ci
npm run dev      # dev server with hot reload
npm run build    # static build in dist/
npm run preview  # serve the build
```

The build uses a relative base and hash routing, so `dist/` works from any subpath, such as `https://<user>.github.io/twn-devops-hub/`.

## Deploy

Pushing to `main` runs `.github/workflows/pages.yml`, which builds and deploys to GitHub Pages. In the repo settings, set Pages → Source to **GitHub Actions**.

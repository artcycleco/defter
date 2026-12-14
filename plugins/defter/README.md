# Defter (Karar Defteri)

A decision notebook for Claude. Instead of scattering questions across a chat, Claude keeps one page where it asks you questions, shows the files it prepared and reads your answers back. The page groups items by topic, puts tasks on top and keeps every decision on record. The interface language is Turkish.

## Skills

| Skill | Use |
| --- | --- |
| `karar` | Open, read and update a decision notebook |
| `arastirma` | Research notebook for academic sources |
| `senaryo` | Scene-by-scene screenplay notebook |
| `sosyal` | Social media plan: a sortable list of posts with dates, captions, visuals and notes |

## What it runs, sends and stores

- A local Python script (`skills/karar/defter-yap.py`) builds the page from a JSON source file in your project. It uses only the Python standard library and makes no network requests; it reads the project's own git remote (`git config`) to turn file paths into GitHub links.
- The page is published as a private claude.ai artifact. Your answers are saved in that artifact's own database, where Claude reads them.
- The page loads its fonts from Google Fonts. When a notebook shows a PDF file, the page loads the PDF.js viewer from cdnjs. Its links can open GitHub, doi.org and Google Calendar ("add to calendar"). Your answers are never sent to these sites; a link sends only what is in its address, and only when you click it.
- Nothing is downloaded into your project, and the plugin never updates itself. New versions arrive only when you install them.
- No analytics.

## License

MIT. See `LICENSE`.

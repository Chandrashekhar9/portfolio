# Chandra Shekhar Saw — Portfolio

A single-page portfolio website for Chandra Shekhar Saw, AI Engineer and Technical Lead based in Raipur, India.

## Sections

- **Home**: introduction and "ask my portfolio", a search console over the page's own text
- **About**: summary, strengths and headline numbers
- **Work**: a featured RAG chatbot with a step-through of its pipeline, then other projects, with filters
- **Skills**: grouped by area, AI first
- **Experience**: work history and education
- **Contact**: contact details, a message form and a WhatsApp link

A button in the top bar switches between dark (default) and light themes. The choice is saved in the browser.

## Tech stack

Plain HTML, CSS and JavaScript. There is no framework, package manager or build step.

Two things load from CDNs:

| Library | Used for |
| --- | --- |
| [Google Fonts](https://fonts.google.com/) (Space Grotesk, Inter, JetBrains Mono) | Typography |
| [Font Awesome 6.0.0](https://fontawesome.com/) | Icons |

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## Project structure

```
.
├── index.html    # All page content
├── styles.css    # Design tokens, layout and responsive rules
├── script.js     # Menu, theme, search console, form handling
├── explore.js    # Pipeline walkthrough, project filters, small motion effects
├── explore.css   # Styles for those extras
├── assets/       # The resume PDF
├── LICENSE       # MIT for the code; personal content is excluded
└── README.md
```

## The search console

It is keyword retrieval (BM25) running in the browser. It does not call a language model or send anything anywhere, and the page says so.

It builds its index from the page when it loads, so edited content is searchable without extra work. It reads elements with the classes `project`, `timeline-item`, `skill-group`, `education`, `availability` and `contact-list`. Extra visitor words can be mapped in `SYNONYMS` in `script.js`.

## Updating content

- All text is in `index.html`.
- Colors, fonts and corner radius are CSS variables in `:root` at the top of `styles.css`. Light theme colors are in `:root[data-theme='light']` just below.
- The Resume button links to `assets/Chandra_Shekhar_Saw_Resume.pdf`. Replace that file to update the download, and update the page text to match.
- The contact form sends through [FormSubmit](https://formsubmit.co/) to the address in the form's `data-to` attribute in `index.html`. A new address must be activated once, by clicking the link FormSubmit emails after the first submission. It does not work from a page opened as a file, so serve the folder to test it. If sending fails, visitors are offered their email app.
- The WhatsApp number is in the two `wa.me` links in `index.html`.

## License

The code is free to reuse under the [MIT License](LICENSE). The personal content (name, resume, biography, experience, project descriptions and contact details) is all rights reserved.

If you reuse the code, replace that content with your own. Change the contact form's `data-to` address and the `wa.me` links, or your visitors' messages will reach me instead of you.

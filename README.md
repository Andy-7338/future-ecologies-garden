# Future Ecologies Research Lab

[**Explore Garden**](https://andy-7338.github.io/future-ecologies-garden/) · [Plant guide](https://andy-7338.github.io/future-ecologies-garden/plants.html)

The garden at NYU Shanghai is a long-term initiative aimed at developing the seventh-floor rooftop into a living laboratory for interdisciplinary research and education.

![The example garden with its timber pergola, planting beds and teaching tables](docs/assets/pergola.webp)

## Explore and edit

- **Explore Garden** opens the example with the timber pergola. In **Overview**, rotate and zoom, show or hide labels and people, and explore sun and shade.
- **Edit → Quick tutorial** highlights six starting points. Choose **Next** to continue or click a highlighted tool to use it. The garden menu at the top left lets you start with a blank roof.
- **Save** keeps a named version in this browser. Use **Designs** to open or compare versions. Changing an example affects only your own working copy.

## Share a proposal

Open **Designs → Save and share** for instructions. Choose **Download file** and send the resulting `.ferl.json` file to someone. They can choose **Designs → Open file** and then **Save** to keep their own copy.

This editor has no submission service or account system. The app reads design files locally. Changes stay in your browser unless you send a file yourself. Download a backup before clearing site data or switching browsers. Check the design name and labels before sharing.

## Run locally

Use a browser with JavaScript and WebGL 2. Serve the `docs` directory with any static file server. For example, from the repository root run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and visit [the local site](http://127.0.0.1:8000/). The site uses relative paths and includes the Three.js renderer and its MIT notice in the distribution.

The model is for design exploration. Sun and shade are estimates based on a rounded Shanghai location and approximate surroundings. Check dimensions and rooftop conditions on site before implementation.

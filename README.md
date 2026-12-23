# Future Ecologies Research Lab

[**Explore the rooftop garden**](https://andy-7338.github.io/future-ecologies-garden/) · [Edit the pergola example](https://andy-7338.github.io/future-ecologies-garden/garden.html#remix) · [Start with a blank roof](https://andy-7338.github.io/future-ecologies-garden/garden.html#blank) · [Plant guide](https://andy-7338.github.io/future-ecologies-garden/plants.html)

Arrange an 18 × 15 m rooftop garden in Shanghai. Choose from five starting layouts, try planting combinations, position furniture and compare shade at different times of day.

![The example garden with its timber pergola, planting beds and teaching tables](docs/assets/pergola.webp)

## Explore and edit

- **Overview** lets you rotate and zoom, show or hide labels and people independently, and explore sun and shade. The [planting study](https://andy-7338.github.io/future-ecologies-garden/garden.html#study) includes sample area labels.
- **Edit** opens the tools for zoning, planting, furniture and annotations. Try a new layout or change a single planting bed.
- **Save** keeps a named version in this browser. Use **Designs** to open or compare versions. Changing an example affects only your own working copy.

## Share a proposal

Choose **Designs → Download file** and send the resulting `.ferl.json` file to someone. They can choose **Designs → Open file** and then **Save** to keep their own copy.

This editor has no submission service or account system. The app reads design files locally. Changes stay in your browser unless you send a file yourself. Download a backup before clearing site data or switching browsers. Check the design name and labels before sharing.

## Run locally

Use a browser with JavaScript and WebGL 2. Serve the `docs` directory with any static file server. For example, from the repository root run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and visit [the local site](http://127.0.0.1:8000/). The site uses relative paths and includes the Three.js renderer and its MIT notice in the distribution.

The model is for design exploration. Sun and shade are estimates based on a rounded Shanghai location and approximate surroundings. Check dimensions and rooftop conditions on site before implementation.

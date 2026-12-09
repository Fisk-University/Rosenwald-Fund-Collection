# Rosenwald Fund Collection Theme

A custom [Omeka S](https://omeka.org/s/) theme developed for the Fisk University Rosenwald Project. This theme is designed to provide a visually accessible, archivist-friendly interface for exploring digitized materials related to Julius Rosenwald’s philanthropic impact on African-American education.

> **Project Repo:** https://github.com/Fisk-University/Rosenwald-Fund-Collection

---

## Project Overview

The **Rosenwald Fund Collection** theme was created as part of a Mellon Foundation-funded digital humanities initiative. It provides a tailored, elegant frontend for institutions using Omeka S to display archival content, particularly HBCUs and similar cultural heritage organizations seeking to replicate Fisk University's digital infrastructure.

This theme emphasizes:
- Readable, modern design principles
- Support for dual-filter metadata search (e.g., State and County)
- Lightweight performance
- Seamless integration with selected modules

---

## Installation

To install this theme:

1. Download the theme ZIP or clone it directly:
   ```bash
   git clone https://github.com/Fisk-University/Rosenwald-Fund-Collection.git
   ```

2. Move the folder into your Omeka S `themes` directory:
   ```bash
   mv Rosenwald-Fund-Collection /path/to/omeka-s/themes/
   ```

3. Log in to the Omeka S admin panel
4. Go to **Appearance > Theme** and activate "Rosenwald Fund Collection"

---

## Features

- **Metadata-first layout** optimized for archival clarity
- **Dynamic page header and item display blocks**
- **Support for dual-property dropdown filters** when paired with the appropriate search module
- **Customized block layouts** including featured item carousels, image/text blocks, and full-width media display
- **Accessibility and responsive design** principles throughout

---

## Configuration Options

From the Omeka S admin panel:

- Choose custom logos and background images
- Toggle item metadata display fields
- Set homepage blocks using drag-and-drop site builder

No command-line configuration is required. Advanced users can modify CSS or template logic by editing:

- `asset/css/style.css`
- `view/omeka/site/*`
- `theme.ini`

---

## Google Analytics and Tag Manager

Analytics is off until you enter an ID in the theme settings. Leave both empty on test servers; with them empty, the theme loads no Google script and sends nothing.

- **Google Analytics measurement ID** (`G-...`): loads Google Analytics 4 directly.
- **Google Tag Manager container ID** (`GTM-...`): loads Tag Manager, so you can set up tags and events in Tag Manager instead of here.

Use one or the other, not both, or visits are counted twice.

### Analytics events

The theme sends no events of its own. Each site lists the ones it wants in the theme setting **Analytics events**, one per line:

```
event_name: CSS selector | param_name=.selector
```

- Clicking a link or button that matches the selector (or anything inside one) sends `event_name` with `link_text` and `link_url`. For links to a file, it also sends `file_name` (the link's title, which Omeka sets to the uploaded file name) and `file_extension`.
- Submitting a form that matches sends `event_name` with one parameter per chosen dropdown value in the form's property search fields, named after the property's local name (for example `state` and `county` for `rfc:state` and `rfc:county`). Text typed into a search box is never sent.
- Each `| param_name=.selector` adds the text of the nearest element matching `.selector`, for example a name shown next to the link.
- Event and parameter names use letters, digits and underscores, start with a letter, and are 40 characters at most. Lines starting with `#` are ignored. The first matching line wins.

With a measurement ID, events go straight to Google Analytics. With only a Tag Manager ID, they are pushed to Tag Manager's data layer as `{ event: "event_name", ...parameters }`, ready for a Custom Event trigger.

The Fisk Rosenwald site uses:

```
property_search: #dual-property-search-form, #location-search-form
image_download: a[href*="/original/"][href$=".jpg" i], a[href*="/original/"][href$=".jpeg" i], a[href*="/original/"][href$=".png" i], a[href*="/original/"][href$=".tif" i], a[href*="/original/"][href$=".tiff" i]
map_link_click: .view-school-link | place_name=.school-name
browse_all_click: .block-browsePreview .preview-block > a
```

To count a link you add in a page's HTML block, give it a class and add a line for it:

```html
<a class="newsletter-link" href="https://example.org/newsletter">Join our newsletter</a>
```

```
newsletter_signup: .newsletter-link
```

No names or email addresses are sent. PDF and document downloads are already counted by Google's own `file_download` event.

To see the parameters in reports, register each one you use as an event-scoped custom dimension in Google Analytics (Admin, Custom definitions). If your site has a privacy statement, list your events in it.

---

## Search Architecture

This theme uses a standardized approach to search parameters for consistency across all search mechanisms:

### Search Parameters

- **`fulltext_search`** – Primary keyword/fulltext search parameter used throughout the theme
  - Used by: Global search form (header), Keyword search form, Browse templates
  - Example: `?fulltext_search=georgia`
  - Detected in: `view/omeka/site/item/browse.phtml` and `view/omeka/site/item-set/browse.phtml`

- **`q`** – Fallback/simple query parameter
  - Supported for backward compatibility
  - Example: `?q=georgia`

- **`property[n][text]`** – Property-based search (advanced search)
  - Used in conjunction with `property[n][property]` to filter by metadata fields
  - Example: `?property[0][property]=rfc:state&property[0][text]=Georgia`

### Search Form Locations

- **Global Search** – `/view/common/search-form.phtml` (displayed in site header)
- **Keyword Search** – `/view/common/search/search-form-keyword.phtml` (main search results page)
- **Location-based Search** – `/view/common/search/search-form-location.phtml` (State/County filters)

All forms preserve search parameters when navigating through pagination and sorting controls.

---

## Recommended Modules

For full functionality, install the following modules alongside this theme:

- [UnitedSearch](https://github.com/Fisk-University/UnitedSearch) – for dual-property search functionality (e.g., State/County)
- [ZipImport](https://github.com/Fisk-University/ZipImport) – for batch CSV+ZIP archival ingestion
- [Mapping](https://omeka.org/s/modules/Mapping/) – for geolocation display
- [ItemCarouselBlock](https://omeka.org/s/modules/ItemCarouselBlock/) – for featured exhibits and scrolling highlights
- [AnyCloud](https://omeka.org/s/modules/AnyCloud/) – for connecting S3 cloud media storage

---

## Folder Structure

```
Rosenwald-Fund-Collection/
├── asset/
│   ├── css/
│   ├── fonts/
│   └── img/
├── view/
│   └── omeka/
│       └── site/
│           ├── item/
│           ├── page/
│           └── browse/
├── theme.ini
└── README.md
```

---

## License

This theme is published under the [GNU General Public License, version 3 (GPLv3)](https://www.gnu.org/licenses/gpl-3.0.html). See [LICENSE](LICENSE) for the full text.

---

Built with ❤️ by [LaTaevia Berry](https://github.com/LATAEVIA) & Sai Kiran Boppana for Fisk University and HBCUs nationwide

---

## Future Improvements

- Add color scheme configuration via admin UI
- Improve mobile responsiveness for tablets
- Expand layout templates for exhibits and tours
- Localize text for multilingual accessibility

We welcome community feedback and contributions.


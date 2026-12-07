// Coins plugin: paste the address of a Numista coin page in a scraping form, and it becomes the
// address of the same coin in the Numista API, which the built-in JSON scraper can read.
// numista.com pages are behind a bot check, the API is not (it needs a free key, see README).

// Long addresses (fr.numista.com/catalogue/pieces11027.html) and short ones (fr.numista.com/11027).
const PAGE = /^https?:\/\/(?:(\w+)\.)?numista\.com\/(?:catalogue\/(?:pieces|note|exonumia))?(\d+)(?:\.html)?(?:[/?#]|$)/i;
const API_LANGUAGES = ['en', 'es', 'fr'];

function toApiUrl(url) {
    const match = url.trim().match(PAGE);
    if (match === null) {
        return null;
    }

    const subdomain = (match[1] || 'en').toLowerCase();
    const lang = API_LANGUAGES.includes(subdomain) ? subdomain : 'en';

    return `https://api.numista.com/v3/types/${match[2]}?lang=${lang}`;
}

// Capture phase on the document: runs before the form's own input handler, which picks the
// scraper from the address, and also covers scraping forms loaded later in a modal.
document.addEventListener('input', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.dataset.scrapingTarget !== 'urlInput') {
        return;
    }

    const apiUrl = toApiUrl(input.value);
    if (apiUrl !== null) {
        input.value = apiUrl;
    }
}, true);
